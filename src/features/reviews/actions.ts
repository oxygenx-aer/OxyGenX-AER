"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requireAuthenticatedUser } from "@/features/auth/service";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { reviewSubmitSchema, reviewUpdateSchema } from "@/lib/validations/reviews";

export interface ReviewActionResult {
  ok: boolean;
  message: string;
}

export async function submitReviewAction(
  _prev: ReviewActionResult,
  formData: FormData
): Promise<ReviewActionResult> {
  try {
    const auth = await requireAuthenticatedUser();
    const imageUrlsRaw = formData.get("imageUrls");
    const parsedImages =
      typeof imageUrlsRaw === "string" && imageUrlsRaw.trim()
        ? (JSON.parse(imageUrlsRaw) as string[])
        : [];

    const parsed = reviewSubmitSchema.safeParse({
      productId: formData.get("productId"),
      orderItemId: formData.get("orderItemId"),
      rating: formData.get("rating"),
      title: formData.get("title"),
      content: formData.get("content"),
      imageUrls: parsedImages,
    });

    if (!parsed.success) {
      return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid review fields." };
    }

    const supabase = await createServerSupabaseClient();
    if (!supabase) return { ok: false, message: "Database unavailable." };

    // Verify order item belongs to user & is paid before inserting
    const { data: eligibleItem } = await supabase
      .from("order_items")
      .select("id, product_id, orders!inner(user_id, payment_status)")
      .eq("id", parsed.data.orderItemId)
      .eq("product_id", parsed.data.productId)
      .maybeSingle();

    const orderMeta = eligibleItem?.orders as
      | { user_id?: string; payment_status?: string }
      | undefined;

    if (
      !eligibleItem ||
      orderMeta?.user_id !== auth.userId ||
      orderMeta?.payment_status !== "paid"
    ) {
      return {
        ok: false,
        message: "Only verified paid purchases of this product are eligible for review.",
      };
    }

    const { data: created, error } = await supabase
      .from("reviews")
      .insert({
        user_id: auth.userId,
        product_id: parsed.data.productId,
        order_item_id: parsed.data.orderItemId,
        rating: parsed.data.rating,
        title: parsed.data.title,
        content: parsed.data.content,
        is_verified_purchase: true,
        moderation_status: "pending",
      })
      .select("id")
      .single();

    if (error || !created) {
      return {
        ok: false,
        message:
          error?.code === "23505"
            ? "A review has already been submitted for this purchase item."
            : "Unable to submit your review.",
      };
    }

    if (parsed.data.imageUrls && parsed.data.imageUrls.length > 0) {
      await supabase.from("review_images").insert(
        parsed.data.imageUrls.map((url) => ({
          review_id: created.id,
          image_url: url,
        }))
      );
    }

    updateTag("oxygen-reviews");
    revalidatePath("/");
    return {
      ok: true,
      message: "Thank you. Your verified review has been submitted for moderation.",
    };
  } catch {
    return { ok: false, message: "Please sign in to submit a review." };
  }
}

export async function updateReviewAction(
  _prev: ReviewActionResult,
  formData: FormData
): Promise<ReviewActionResult> {
  try {
    const auth = await requireAuthenticatedUser();
    const parsed = reviewUpdateSchema.safeParse({
      reviewId: formData.get("reviewId"),
      rating: formData.get("rating"),
      title: formData.get("title"),
      content: formData.get("content"),
    });

    if (!parsed.success) {
      return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid review fields." };
    }

    const supabase = await createServerSupabaseClient();
    if (!supabase) return { ok: false, message: "Database unavailable." };

    const { error } = await supabase
      .from("reviews")
      .update({
        rating: parsed.data.rating,
        title: parsed.data.title,
        content: parsed.data.content,
        moderation_status: "pending",
      })
      .eq("id", parsed.data.reviewId)
      .eq("user_id", auth.userId);

    if (error) return { ok: false, message: "Could not update review." };

    updateTag("oxygen-reviews");
    revalidatePath("/");
    return { ok: true, message: "Review updated and queued for verification." };
  } catch {
    return { ok: false, message: "Authentication required." };
  }
}

export async function deleteReviewAction(reviewId: string): Promise<ReviewActionResult> {
  try {
    const auth = await requireAuthenticatedUser();
    const supabase = await createServerSupabaseClient();
    if (!supabase) return { ok: false, message: "Database unavailable." };

    const { error } = await supabase
      .from("reviews")
      .delete()
      .eq("id", reviewId)
      .eq("user_id", auth.userId);

    if (error) return { ok: false, message: "Unable to delete review." };

    updateTag("oxygen-reviews");
    revalidatePath("/");
    return { ok: true, message: "Review deleted." };
  } catch {
    return { ok: false, message: "Authentication required." };
  }
}
