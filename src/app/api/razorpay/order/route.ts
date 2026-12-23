import { NextResponse } from "next/server";
import { calculateCartTotals } from "@/features/cart/pricing";
import { getRazorpayClient, isRazorpayConfigured } from "@/lib/razorpay/server";
import {
  createServerSupabaseClient,
  createServiceRoleClient,
} from "@/lib/supabase/server";
import { roundCurrency, toPaise } from "@/lib/utils/format";
import { createCheckoutOrderSchema } from "@/lib/validations/checkout";
import type { ProductRow } from "@/types/database";

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const adminDb = createServiceRoleClient();

    if (!supabase || !adminDb) {
      return NextResponse.json(
        { error: "Database or server credentials are not configured." },
        { status: 503 }
      );
    }

    if (!isRazorpayConfigured()) {
      return NextResponse.json(
        { error: "Razorpay gateway credentials are not configured on the server." },
        { status: 503 }
      );
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Please sign in to place your order." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = createCheckoutOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid checkout details." },
        { status: 400 }
      );
    }

    const { shippingAddress, idempotencyKey } = parsed.data;

    // 1. Check for existing order created with the same idempotency key
    const { data: existingOrder } = await adminDb
      .from("orders")
      .select("id, order_number, total_amount, currency, razorpay_order_id, payment_status")
      .eq("user_id", user.id)
      .eq("idempotency_key", idempotencyKey)
      .maybeSingle();

    if (existingOrder) {
      if (existingOrder.payment_status === "paid") {
        return NextResponse.json(
          { error: "This order has already been paid.", orderId: existingOrder.id },
          { status: 409 }
        );
      }

      if (existingOrder.razorpay_order_id) {
        return NextResponse.json({
          orderId: existingOrder.id,
          orderNumber: existingOrder.order_number,
          razorpayOrderId: existingOrder.razorpay_order_id,
          amountPaise: toPaise(Number(existingOrder.total_amount)),
          currency: existingOrder.currency,
          keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
          prefill: {
            name: shippingAddress.full_name,
            email: user.email ?? "",
            contact: shippingAddress.phone,
          },
        });
      }
    }

    // 2. Load authoritative user cart items
    const { data: cart } = await adminDb
      .from("carts")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!cart?.id) {
      return NextResponse.json({ error: "Your cart is empty." }, { status: 400 });
    }

    const { data: cartRows } = await adminDb
      .from("cart_items")
      .select("product_id, quantity")
      .eq("cart_id", cart.id);

    if (!cartRows || cartRows.length === 0) {
      return NextResponse.json({ error: "Your cart is empty." }, { status: 400 });
    }

    const productIds = cartRows.map((r) => r.product_id as string);
    const { data: productsData } = await adminDb
      .from("products")
      .select("*")
      .in("id", productIds)
      .eq("is_active", true);

    const productMap = new Map<string, ProductRow>(
      ((productsData as ProductRow[] | null) ?? []).map((p) => [
        p.id,
        { ...p, price: Number(p.price) },
      ])
    );

    const verifiedItems: {
      productId: string;
      productName: string;
      unitPrice: number;
      quantity: number;
      subtotal: number;
    }[] = [];

    for (const row of cartRows) {
      const product = productMap.get(row.product_id as string);
      const qty = Number(row.quantity);
      if (!product) {
        return NextResponse.json(
          { error: "An item in your cart is no longer available." },
          { status: 400 }
        );
      }
      if (product.stock_quantity < qty) {
        return NextResponse.json(
          {
            error:
              product.stock_quantity === 0
                ? `${product.name} is currently out of stock.`
                : `Only ${product.stock_quantity} unit(s) of ${product.name} remain in stock.`,
          },
          { status: 409 }
        );
      }
      verifiedItems.push({
        productId: product.id,
        productName: product.name,
        unitPrice: product.price,
        quantity: qty,
        subtotal: roundCurrency(product.price * qty),
      });
    }

    // 3. Server-side totals calculation
    const totals = calculateCartTotals(verifiedItems);
    const amountPaise = toPaise(totals.totalAmount);

    // 4. Optional address save
    if (shippingAddress.saveAddress) {
      await adminDb.from("addresses").insert({
        user_id: user.id,
        full_name: shippingAddress.full_name,
        phone: shippingAddress.phone,
        address_line_1: shippingAddress.address_line_1,
        address_line_2: shippingAddress.address_line_2 || null,
        city: shippingAddress.city,
        state: shippingAddress.state,
        postal_code: shippingAddress.postal_code,
        country: shippingAddress.country,
        is_default: false,
      });
    }

    // 5. Generate order number via Postgres function
    const { data: orderNumberData, error: orderNumError } = await adminDb.rpc(
      "generate_order_number"
    );
    if (orderNumError || !orderNumberData) {
      throw new Error("Unable to generate order reference.");
    }
    const orderNumber = String(orderNumberData);

    // 6. Insert pending order & order item snapshots
    const { data: createdOrder, error: orderError } = await adminDb
      .from("orders")
      .insert({
        user_id: user.id,
        order_number: orderNumber,
        subtotal: totals.subtotal,
        shipping_amount: totals.shippingAmount,
        tax_amount: totals.taxAmount,
        total_amount: totals.totalAmount,
        currency: "INR",
        order_status: "pending",
        payment_status: "pending",
        shipping_address: {
          full_name: shippingAddress.full_name,
          phone: shippingAddress.phone,
          address_line_1: shippingAddress.address_line_1,
          address_line_2: shippingAddress.address_line_2 || null,
          city: shippingAddress.city,
          state: shippingAddress.state,
          postal_code: shippingAddress.postal_code,
          country: shippingAddress.country,
        },
        idempotency_key: idempotencyKey,
      })
      .select("id")
      .single();

    if (orderError || !createdOrder) {
      throw new Error("Unable to create pending order.");
    }

    const orderItemsPayload = verifiedItems.map((item) => ({
      order_id: createdOrder.id,
      product_id: item.productId,
      product_name: item.productName,
      unit_price: item.unitPrice,
      quantity: item.quantity,
      subtotal: item.subtotal,
    }));

    const { error: itemsError } = await adminDb.from("order_items").insert(orderItemsPayload);
    if (itemsError) {
      await adminDb.from("orders").delete().eq("id", createdOrder.id);
      throw new Error("Unable to store order items.");
    }

    // 7. Create Razorpay Order on server
    const razorpay = getRazorpayClient();
    const rpOrder = await razorpay.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt: orderNumber,
      notes: {
        oxygen_order_id: createdOrder.id,
        oxygen_user_id: user.id,
      },
    });

    await adminDb
      .from("orders")
      .update({ razorpay_order_id: rpOrder.id })
      .eq("id", createdOrder.id);

    await adminDb.from("payments").insert({
      order_id: createdOrder.id,
      provider: "razorpay",
      provider_order_id: rpOrder.id,
      amount: totals.totalAmount,
      currency: "INR",
      status: "created",
    });

    return NextResponse.json({
      orderId: createdOrder.id,
      orderNumber,
      razorpayOrderId: rpOrder.id,
      amountPaise,
      currency: "INR",
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      prefill: {
        name: shippingAddress.full_name,
        email: user.email ?? "",
        contact: shippingAddress.phone,
      },
    });
  } catch (err) {
    console.error("[Razorpay Order Creation Error]", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Unable to initiate payment right now. Please try again." },
      { status: 500 }
    );
  }
}
