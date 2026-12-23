import { STORE_CONFIG } from "@/constants/store";
import { roundCurrency } from "@/lib/utils/format";
import type { CartDisplayItem, CartTotals } from "@/types/domain";

export interface PricingRules {
  gstRate: number;
  freeShippingThreshold: number;
  standardShippingFee: number;
}

const DEFAULT_PRICING_RULES: PricingRules = {
  gstRate: STORE_CONFIG.gstRate,
  freeShippingThreshold: STORE_CONFIG.freeShippingThreshold,
  standardShippingFee: STORE_CONFIG.standardShippingFee,
};

/**
 * Computes authoritative cart totals strictly from server-verified unit prices.
 * Never consumes client-supplied pricing or totals.
 */
export function calculateCartTotals(
  items: Pick<CartDisplayItem, "unitPrice" | "quantity">[],
  rules: PricingRules = DEFAULT_PRICING_RULES
): CartTotals {
  const itemCount = items.reduce((acc, item) => acc + Math.max(0, item.quantity), 0);

  if (itemCount === 0) {
    return {
      subtotal: 0,
      shippingAmount: 0,
      taxAmount: 0,
      totalAmount: 0,
      currency: "INR",
      itemCount: 0,
      freeShippingThreshold: rules.freeShippingThreshold,
      gstRate: rules.gstRate,
    };
  }

  const subtotal = roundCurrency(
    items.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0)
  );

  const shippingAmount =
    subtotal >= rules.freeShippingThreshold ? 0 : roundCurrency(rules.standardShippingFee);

  const taxAmount = roundCurrency(subtotal * rules.gstRate);
  const totalAmount = roundCurrency(subtotal + shippingAmount + taxAmount);

  return {
    subtotal,
    shippingAmount,
    taxAmount,
    totalAmount,
    currency: "INR",
    itemCount,
    freeShippingThreshold: rules.freeShippingThreshold,
    gstRate: rules.gstRate,
  };
}
