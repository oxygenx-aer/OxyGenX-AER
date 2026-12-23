import { NextResponse } from "next/server";
import {
  addItemToCart,
  getCartState,
  updateCartItemQuantity,
} from "@/features/cart/service";
import { addToCartSchema, updateCartQtySchema } from "@/lib/validations/checkout";

export async function GET() {
  try {
    const cart = await getCartState();
    return NextResponse.json(cart);
  } catch {
    return NextResponse.json({ error: "Unable to load cart." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = addToCartSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid cart item." },
        { status: 400 }
      );
    }

    const cart = await addItemToCart(parsed.data.productId, parsed.data.quantity);
    return NextResponse.json(cart);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to add item to cart.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const parsed = updateCartQtySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid cart update." },
        { status: 400 }
      );
    }

    const cart = await updateCartItemQuantity(parsed.data.productId, parsed.data.quantity);
    return NextResponse.json(cart);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update cart.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
