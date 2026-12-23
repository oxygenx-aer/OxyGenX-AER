import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { OrderItemRow, OrderRow } from "@/types/database";
import type { OrderWithItems } from "@/types/domain";
export { getAllowedNextStatuses, isValidOrderTransition } from "./transitions";

export async function getUserOrders(userId: string): Promise<OrderWithItems[]> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];

  const { data: orders, error } = await supabase
    .from("orders")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error || !orders || orders.length === 0) return [];

  const orderIds = orders.map((o) => o.id as string);
  const { data: items } = await supabase
    .from("order_items")
    .select("*")
    .in("order_id", orderIds);

  const itemsByOrder = new Map<string, OrderItemRow[]>();
  for (const raw of (items as OrderItemRow[] | null) ?? []) {
    const existing = itemsByOrder.get(raw.order_id) ?? [];
    existing.push({
      ...raw,
      unit_price: Number(raw.unit_price),
      subtotal: Number(raw.subtotal),
    });
    itemsByOrder.set(raw.order_id, existing);
  }

  return (orders as OrderRow[]).map((order) => ({
    ...order,
    subtotal: Number(order.subtotal),
    shipping_amount: Number(order.shipping_amount),
    tax_amount: Number(order.tax_amount),
    total_amount: Number(order.total_amount),
    items: itemsByOrder.get(order.id) ?? [],
  }));
}

export async function getUserOrderById(userId: string, orderId: string): Promise<OrderWithItems | null> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const { data: order, error } = await supabase
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !order) return null;

  const { data: items } = await supabase
    .from("order_items")
    .select("*")
    .eq("order_id", order.id);

  return {
    ...(order as OrderRow),
    subtotal: Number(order.subtotal),
    shipping_amount: Number(order.shipping_amount),
    tax_amount: Number(order.tax_amount),
    total_amount: Number(order.total_amount),
    items: ((items as OrderItemRow[] | null) ?? []).map((item) => ({
      ...item,
      unit_price: Number(item.unit_price),
      subtotal: Number(item.subtotal),
    })),
  };
}
