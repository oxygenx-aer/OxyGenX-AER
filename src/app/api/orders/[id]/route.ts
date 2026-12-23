import { NextResponse } from "next/server";
import { getCurrentUserWithProfile } from "@/features/auth/service";
import { getUserOrderById } from "@/features/orders/service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getCurrentUserWithProfile();
  if (!auth) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { id } = await context.params;
  const order = await getUserOrderById(auth.userId, id);
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  return NextResponse.json({ order });
}
