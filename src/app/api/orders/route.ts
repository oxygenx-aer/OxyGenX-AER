import { NextResponse } from "next/server";
import { getCurrentUserWithProfile } from "@/features/auth/service";
import { getUserOrders } from "@/features/orders/service";

export async function GET() {
  const auth = await getCurrentUserWithProfile();
  if (!auth) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const orders = await getUserOrders(auth.userId);
  return NextResponse.json({ orders });
}
