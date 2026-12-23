import { NextResponse } from "next/server";
import { getFlagshipProduct } from "@/features/products/queries";

export async function GET() {
  const product = await getFlagshipProduct();
  return NextResponse.json({ product });
}
