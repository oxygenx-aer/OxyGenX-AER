import { z } from "zod";

export const addToCartSchema = z.object({
  productId: z.string().uuid("Invalid product identifier."),
  quantity: z.coerce.number().int().min(1).max(10),
});

export const updateCartQtySchema = z.object({
  productId: z.string().uuid("Invalid product identifier."),
  quantity: z.coerce.number().int().min(0).max(10),
});

export const shippingAddressSchema = z.object({
  full_name: z.string().trim().min(2, "Recipient name is required.").max(100),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\s-]{8,15}$/, "Enter a valid contact phone number."),
  address_line_1: z.string().trim().min(5, "Street address is required.").max(200),
  address_line_2: z.string().trim().max(200).optional().or(z.literal("")),
  city: z.string().trim().min(2, "City is required.").max(80),
  state: z.string().trim().min(2, "State is required.").max(80),
  postal_code: z
    .string()
    .trim()
    .regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit Indian PIN code."),
  country: z.string().trim().min(2).max(60).default("India"),
  saveAddress: z.boolean().optional(),
});

export const createCheckoutOrderSchema = z.object({
  shippingAddress: shippingAddressSchema,
  idempotencyKey: z.string().trim().min(8).max(120),
});

export const verifyPaymentSchema = z.object({
  orderId: z.string().uuid("Invalid order ID."),
  razorpayOrderId: z.string().trim().min(5),
  razorpayPaymentId: z.string().trim().min(5),
  razorpaySignature: z.string().trim().min(10),
});
