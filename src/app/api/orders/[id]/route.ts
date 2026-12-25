import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserWithProfile } from "@/features/auth/service";
import { getUserOrderById } from "@/features/orders/service";

const orderIdSchema = z.string().uuid();

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getCurrentUserWithProfile();
  if (!auth) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { id } = await context.params;
  if (!orderIdSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid order ID." }, { status: 400 });
  }

  const order = await getUserOrderById(auth.userId, id);
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  return NextResponse.json({ order });
}
