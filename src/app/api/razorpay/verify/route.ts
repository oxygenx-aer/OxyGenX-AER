import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import {
  getRazorpayClient,
  verifyRazorpayPaymentSignature,
} from "@/lib/razorpay/server";
import {
  createServerSupabaseClient,
  createServiceRoleClient,
} from "@/lib/supabase/server";
import { fromPaise } from "@/lib/utils/format";
import { verifyPaymentSchema } from "@/lib/validations/checkout";

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const adminDb = createServiceRoleClient();

    if (!supabase || !adminDb) {
      return NextResponse.json(
        { error: "Payment verification service unavailable." },
        { status: 503 }
      );
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const body = await request.json();
    const parsed = verifyPaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payment verification payload." }, { status: 400 });
    }

    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = parsed.data;

    // Confirm order belongs to authenticated user
    const { data: order } = await adminDb
      .from("orders")
      .select("id, user_id, order_number, total_amount, razorpay_order_id, payment_status")
      .eq("id", orderId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    if (order.razorpay_order_id !== razorpayOrderId) {
      return NextResponse.json({ error: "Order verification mismatch." }, { status: 400 });
    }

    if (order.payment_status === "paid") {
      return NextResponse.json({
        verified: true,
        alreadyProcessed: true,
        orderId: order.id,
        orderNumber: order.order_number,
      });
    }

    const signatureValid = verifyRazorpayPaymentSignature({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });

    if (!signatureValid) {
      await adminDb
        .from("orders")
        .update({ payment_status: "failed" })
        .eq("id", order.id)
        .neq("payment_status", "paid");

      return NextResponse.json(
        { error: "Payment signature verification failed." },
        { status: 400 }
      );
    }

    // Fetch authoritative payment object from Razorpay server API
    const razorpay = getRazorpayClient();
    const rpPayment = await razorpay.payments.fetch(razorpayPaymentId);

    if (
      rpPayment.order_id !== razorpayOrderId ||
      String(rpPayment.currency ?? "").toUpperCase() !== "INR" ||
      (rpPayment.status !== "captured" && rpPayment.status !== "authorized")
    ) {
      return NextResponse.json(
        { error: `Payment is in unexpected state (${rpPayment.status}).` },
        { status: 400 }
      );
    }

    // If authorized (manual capture setting), capture or ensure amount matches
    let verifiedAmountInr = fromPaise(Number(rpPayment.amount));
    if (rpPayment.status === "authorized") {
      const captured = await razorpay.payments.capture(
        razorpayPaymentId,
        Number(rpPayment.amount),
        "INR"
      );
      verifiedAmountInr = fromPaise(Number(captured.amount));
    }

    const { data: rpcResult, error: rpcError } = await adminDb.rpc("finalize_paid_order", {
      p_order_id: order.id,
      p_provider_order_id: razorpayOrderId,
      p_provider_payment_id: razorpayPaymentId,
      p_payment_method: rpPayment.method ?? null,
      p_amount: verifiedAmountInr,
      p_raw_event_id: null,
    });

    if (rpcError) {
      console.error("[Payment Finalization RPC Error]", rpcError.message);
      return NextResponse.json(
        { error: "Unable to finalize order inventory. Our team has logged this payment." },
        { status: 409 }
      );
    }

    revalidateTag("oxygen-catalog", "max");

    return NextResponse.json({
      verified: true,
      result: rpcResult,
      orderId: order.id,
      orderNumber: order.order_number,
    });
  } catch (err) {
    console.error("[Razorpay Verify Error]", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Payment verification encountered an error." },
      { status: 500 }
    );
  }
}
