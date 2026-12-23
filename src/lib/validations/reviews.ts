import { z } from "zod";

export const reviewSubmitSchema = z.object({
  productId: z.string().uuid("Invalid product ID."),
  orderItemId: z.string().uuid("A verified purchased item is required."),
  rating: z.coerce.number().int().min(1, "Select at least 1 star.").max(5),
  title: z.string().trim().min(3, "Title must be at least 3 characters.").max(120),
  content: z.string().trim().min(10, "Review must be at least 10 characters.").max(2000),
  imageUrls: z.array(z.string().url()).max(3).optional(),
});

export const reviewUpdateSchema = z.object({
  reviewId: z.string().uuid("Invalid review ID."),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().min(3).max(120),
  content: z.string().trim().min(10).max(2000),
});

export const reviewModerationSchema = z.object({
  reviewId: z.string().uuid(),
  moderationStatus: z.enum(["pending", "approved", "rejected"]),
});

export const supportMessageSchema = z.object({
  name: z.string().trim().min(2, "Name is required.").max(100),
  email: z.string().trim().email("Enter a valid email address."),
  subject: z.string().trim().min(3, "Subject is required.").max(150),
  message: z.string().trim().min(10, "Please describe your question (min 10 characters).").max(2000),
});
