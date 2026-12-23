import { cookies } from "next/headers";
import { STORE_CONFIG } from "@/constants/store";
import { getLiveProductsByIds } from "@/features/products/queries";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { roundCurrency } from "@/lib/utils/format";
import type { CartDisplayItem, CartState } from "@/types/domain";
import { calculateCartTotals } from "./pricing";

export const GUEST_CART_COOKIE = "oxygen_guest_cart";

export interface GuestCartEntry {
  productId: string;
  quantity: number;
}

export function parseGuestCartCookie(raw: string | undefined): GuestCartEntry[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (entry): entry is GuestCartEntry =>
          Boolean(entry) &&
          typeof entry === "object" &&
          typeof (entry as GuestCartEntry).productId === "string" &&
          typeof (entry as GuestCartEntry).quantity === "number" &&
          Number.isInteger((entry as GuestCartEntry).quantity) &&
          (entry as GuestCartEntry).quantity > 0
      )
      .slice(0, 20);
  } catch {
    return [];
  }
}

export async function readGuestCartEntries(): Promise<GuestCartEntry[]> {
  const cookieStore = await cookies();
  return parseGuestCartCookie(cookieStore.get(GUEST_CART_COOKIE)?.value);
}

export async function writeGuestCartEntries(entries: GuestCartEntry[]): Promise<void> {
  const cookieStore = await cookies();
  if (entries.length === 0) {
    cookieStore.delete(GUEST_CART_COOKIE);
    return;
  }
  cookieStore.set(GUEST_CART_COOKIE, JSON.stringify(entries), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

async function getOrCreateUserCartId(userId: string): Promise<string | null> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const { data: existing } = await supabase
    .from("carts")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle();

  if (existing?.id) return existing.id;

  const { data: created, error } = await supabase
    .from("carts")
    .insert({ user_id: userId })
    .select("id")
    .single();

  if (error || !created) return null;
  return created.id;
}

/**
 * Merges any guest cookie cart items into the authenticated user's persisted Supabase cart.
 */
export async function mergeGuestCartIntoUserCart(userId: string): Promise<void> {
  const guestEntries = await readGuestCartEntries();
  if (guestEntries.length === 0) return;

  const supabase = await createServerSupabaseClient();
  if (!supabase) return;

  const cartId = await getOrCreateUserCartId(userId);
  if (!cartId) return;

  const products = await getLiveProductsByIds(guestEntries.map((e) => e.productId));
  const productMap = new Map(products.map((p) => [p.id, p]));

  const { data: existingItems } = await supabase
    .from("cart_items")
    .select("id, product_id, quantity")
    .eq("cart_id", cartId);

  const existingMap = new Map(
    (existingItems ?? []).map((item) => [item.product_id as string, item.quantity as number])
  );

  for (const guestItem of guestEntries) {
    const product = productMap.get(guestItem.productId);
    if (!product || product.stock_quantity <= 0) continue;

    const currentQty = existingMap.get(guestItem.productId) ?? 0;
    const mergedQty = Math.min(
      currentQty + guestItem.quantity,
      product.stock_quantity,
      STORE_CONFIG.maxCartQtyPerItem
    );

    if (mergedQty <= 0) continue;

    await supabase.from("cart_items").upsert(
      {
        cart_id: cartId,
        product_id: guestItem.productId,
        quantity: mergedQty,
      },
      { onConflict: "cart_id,product_id" }
    );
  }

  await writeGuestCartEntries([]);
}

export async function getCartState(): Promise<CartState> {
  const supabase = await createServerSupabaseClient();

  let entries: GuestCartEntry[] = [];
  let mode: CartState["mode"] = "guest";

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      mode = "authenticated";
      const { data: cart } = await supabase
        .from("carts")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (cart?.id) {
        const { data: rows } = await supabase
          .from("cart_items")
          .select("product_id, quantity")
          .eq("cart_id", cart.id);

        entries = (rows ?? []).map((r) => ({
          productId: r.product_id as string,
          quantity: Number(r.quantity),
        }));
      }
    } else {
      entries = await readGuestCartEntries();
    }
  } else {
    entries = await readGuestCartEntries();
  }

  if (entries.length === 0) {
    return {
      items: [],
      totals: calculateCartTotals([]),
      mode,
      warnings: [],
    };
  }

  const products = await getLiveProductsByIds(entries.map((e) => e.productId));
  const productMap = new Map(products.map((p) => [p.id, p]));
  const warnings: string[] = [];
  const items: CartDisplayItem[] = [];

  for (const entry of entries) {
    const product = productMap.get(entry.productId);
    if (!product) {
      warnings.push("An unavailable item was removed from your cart view.");
      continue;
    }

    const clampedQty =
      product.stock_quantity > 0
        ? Math.min(entry.quantity, product.stock_quantity, STORE_CONFIG.maxCartQtyPerItem)
        : 0;

    if (product.stock_quantity === 0) {
      warnings.push(`${product.name} is currently out of stock.`);
    } else if (clampedQty < entry.quantity) {
      warnings.push(`Quantity for ${product.name} adjusted to available stock (${clampedQty}).`);
    }

    items.push({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      sku: product.sku,
      unitPrice: product.price,
      compareAtPrice: product.compare_at_price,
      quantity: clampedQty > 0 ? clampedQty : entry.quantity,
      lineTotal: roundCurrency(product.price * (clampedQty > 0 ? clampedQty : entry.quantity)),
      stockQuantity: product.stock_quantity,
      featuredImage: product.featured_image,
      inStock: product.stock_quantity > 0,
    });
  }

  const purchasableItems = items.filter((i) => i.inStock);
  return {
    items,
    totals: calculateCartTotals(purchasableItems),
    mode,
    warnings,
  };
}

export async function addItemToCart(productId: string, quantity: number): Promise<CartState> {
  const products = await getLiveProductsByIds([productId]);
  const product = products[0];

  if (!product) {
    throw new Error("Product is unavailable or database is not configured.");
  }
  if (product.stock_quantity <= 0) {
    throw new Error("This product is currently out of stock.");
  }

  const supabase = await createServerSupabaseClient();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;

  if (user && supabase) {
    const cartId = await getOrCreateUserCartId(user.id);
    if (!cartId) throw new Error("Unable to initialize user cart.");

    const { data: existing } = await supabase
      .from("cart_items")
      .select("quantity")
      .eq("cart_id", cartId)
      .eq("product_id", productId)
      .maybeSingle();

    const nextQty = Math.min(
      (existing?.quantity ?? 0) + quantity,
      product.stock_quantity,
      STORE_CONFIG.maxCartQtyPerItem
    );

    const { error } = await supabase.from("cart_items").upsert(
      {
        cart_id: cartId,
        product_id: productId,
        quantity: nextQty,
      },
      { onConflict: "cart_id,product_id" }
    );
    if (error) throw new Error("Failed to save item to cart.");
  } else {
    const entries = await readGuestCartEntries();
    const existing = entries.find((e) => e.productId === productId);
    const nextQty = Math.min(
      (existing?.quantity ?? 0) + quantity,
      product.stock_quantity,
      STORE_CONFIG.maxCartQtyPerItem
    );
    const updated = existing
      ? entries.map((e) => (e.productId === productId ? { ...e, quantity: nextQty } : e))
      : [...entries, { productId, quantity: nextQty }];
    await writeGuestCartEntries(updated);
  }

  return getCartState();
}

export async function updateCartItemQuantity(productId: string, quantity: number): Promise<CartState> {
  const supabase = await createServerSupabaseClient();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;

  if (quantity <= 0) {
    if (user && supabase) {
      const { data: cart } = await supabase.from("carts").select("id").eq("user_id", user.id).maybeSingle();
      if (cart?.id) {
        await supabase.from("cart_items").delete().eq("cart_id", cart.id).eq("product_id", productId);
      }
    } else {
      const entries = await readGuestCartEntries();
      await writeGuestCartEntries(entries.filter((e) => e.productId !== productId));
    }
    return getCartState();
  }

  const products = await getLiveProductsByIds([productId]);
  const product = products[0];
  if (!product) {
    throw new Error("Product not found.");
  }
  if (product.stock_quantity <= 0) {
    throw new Error("This product is currently out of stock.");
  }

  const safeQty = Math.min(quantity, product.stock_quantity, STORE_CONFIG.maxCartQtyPerItem);

  if (user && supabase) {
    const cartId = await getOrCreateUserCartId(user.id);
    if (!cartId) throw new Error("Unable to locate user cart.");
    await supabase.from("cart_items").upsert(
      { cart_id: cartId, product_id: productId, quantity: safeQty },
      { onConflict: "cart_id,product_id" }
    );
  } else {
    const entries = await readGuestCartEntries();
    const exists = entries.some((e) => e.productId === productId);
    const updated = exists
      ? entries.map((e) => (e.productId === productId ? { ...e, quantity: safeQty } : e))
      : [...entries, { productId, quantity: safeQty }];
    await writeGuestCartEntries(updated);
  }

  return getCartState();
}
