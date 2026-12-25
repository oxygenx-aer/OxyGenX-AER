import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { calculateCartTotals } from "@/features/cart/pricing";
import { parseGuestCartCookie } from "@/features/cart/service";
import { isValidOrderTransition } from "@/features/orders/transitions";
import {
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "@/lib/razorpay/server";
import { adminProductSchema } from "@/lib/validations/admin";
import { shippingAddressSchema } from "@/lib/validations/checkout";
import { reviewSubmitSchema } from "@/lib/validations/reviews";
import { buildOxygenJsonLd, getSiteUrl } from "@/lib/seo";
import {
  OWNER_WHATSAPP_NUMBER,
  buildWhatsAppEnquiryMessage,
  buildWhatsAppEnquiryUrl,
} from "@/lib/whatsapp";
import {
  consumeRateLimit,
  detectImageMimeFromMagicBytes,
  isSafeAssetUrl,
  resolveSafeSiteOrigin,
  sanitizeRelativeRedirect,
} from "@/lib/utils/security";

describe("OxyGen Server Pricing & Cart", () => {
  it("computes subtotal, free shipping, 18% GST, and total accurately", () => {
    const totals = calculateCartTotals(
      [{ unitPrice: 24999, quantity: 1 }],
      { gstRate: 0.18, freeShippingThreshold: 15000, standardShippingFee: 499 }
    );
    expect(totals.subtotal).toBe(24999);
    expect(totals.shippingAmount).toBe(0);
    expect(totals.taxAmount).toBe(4499.82);
    expect(totals.totalAmount).toBe(29498.82);
    expect(totals.currency).toBe("INR");
  });

  it("applies standard shipping below free-shipping threshold", () => {
    const totals = calculateCartTotals(
      [{ unitPrice: 5000, quantity: 2 }],
      { gstRate: 0.18, freeShippingThreshold: 15000, standardShippingFee: 499 }
    );
    expect(totals.subtotal).toBe(10000);
    expect(totals.shippingAmount).toBe(499);
    expect(totals.taxAmount).toBe(1800);
    expect(totals.totalAmount).toBe(12299);
  });

  it("returns zeroes for an empty cart", () => {
    const totals = calculateCartTotals([]);
    expect(totals.totalAmount).toBe(0);
    expect(totals.shippingAmount).toBe(0);
    expect(totals.itemCount).toBe(0);
  });

  it("parses valid guest cart cookies and rejects malformed payloads", () => {
    expect(parseGuestCartCookie(undefined)).toEqual([]);
    expect(parseGuestCartCookie("{not-json")).toEqual([]);
    expect(
      parseGuestCartCookie(
        JSON.stringify([
          { productId: "11111111-1111-4111-8111-111111111101", quantity: 2 },
          { productId: "bad", quantity: -3 },
        ])
      )
    ).toEqual([{ productId: "11111111-1111-4111-8111-111111111101", quantity: 2 }]);
  });
});

describe("OxyGen Razorpay Signature & Webhook Verification", () => {
  it("verifies valid checkout HMAC-SHA256 signatures and rejects tampering", () => {
    const secret = "test_razorpay_secret_key";
    const orderId = "order_OxyTest123";
    const paymentId = "pay_OxyPay456";
    const validSig = crypto
      .createHmac("sha256", secret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    expect(
      verifyRazorpayPaymentSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: validSig,
        secret,
      })
    ).toBe(true);

    expect(
      verifyRazorpayPaymentSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: "pay_Tampered999",
        razorpaySignature: validSig,
        secret,
      })
    ).toBe(false);
  });

  it("verifies webhook signatures strictly against raw request body", () => {
    const webhookSecret = "whsec_oxygen_test";
    const rawBody = JSON.stringify({ event: "payment.captured", payload: { id: "pay_1" } });
    const sig = crypto.createHmac("sha256", webhookSecret).update(rawBody).digest("hex");

    expect(
      verifyRazorpayWebhookSignature({ rawBody, signature: sig, webhookSecret })
    ).toBe(true);
    expect(
      verifyRazorpayWebhookSignature({
        rawBody: `${rawBody} `,
        signature: sig,
        webhookSecret,
      })
    ).toBe(false);
  });
});

describe("OxyGen Order State Transitions & Zod Validation", () => {
  it("enforces allowed order status progressions", () => {
    expect(isValidOrderTransition("pending", "confirmed")).toBe(true);
    expect(isValidOrderTransition("confirmed", "processing")).toBe(true);
    expect(isValidOrderTransition("shipped", "delivered")).toBe(true);
    expect(isValidOrderTransition("delivered", "pending")).toBe(false);
    expect(isValidOrderTransition("refunded", "confirmed")).toBe(false);
  });

  it("validates shipping PIN codes and genuine discounts", () => {
    expect(
      shippingAddressSchema.safeParse({
        full_name: "Ananya Rao",
        phone: "+91 9876543210",
        address_line_1: "14 Residency Road",
        city: "Bengaluru",
        state: "Karnataka",
        postal_code: "560025",
        country: "India",
      }).success
    ).toBe(true);

    expect(
      shippingAddressSchema.safeParse({
        full_name: "Ananya Rao",
        phone: "9876543210",
        address_line_1: "14 Residency Road",
        city: "Bengaluru",
        state: "Karnataka",
        postal_code: "000123",
      }).success
    ).toBe(false);

    expect(
      adminProductSchema.safeParse({
        name: "OxyGen Core-1",
        slug: "oxygen-core-1",
        short_description: "Modular architectural purifier system.",
        description: "Multi-stage architectural purifier designed for calm living.",
        price: 24999,
        compare_at_price: null,
        sku: "OXY-C1",
        stock_quantity: 10,
        is_active: true,
        model_version: "v1",
      }).success
    ).toBe(true);

    expect(
      reviewSubmitSchema.safeParse({
        productId: "11111111-1111-4111-8111-111111111101",
        orderItemId: "22222222-2222-4222-8222-222222222202",
        rating: 5,
        title: "Quiet daily airflow",
        content: "Fits naturally in the study and keeps evening air circulation calm.",
      }).success
    ).toBe(true);
  });
});

describe("OxyGen SEO Metadata & JSON-LD", () => {
  it("normalizes canonical origins and falls back safely on invalid env values", () => {
    expect(getSiteUrl("https://oxygenxaer.com/some/path/")).toBe("https://oxygenxaer.com");
    expect(getSiteUrl("not-a-valid-url")).toBe("http://localhost:3000");
    expect(getSiteUrl(undefined)).toBe("http://localhost:3000");
  });

  it("generates grounded JSON-LD graph excluding bracketed placeholder FAQs", () => {
    const schema = buildOxygenJsonLd("https://oxygenxaer.com");
    const graph = schema["@graph"];
    expect(graph.map((node) => node["@type"])).toEqual([
      "Organization",
      "WebSite",
      "WebPage",
      "FAQPage",
    ]);

    const faqNode = graph.find((node) => node["@type"] === "FAQPage");
    expect(faqNode).toBeDefined();
    if (faqNode && "mainEntity" in faqNode && faqNode.mainEntity) {
      const answers = faqNode.mainEntity.map((q) => q.acceptedAnswer.text);
      expect(answers.some((text) => text.startsWith("["))).toBe(false);
      expect(answers.length).toBe(15);
    }
  });
});

describe("OxyGen WhatsApp Enquiry Formatting", () => {
  it("formats structured enquiry details and preserves optional fallbacks", () => {
    const formatted = buildWhatsAppEnquiryMessage({
      name: "  Aarav Mehta ",
      email: "aarav@example.com",
      phone: "9825901278",
      organisation: "",
      enquiryType: "Product demo",
      message: "Looking for an AER prototype demonstration.",
    });

    expect(formatted).toContain("*New OxyGenX AER Enquiry*");
    expect(formatted).toContain("Name : Aarav Mehta");
    expect(formatted).toContain("Email : aarav@example.com");
    expect(formatted).toContain("Phone number : 9825901278");
    expect(formatted).toContain("Organisation : Not provided");
    expect(formatted).toContain("Enquiry type : Product demo");
    expect(formatted).toContain("Message : Looking for an AER prototype demonstration.");
  });

  it("builds a properly encoded wa.me deep link targeting the owner number", () => {
    const urlString = buildWhatsAppEnquiryUrl({
      name: "Aarav",
      email: "aarav@example.com",
      phone: "+91 98259 01278",
      organisation: "OxyGen Lab",
      enquiryType: "Partnership",
      message: "Schedule call",
    });

    const parsed = new URL(urlString);
    expect(parsed.origin).toBe("https://wa.me");
    expect(parsed.pathname).toBe(`/${OWNER_WHATSAPP_NUMBER}`);
    expect(parsed.searchParams.get("text")).toContain("Name : Aarav");
    expect(parsed.searchParams.get("text")).toContain("Organisation : OxyGen Lab");
    expect(parsed.searchParams.get("text")).toContain("Enquiry type : Partnership");
  });
});

describe("OxyGen Security & Input Hardening", () => {
  it("sanitizes relative redirect paths and blocks open-redirect bypasses", () => {
    expect(sanitizeRelativeRedirect("/account")).toBe("/account");
    expect(sanitizeRelativeRedirect("/auth/login?next=/checkout")).toBe("/auth/login?next=/checkout");
    expect(sanitizeRelativeRedirect("//evil.com")).toBe("/account");
    expect(sanitizeRelativeRedirect("/\\evil.com")).toBe("/account");
    expect(sanitizeRelativeRedirect("https://evil.com")).toBe("/account");
    expect(sanitizeRelativeRedirect("/account\r\nX-Injected: 1")).toBe("/account");
  });

  it("validates forwarded host headers cleanly in resolveSafeSiteOrigin", () => {
    expect(resolveSafeSiteOrigin("oxygenxaer.com", "https")).toBe("https://oxygenxaer.com");
    expect(resolveSafeSiteOrigin("localhost:3000", "http")).toBe("http://localhost:3000");
    expect(resolveSafeSiteOrigin("bad host/path", "https")).toBe("http://localhost:3000");
  });

  it("detects valid image magic bytes and rejects spoofed binaries", () => {
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const jpgBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, 1]);
    const webpBytes = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
    const htmlPayload = new TextEncoder().encode("<html><script>alert(1)</script></html>");

    expect(detectImageMimeFromMagicBytes(pngBytes)).toBe("image/png");
    expect(detectImageMimeFromMagicBytes(jpgBytes)).toBe("image/jpeg");
    expect(detectImageMimeFromMagicBytes(webpBytes)).toBe("image/webp");
    expect(detectImageMimeFromMagicBytes(htmlPayload)).toBeNull();
  });

  it("validates safe asset URLs and blocks javascript:/data: protocols", () => {
    expect(isSafeAssetUrl("/images/oxygenx/hero.jpg")).toBe(true);
    expect(isSafeAssetUrl("https://cdn.example.com/model.glb")).toBe(true);
    expect(isSafeAssetUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeAssetUrl("data:text/html,<script>")).toBe(false);
    expect(isSafeAssetUrl("//evil.com/asset.png")).toBe(false);
    expect(
      adminProductSchema.safeParse({
        name: "OxyGen Core-1",
        slug: "oxygen-core-1",
        short_description: "Modular architectural purifier system.",
        description: "Multi-stage architectural purifier designed for calm living.",
        price: 24999,
        compare_at_price: null,
        sku: "OXY-C1",
        stock_quantity: 10,
        is_active: true,
        featured_image: "javascript:alert(1)",
        model_version: "v1",
      }).success
    ).toBe(false);
  });

  it("enforces sliding fixed-window rate limits per key", () => {
    const key = `test-rate-${Date.now()}`;
    expect(consumeRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(consumeRateLimit(key, 2, 60_000).allowed).toBe(true);
    const blocked = consumeRateLimit(key, 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);
  });
});
