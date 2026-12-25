import { z } from "zod";
import { isSafeAssetUrl } from "@/lib/utils/security";

export const adminProductSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(140),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens only.")
    .min(2)
    .max(140),
  short_description: z.string().trim().min(10).max(300),
  description: z.string().trim().min(20).max(4000),
  price: z.coerce.number().positive("Price must be greater than zero."),
  compare_at_price: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
    z.number().positive().nullable()
  ),
  sku: z.string().trim().min(3).max(64),
  stock_quantity: z.coerce.number().int().min(0).max(100000),
  is_active: z.boolean(),
  featured_image: z
    .string()
    .trim()
    .nullable()
    .optional()
    .refine((v) => isSafeAssetUrl(v), "Featured image must be a valid HTTP(S) or relative path."),
  model_3d_url: z
    .string()
    .trim()
    .nullable()
    .optional()
    .refine((v) => isSafeAssetUrl(v), "3D model URL must be a valid HTTP(S) or relative path."),
  model_version: z.string().trim().min(1).max(32).default("v1"),
});

export const adminSpecificationListSchema = z.object({
  productId: z.string().uuid(),
  is_placeholder: z.boolean(),
  verification_note: z.string().trim().max(400),
  items: z.array(
    z.object({
      key: z.string().trim().min(1).max(64),
      label: z.string().trim().min(1).max(120),
      value: z.string().trim().min(1).max(240),
      verified: z.boolean(),
    })
  ),
});

export const adminInventoryAdjustSchema = z.object({
  productId: z.string().uuid(),
  quantityChange: z.coerce.number().int().refine((v) => v !== 0, "Adjustment cannot be zero."),
  reason: z.enum(["restock", "manual_adjustment"]),
});

export const adminOrderStatusSchema = z.object({
  orderId: z.string().uuid(),
  orderStatus: z.enum(["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "refunded"]),
});
