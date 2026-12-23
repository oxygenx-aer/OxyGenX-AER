import { cacheLife, cacheTag } from "next/cache";
import { createPublicSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import type { ReviewImageRow, ReviewRow } from "@/types/database";
import type {
  EligibleOrderItem,
  RatingSummary,
  ReviewSortOption,
  ReviewWithDetails,
} from "@/types/domain";

const EMPTY_SUMMARY: RatingSummary = {
  averageRating: 0,
  totalReviews: 0,
  distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
};

export async function getProductRatingSummary(productId: string): Promise<RatingSummary> {
  "use cache";
  cacheLife("minutes");
  cacheTag("oxygen-reviews");

  const supabase = createPublicSupabaseClient();
  if (!supabase) return EMPTY_SUMMARY;

  try {
    const { data, error } = await supabase.rpc("get_product_rating_summary", {
      p_product_id: productId,
    });

    if (error || !data || !Array.isArray(data) || data.length === 0) {
      return EMPTY_SUMMARY;
    }

    const row = data[0] as {
      average_rating: number | string;
      total_reviews: number | string;
      star_5: number | string;
      star_4: number | string;
      star_3: number | string;
      star_2: number | string;
      star_1: number | string;
    };

    return {
      averageRating: Number(row.average_rating ?? 0),
      totalReviews: Number(row.total_reviews ?? 0),
      distribution: {
        5: Number(row.star_5 ?? 0),
        4: Number(row.star_4 ?? 0),
        3: Number(row.star_3 ?? 0),
        2: Number(row.star_2 ?? 0),
        1: Number(row.star_1 ?? 0),
      },
    };
  } catch {
    return EMPTY_SUMMARY;
  }
}

export async function getApprovedReviewsPage(params: {
  productId: string;
  sort?: ReviewSortOption;
  page?: number;
  pageSize?: number;
}): Promise<{ reviews: ReviewWithDetails[]; hasMore: boolean; total: number }> {
  const { productId, sort = "recent", page = 1, pageSize = 6 } = params;
  const supabase = createPublicSupabaseClient();
  if (!supabase) return { reviews: [], hasMore: false, total: 0 };

  const from = Math.max(0, (page - 1) * pageSize);
  const to = from + pageSize - 1;

  let query = supabase
    .from("reviews")
    .select("*", { count: "exact" })
    .eq("product_id", productId)
    .eq("moderation_status", "approved");

  if (sort === "highest") {
    query = query.order("rating", { ascending: false }).order("created_at", { ascending: false });
  } else if (sort === "lowest") {
    query = query.order("rating", { ascending: true }).order("created_at", { ascending: false });
  } else {
    query = query.order("created_at", { ascending: false });
  }

  const { data: rows, count, error } = await query.range(from, to);
  if (error || !rows) return { reviews: [], hasMore: false, total: 0 };

  const typedRows = rows as ReviewRow[];
  if (typedRows.length === 0) {
    return { reviews: [], hasMore: false, total: count ?? 0 };
  }

  const reviewIds = typedRows.map((r) => r.id);
  const userIds = Array.from(new Set(typedRows.map((r) => r.user_id)));

  const [{ data: images }, { data: profiles }] = await Promise.all([
    supabase.from("review_images").select("*").in("review_id", reviewIds),
    supabase.from("profiles").select("id, full_name").in("id", userIds),
  ]);

  const imagesByReview = new Map<string, ReviewImageRow[]>();
  for (const img of (images as ReviewImageRow[] | null) ?? []) {
    const arr = imagesByReview.get(img.review_id) ?? [];
    arr.push(img);
    imagesByReview.set(img.review_id, arr);
  }

  const authorMap = new Map<string, string>(
    ((profiles as { id: string; full_name: string | null }[] | null) ?? []).map((p) => [
      p.id,
      p.full_name?.trim() || "Verified Customer",
    ])
  );

  const enriched: ReviewWithDetails[] = typedRows.map((r) => ({
    ...r,
    authorName: authorMap.get(r.user_id) ?? "Verified Customer",
    images: imagesByReview.get(r.id) ?? [],
  }));

  const total = count ?? enriched.length;
  return {
    reviews: enriched,
    total,
    hasMore: from + enriched.length < total,
  };
}

export async function getUserReviewEligibilityAndOwnReviews(
  userId: string,
  productId: string
): Promise<{
  eligibleOrderItems: EligibleOrderItem[];
  ownReviews: ReviewWithDetails[];
}> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return { eligibleOrderItems: [], ownReviews: [] };

  const [{ data: paidOrders }, { data: ownRows }] = await Promise.all([
    supabase
      .from("orders")
      .select("id, order_number, created_at, order_items(id, product_id, product_name)")
      .eq("user_id", userId)
      .eq("payment_status", "paid")
      .order("created_at", { ascending: false }),
    supabase
      .from("reviews")
      .select("*")
      .eq("user_id", userId)
      .eq("product_id", productId)
      .order("created_at", { ascending: false }),
  ]);

  const reviewedOrderItemIds = new Set(
    ((ownRows as ReviewRow[] | null) ?? [])
      .map((r) => r.order_item_id)
      .filter((id): id is string => Boolean(id))
  );

  const eligibleOrderItems: EligibleOrderItem[] = [];
  for (const order of paidOrders ?? []) {
    const items = (order.order_items ?? []) as {
      id: string;
      product_id: string;
      product_name: string;
    }[];
    for (const item of items) {
      if (item.product_id === productId && !reviewedOrderItemIds.has(item.id)) {
        eligibleOrderItems.push({
          orderItemId: item.id,
          orderId: order.id as string,
          orderNumber: order.order_number as string,
          purchasedAt: order.created_at as string,
          productId: item.product_id,
          productName: item.product_name,
        });
      }
    }
  }

  const ownReviewsList = (ownRows as ReviewRow[] | null) ?? [];
  const reviewIds = ownReviewsList.map((r) => r.id);
  const { data: ownImages } =
    reviewIds.length > 0
      ? await supabase.from("review_images").select("*").in("review_id", reviewIds)
      : { data: [] };

  const imgMap = new Map<string, ReviewImageRow[]>();
  for (const img of (ownImages as ReviewImageRow[] | null) ?? []) {
    const list = imgMap.get(img.review_id) ?? [];
    list.push(img);
    imgMap.set(img.review_id, list);
  }

  return {
    eligibleOrderItems,
    ownReviews: ownReviewsList.map((r) => ({
      ...r,
      authorName: "You",
      images: imgMap.get(r.id) ?? [],
    })),
  };
}
