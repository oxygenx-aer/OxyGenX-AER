import type {
  OrderItemRow,
  OrderRow,
  ProductComponentRow,
  ProductImageRow,
  ProductRow,
  ReviewImageRow,
  ReviewRow,
} from "./database";

export interface StorefrontProduct extends ProductRow {
  images: ProductImageRow[];
  components: ProductComponentRow[];
  dataSource: "database" | "fallback_unconfigured";
}

export interface CartDisplayItem {
  productId: string;
  slug: string;
  name: string;
  sku: string;
  unitPrice: number;
  compareAtPrice: number | null;
  quantity: number;
  lineTotal: number;
  stockQuantity: number;
  featuredImage: string | null;
  inStock: boolean;
}

export interface CartTotals {
  subtotal: number;
  shippingAmount: number;
  taxAmount: number;
  totalAmount: number;
  currency: "INR";
  itemCount: number;
  freeShippingThreshold: number;
  gstRate: number;
}

export interface CartState {
  items: CartDisplayItem[];
  totals: CartTotals;
  mode: "authenticated" | "guest";
  warnings: string[];
}

export interface RatingSummary {
  averageRating: number;
  totalReviews: number;
  distribution: {
    5: number;
    4: number;
    3: number;
    2: number;
    1: number;
  };
}

export interface ReviewWithDetails extends ReviewRow {
  authorName: string;
  images: ReviewImageRow[];
}

export interface EligibleOrderItem {
  orderItemId: string;
  orderId: string;
  orderNumber: string;
  purchasedAt: string;
  productId: string;
  productName: string;
}

export interface OrderWithItems extends OrderRow {
  items: OrderItemRow[];
}

export type ReviewSortOption = "recent" | "highest" | "lowest";
