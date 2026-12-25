"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { requireAdminUser } from "@/features/auth/service";
import { isValidOrderTransition } from "@/features/orders/transitions";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { isSafeAssetUrl } from "@/lib/utils/security";
import {
  adminInventoryAdjustSchema,
  adminOrderStatusSchema,
  adminProductSchema,
  adminSpecificationListSchema,
} from "@/lib/validations/admin";
import { reviewModerationSchema } from "@/lib/validations/reviews";
import type { OrderStatus } from "@/types/database";

export interface AdminActionResult {
  ok: boolean;
  message: string;
}

export async function upsertAdminProductAction(
  _prev: AdminActionResult,
  formData: FormData
): Promise<AdminActionResult> {
  try {
    await requireAdminUser();
    const adminDb = createServiceRoleClient();
    if (!adminDb) return { ok: false, message: "Service role database client unavailable." };

    const parsed = adminProductSchema.safeParse({
      id: formData.get("id") || undefined,
      name: formData.get("name"),
      slug: formData.get("slug"),
      short_description: formData.get("short_description"),
      description: formData.get("description"),
      price: formData.get("price"),
      compare_at_price: formData.get("compare_at_price"),
      sku: formData.get("sku"),
      stock_quantity: formData.get("stock_quantity"),
      is_active: formData.get("is_active") === "on" || formData.get("is_active") === "true",
      featured_image: (formData.get("featured_image") as string) || null,
      model_3d_url: (formData.get("model_3d_url") as string) || null,
      model_version: (formData.get("model_version") as string) || "v1",
    });

    if (!parsed.success) {
      return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid product data." };
    }

    const { id, ...fields } = parsed.data;
    if (fields.compare_at_price !== null && fields.compare_at_price <= fields.price) {
      return {
        ok: false,
        message: "Compare-at price must be strictly greater than selling price to represent a genuine discount.",
      };
    }

    if (id) {
      const { error } = await adminDb.from("products").update(fields).eq("id", id);
      if (error) return { ok: false, message: error.message };
    } else {
      const { data: inserted, error } = await adminDb
        .from("products")
        .insert(fields)
        .select("id")
        .single();
      if (error || !inserted) return { ok: false, message: error?.message ?? "Failed to create product." };

      if (fields.stock_quantity > 0) {
        await adminDb.from("inventory_movements").insert({
          product_id: inserted.id,
          quantity_change: fields.stock_quantity,
          reason: "initial_stock",
        });
      }
    }

    updateTag("oxygen-catalog");
    revalidatePath("/admin");
    revalidatePath("/");
    return { ok: true, message: "Product saved successfully." };
  } catch {
    return { ok: false, message: "Admin authorization required." };
  }
}

export async function updateProductSpecificationsAction(
  payload: unknown
): Promise<AdminActionResult> {
  try {
    await requireAdminUser();
    const adminDb = createServiceRoleClient();
    if (!adminDb) return { ok: false, message: "Service role client unavailable." };

    const parsed = adminSpecificationListSchema.safeParse(payload);
    if (!parsed.success) {
      return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid specifications payload." };
    }

    const { error } = await adminDb
      .from("products")
      .update({
        specifications: {
          is_placeholder: parsed.data.is_placeholder,
          verification_note: parsed.data.verification_note,
          items: parsed.data.items,
        },
      })
      .eq("id", parsed.data.productId);

    if (error) return { ok: false, message: "Failed to save specifications." };

    updateTag("oxygen-catalog");
    revalidatePath("/admin");
    revalidatePath("/");
    return { ok: true, message: "Specifications updated." };
  } catch {
    return { ok: false, message: "Admin authorization required." };
  }
}

export async function adjustInventoryAction(
  _prev: AdminActionResult,
  formData: FormData
): Promise<AdminActionResult> {
  try {
    await requireAdminUser();
    const adminDb = createServiceRoleClient();
    if (!adminDb) return { ok: false, message: "Service role client unavailable." };

    const parsed = adminInventoryAdjustSchema.safeParse({
      productId: formData.get("productId"),
      quantityChange: formData.get("quantityChange"),
      reason: formData.get("reason"),
    });

    if (!parsed.success) {
      return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid stock adjustment." };
    }

    const { data: product } = await adminDb
      .from("products")
      .select("stock_quantity")
      .eq("id", parsed.data.productId)
      .single();

    if (!product) return { ok: false, message: "Product not found." };

    const nextStock = Number(product.stock_quantity) + parsed.data.quantityChange;
    if (nextStock < 0) {
      return { ok: false, message: "Resulting stock cannot be negative." };
    }

    const { error } = await adminDb
      .from("products")
      .update({ stock_quantity: nextStock })
      .eq("id", parsed.data.productId);

    if (error) return { ok: false, message: "Failed to adjust inventory." };

    await adminDb.from("inventory_movements").insert({
      product_id: parsed.data.productId,
      quantity_change: parsed.data.quantityChange,
      reason: parsed.data.reason,
    });

    updateTag("oxygen-catalog");
    revalidatePath("/admin");
    revalidatePath("/");
    return { ok: true, message: `Inventory updated to ${nextStock} units.` };
  } catch {
    return { ok: false, message: "Admin authorization required." };
  }
}

export async function updateAdminOrderStatusAction(
  orderId: string,
  nextStatus: OrderStatus
): Promise<AdminActionResult> {
  try {
    await requireAdminUser();
    const adminDb = createServiceRoleClient();
    if (!adminDb) return { ok: false, message: "Service role client unavailable." };

    const parsed = adminOrderStatusSchema.safeParse({ orderId, orderStatus: nextStatus });
    if (!parsed.success) return { ok: false, message: "Invalid order status." };

    const { data: order } = await adminDb
      .from("orders")
      .select("id, order_status, payment_status")
      .eq("id", parsed.data.orderId)
      .single();

    if (!order) return { ok: false, message: "Order not found." };

    const currentStatus = order.order_status as OrderStatus;
    if (!isValidOrderTransition(currentStatus, parsed.data.orderStatus)) {
      return {
        ok: false,
        message: `Transition from ${currentStatus} to ${parsed.data.orderStatus} is not permitted.`,
      };
    }

    const updatePayload: Record<string, string> = { order_status: parsed.data.orderStatus };
    if (parsed.data.orderStatus === "refunded") {
      updatePayload.payment_status = "refunded";
    }

    const { error } = await adminDb
      .from("orders")
      .update(updatePayload)
      .eq("id", parsed.data.orderId);

    if (error) return { ok: false, message: "Failed to update order status." };

    // Restock inventory if a paid order transitions to cancelled or refunded
    if (
      order.payment_status === "paid" &&
      (parsed.data.orderStatus === "cancelled" || parsed.data.orderStatus === "refunded") &&
      currentStatus !== "cancelled" &&
      currentStatus !== "refunded"
    ) {
      await adminDb.rpc("restock_order_inventory", {
        p_order_id: order.id,
        p_reason: parsed.data.orderStatus === "refunded" ? "order_refunded" : "order_cancelled",
      });
      updateTag("oxygen-catalog");
    }

    revalidatePath("/admin");
    return { ok: true, message: `Order updated to ${parsed.data.orderStatus}.` };
  } catch {
    return { ok: false, message: "Admin authorization required." };
  }
}

export async function moderateReviewAction(
  reviewId: string,
  moderationStatus: "pending" | "approved" | "rejected"
): Promise<AdminActionResult> {
  try {
    await requireAdminUser();
    const adminDb = createServiceRoleClient();
    if (!adminDb) return { ok: false, message: "Service role client unavailable." };

    const parsed = reviewModerationSchema.safeParse({ reviewId, moderationStatus });
    if (!parsed.success) return { ok: false, message: "Invalid moderation request." };

    const { error } = await adminDb
      .from("reviews")
      .update({ moderation_status: parsed.data.moderationStatus })
      .eq("id", parsed.data.reviewId);

    if (error) return { ok: false, message: "Failed to moderate review." };

    updateTag("oxygen-reviews");
    revalidatePath("/admin");
    revalidatePath("/");
    return { ok: true, message: `Review marked as ${parsed.data.moderationStatus}.` };
  } catch {
    return { ok: false, message: "Admin authorization required." };
  }
}

export async function registerAdminProductImageAction(
  productId: string,
  imageUrl: string,
  altText: string,
  setFeatured: boolean
): Promise<AdminActionResult> {
  try {
    await requireAdminUser();
    if (!z.string().uuid().safeParse(productId).success) {
      return { ok: false, message: "Invalid product ID." };
    }
    if (!imageUrl.trim() || !isSafeAssetUrl(imageUrl)) {
      return { ok: false, message: "Invalid image URL." };
    }

    const adminDb = createServiceRoleClient();
    if (!adminDb) return { ok: false, message: "Service role client unavailable." };

    const { data: existing } = await adminDb
      .from("product_images")
      .select("sort_order")
      .eq("product_id", productId)
      .order("sort_order", { ascending: false })
      .limit(1);

    const nextOrder = ((existing?.[0]?.sort_order as number | undefined) ?? 0) + 1;

    const { error } = await adminDb.from("product_images").insert({
      product_id: productId,
      image_url: imageUrl,
      alt_text: altText || "OxyGen product image",
      sort_order: nextOrder,
    });

    if (error) return { ok: false, message: "Failed to save product image." };

    if (setFeatured) {
      await adminDb.from("products").update({ featured_image: imageUrl }).eq("id", productId);
    }

    updateTag("oxygen-catalog");
    revalidatePath("/admin");
    revalidatePath("/");
    return { ok: true, message: "Product image attached." };
  } catch {
    return { ok: false, message: "Admin authorization required." };
  }
}

export async function updateSupportMessageStatusAction(
  messageId: string,
  status: "open" | "in_progress" | "resolved" | "closed"
): Promise<AdminActionResult> {
  try {
    await requireAdminUser();
    if (!z.string().uuid().safeParse(messageId).success) {
      return { ok: false, message: "Invalid support message ID." };
    }
    if (!["open", "in_progress", "resolved", "closed"].includes(status)) {
      return { ok: false, message: "Invalid support status." };
    }

    const adminDb = createServiceRoleClient();
    if (!adminDb) return { ok: false, message: "Service role client unavailable." };

    const { error } = await adminDb
      .from("support_messages")
      .update({ status })
      .eq("id", messageId);

    if (error) return { ok: false, message: "Failed to update support ticket." };
    revalidatePath("/admin");
    return { ok: true, message: `Ticket marked ${status}.` };
  } catch {
    return { ok: false, message: "Admin authorization required." };
  }
}
