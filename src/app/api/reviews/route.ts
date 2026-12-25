import { NextResponse } from "next/server";
import { z } from "zod";
import { getApprovedReviewsPage } from "@/features/reviews/queries";
import type { ReviewSortOption } from "@/types/domain";

const productIdSchema = z.string().uuid();

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const productId = searchParams.get("productId");
  if (!productId || !productIdSchema.safeParse(productId).success) {
    return NextResponse.json({ error: "Valid productId UUID is required." }, { status: 400 });
  }

  const sortParam = searchParams.get("sort");
  const sort: ReviewSortOption =
    sortParam === "highest" || sortParam === "lowest" ? sortParam : "recent";
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const pageSize = Math.min(20, Math.max(1, Number(searchParams.get("pageSize") ?? "6") || 6));

  const data = await getApprovedReviewsPage({ productId, sort, page, pageSize });
  return NextResponse.json(data);
}
