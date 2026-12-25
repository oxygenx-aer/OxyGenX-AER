import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { verifyRazorpayWebhookSignature } from "@/lib/razorpay/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { fromPaise } from "@/lib/utils/format";

interface RazorpayWebhookPayload {
  event: string;
  payload?: {
    payment?: {
      entity?: {
        id: string;
        order_id: string | null;
        amount: number;
        currency: string;
        status: string;
        method?: string;
      };
    };
  };
}

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature") ?? "";
    const eventIdHeader = request.headers.get("x-razorpay-event-id");

    const isValid = verifyRazorpayWebhookSignature({ rawBody, signature });
    if (!isValid) {
      return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
    }

    const adminDb = createServiceRoleClient();
    if (!adminDb) {
      return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
    }

    const eventPayload = JSON.parse(rawBody) as RazorpayWebhookPayload;
    const paymentEntity = eventPayload.payload?.payment?.entity;

    if (!paymentEntity || !paymentEntity.order_id) {
      return NextResponse.json({ received: true, ignored: true });
    }

    const rawEventId =
      eventIdHeader || `${eventPayload.event}_${paymentEntity.id}_${paymentEntity.order_id}`;

    if (eventPayload.event === "payment.captured" || eventPayload.event === "order.paid") {
      if (paymentEntity.currency && paymentEntity.currency.toUpperCase() !== "INR") {
        return NextResponse.json({ error: "Unsupported payment currency." }, { status: 400 });
      }

      const { data: order } = await adminDb
        .from("orders")
        .select("id")
        .eq("razorpay_order_id", paymentEntity.order_id)
        .maybeSingle();

      if (!order) {
        return NextResponse.json({ received: true, unmatchedOrder: true });
      }

      const { error: rpcError } = await adminDb.rpc("finalize_paid_order", {
        p_order_id: order.id,
        p_provider_order_id: paymentEntity.order_id,
        p_provider_payment_id: paymentEntity.id,
        p_payment_method: paymentEntity.method ?? null,
        p_amount: fromPaise(Number(paymentEntity.amount)),
        p_raw_event_id: rawEventId,
      });

      if (rpcError) {
        console.error("[Webhook finalize_paid_order Error]", rpcError.message);
        return NextResponse.json({ error: "Order finalization error." }, { status: 500 });
      }

      revalidateTag("oxygen-catalog", "max");
      return NextResponse.json({ received: true, status: "finalized" });
    }

    if (eventPayload.event === "payment.failed") {
      // Idempotency log insert
      const { error: logErr } = await adminDb.from("payment_webhook_events").insert({
        provider: "razorpay",
        event_id: rawEventId,
        event_type: eventPayload.event,
        provider_order_id: paymentEntity.order_id,
        provider_payment_id: paymentEntity.id,
      });

      if (!logErr) {
        const { data: order } = await adminDb
          .from("orders")
          .select("id, payment_status")
          .eq("razorpay_order_id", paymentEntity.order_id)
          .maybeSingle();

        if (order && order.payment_status !== "paid") {
          await adminDb
            .from("orders")
            .update({ payment_status: "failed" })
            .eq("id", order.id)
            .neq("payment_status", "paid");

          await adminDb
            .from("payments")
            .update({
              status: "failed",
              provider_payment_id: paymentEntity.id,
            })
            .eq("provider_order_id", paymentEntity.order_id);
        }
      }

      return NextResponse.json({ received: true, status: "recorded_failure" });
    }

    return NextResponse.json({ received: true, unhandledEvent: eventPayload.event });
  } catch (err) {
    console.error("[Razorpay Webhook Error]", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}
