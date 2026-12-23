import crypto from "node:crypto";
import Razorpay from "razorpay";

export function isRazorpayConfigured(): boolean {
  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  return (
    Boolean(keyId) &&
    Boolean(keySecret) &&
    !keyId!.includes("your_key_id") &&
    !keySecret!.includes("your_razorpay_key_secret")
  );
}

export function getRazorpayClient(): Razorpay {
  if (typeof window !== "undefined") {
    throw new Error("Razorpay secret client must never be initialized in the browser.");
  }

  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret || keyId.includes("your_key_id")) {
    throw new Error("Razorpay credentials are not configured on the server.");
  }

  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });
}

function timingSafeHexEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  secret?: string;
}): boolean {
  const secret = params.secret ?? process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;

  const payload = `${params.razorpayOrderId}|${params.razorpayPaymentId}`;
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("hex");

  return timingSafeHexEquals(expected, params.razorpaySignature);
}

export function verifyRazorpayWebhookSignature(params: {
  rawBody: string;
  signature: string;
  webhookSecret?: string;
}): boolean {
  const secret = params.webhookSecret ?? process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !params.signature) return false;

  const expected = crypto.createHmac("sha256", secret).update(params.rawBody).digest("hex");
  return timingSafeHexEquals(expected, params.signature);
}
