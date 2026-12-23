import { createServiceRoleClient } from "@/lib/supabase/server";
import type {
  InventoryMovementRow,
  OrderItemRow,
  OrderRow,
  ProductRow,
  ProfileRow,
  ReviewRow,
  SupportMessageRow,
} from "@/types/database";
import type { OrderWithItems } from "@/types/domain";

export interface AdminDashboardData {
  metrics: {
    totalRevenueInr: number;
    paidOrderCount: number;
    pendingOrderCount: number;
    pendingReviewCount: number;
    openSupportCount: number;
    totalCustomers: number;
  };
  products: ProductRow[];
  recentOrders: OrderWithItems[];
  pendingReviews: (ReviewRow & { authorName: string })[];
  inventoryMovements: InventoryMovementRow[];
  supportMessages: SupportMessageRow[];
  customers: ProfileRow[];
}

export async function getAdminDashboardData(): Promise<AdminDashboardData | null> {
  const adminDb = createServiceRoleClient();
  if (!adminDb) return null;

  const [
    { data: products },
    { data: orders },
    { data: orderItems },
    { data: reviews },
    { data: movements },
    { data: supportMessages },
    { data: profiles },
  ] = await Promise.all([
    adminDb.from("products").select("*").order("created_at", { ascending: true }),
    adminDb.from("orders").select("*").order("created_at", { ascending: false }).limit(50),
    adminDb.from("order_items").select("*"),
    adminDb.from("reviews").select("*").order("created_at", { ascending: false }).limit(50),
    adminDb.from("inventory_movements").select("*").order("created_at", { ascending: false }).limit(30),
    adminDb.from("support_messages").select("*").order("created_at", { ascending: false }).limit(30),
    adminDb.from("profiles").select("*").order("created_at", { ascending: false }).limit(50),
  ]);

  const typedOrders = ((orders as OrderRow[] | null) ?? []).map((o) => ({
    ...o,
    subtotal: Number(o.subtotal),
    shipping_amount: Number(o.shipping_amount),
    tax_amount: Number(o.tax_amount),
    total_amount: Number(o.total_amount),
  }));

  const itemsMap = new Map<string, OrderItemRow[]>();
  for (const item of (orderItems as OrderItemRow[] | null) ?? []) {
    const arr = itemsMap.get(item.order_id) ?? [];
    arr.push({
      ...item,
      unit_price: Number(item.unit_price),
      subtotal: Number(item.subtotal),
    });
    itemsMap.set(item.order_id, arr);
  }

  const profileMap = new Map(
    ((profiles as ProfileRow[] | null) ?? []).map((p) => [p.id, p.full_name ?? "Customer"])
  );

  const paidOrders = typedOrders.filter((o) => o.payment_status === "paid");
  const totalRevenueInr = paidOrders.reduce((acc, o) => acc + o.total_amount, 0);
  const typedReviews = (reviews as ReviewRow[] | null) ?? [];
  const typedSupport = (supportMessages as SupportMessageRow[] | null) ?? [];

  return {
    metrics: {
      totalRevenueInr,
      paidOrderCount: paidOrders.length,
      pendingOrderCount: typedOrders.filter((o) => o.order_status === "pending").length,
      pendingReviewCount: typedReviews.filter((r) => r.moderation_status === "pending").length,
      openSupportCount: typedSupport.filter((s) => s.status === "open").length,
      totalCustomers: ((profiles as ProfileRow[] | null) ?? []).filter((p) => p.role === "customer").length,
    },
    products: ((products as ProductRow[] | null) ?? []).map((p) => ({
      ...p,
      price: Number(p.price),
      compare_at_price: p.compare_at_price !== null ? Number(p.compare_at_price) : null,
    })),
    recentOrders: typedOrders.map((o) => ({
      ...o,
      items: itemsMap.get(o.id) ?? [],
    })),
    pendingReviews: typedReviews.map((r) => ({
      ...r,
      authorName: profileMap.get(r.user_id) ?? "Customer",
    })),
    inventoryMovements: (movements as InventoryMovementRow[] | null) ?? [],
    supportMessages: typedSupport,
    customers: (profiles as ProfileRow[] | null) ?? [],
  };
}
