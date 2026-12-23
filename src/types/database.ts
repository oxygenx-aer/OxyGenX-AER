export type UserRole = "customer" | "admin";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export type PaymentStatus =
  | "pending"
  | "authorized"
  | "paid"
  | "failed"
  | "refunded";

export type ReviewModerationStatus = "pending" | "approved" | "rejected";

export type SupportMessageStatus = "open" | "in_progress" | "resolved" | "closed";

export type InventoryMovementReason =
  | "initial_stock"
  | "restock"
  | "order_paid"
  | "order_cancelled"
  | "order_refunded"
  | "manual_adjustment";

export interface SpecificationItem {
  key: string;
  label: string;
  value: string;
  verified?: boolean;
}

export interface ProductSpecificationsJson {
  is_placeholder?: boolean;
  verification_note?: string;
  items?: SpecificationItem[];
}

export interface ProfileRow {
  id: string;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface ProductRow {
  id: string;
  name: string;
  slug: string;
  description: string;
  short_description: string;
  price: number;
  compare_at_price: number | null;
  sku: string;
  stock_quantity: number;
  is_active: boolean;
  featured_image: string | null;
  model_3d_url: string | null;
  model_version: string;
  specifications: ProductSpecificationsJson;
  created_at: string;
  updated_at: string;
}

export interface ProductImageRow {
  id: string;
  product_id: string;
  image_url: string;
  alt_text: string;
  sort_order: number;
  created_at: string;
}

export interface ProductComponentRow {
  id: string;
  product_id: string;
  component_name: string;
  mesh_key: string;
  description: string;
  functionality: string;
  purification_role: string;
  material: string | null;
  maintenance_information: string | null;
  use_case: string | null;
  is_verified: boolean;
  model_asset_url: string | null;
  sort_order: number;
  created_at: string;
}

export interface CartRow {
  id: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface CartItemRow {
  id: string;
  cart_id: string;
  product_id: string;
  quantity: number;
  created_at: string;
  updated_at: string;
}

export interface ShippingAddressSnapshot {
  full_name: string;
  phone: string;
  address_line_1: string;
  address_line_2?: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
}

export interface AddressRow extends ShippingAddressSnapshot {
  id: string;
  user_id: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface OrderRow {
  id: string;
  user_id: string;
  order_number: string;
  subtotal: number;
  shipping_amount: number;
  tax_amount: number;
  total_amount: number;
  currency: "INR";
  order_status: OrderStatus;
  payment_status: PaymentStatus;
  shipping_address: ShippingAddressSnapshot;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  idempotency_key: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItemRow {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  unit_price: number;
  quantity: number;
  subtotal: number;
  created_at: string;
}

export interface PaymentRow {
  id: string;
  order_id: string;
  provider: string;
  provider_order_id: string;
  provider_payment_id: string | null;
  amount: number;
  currency: string;
  status: "created" | "authorized" | "captured" | "failed" | "refunded";
  payment_method: string | null;
  verified_at: string | null;
  created_at: string;
}

export interface ReviewRow {
  id: string;
  user_id: string;
  product_id: string;
  order_item_id: string | null;
  rating: number;
  title: string;
  content: string;
  is_verified_purchase: boolean;
  moderation_status: ReviewModerationStatus;
  created_at: string;
  updated_at: string;
}

export interface ReviewImageRow {
  id: string;
  review_id: string;
  image_url: string;
  created_at: string;
}

export interface SupportMessageRow {
  id: string;
  user_id: string | null;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: SupportMessageStatus;
  created_at: string;
}

export interface InventoryMovementRow {
  id: string;
  product_id: string;
  quantity_change: number;
  reason: InventoryMovementReason;
  order_id: string | null;
  created_at: string;
}
