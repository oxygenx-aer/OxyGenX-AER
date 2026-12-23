import { cacheLife, cacheTag } from "next/cache";
import { UNCONFIGURED_PRODUCT_FALLBACK } from "@/constants/store";
import { createPublicSupabaseClient } from "@/lib/supabase/server";
import type {
  ProductComponentRow,
  ProductImageRow,
  ProductRow,
} from "@/types/database";
import type { StorefrontProduct } from "@/types/domain";

export async function getFlagshipProduct(): Promise<StorefrontProduct> {
  "use cache";
  cacheLife("minutes");
  cacheTag("oxygen-catalog");

  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    return UNCONFIGURED_PRODUCT_FALLBACK;
  }

  try {
    const { data: product, error } = await supabase
      .from("products")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (error || !product) {
      return UNCONFIGURED_PRODUCT_FALLBACK;
    }

    const [{ data: images }, { data: components }] = await Promise.all([
      supabase
        .from("product_images")
        .select("*")
        .eq("product_id", product.id)
        .order("sort_order", { ascending: true }),
      supabase
        .from("product_components")
        .select("*")
        .eq("product_id", product.id)
        .order("sort_order", { ascending: true }),
    ]);

    const typedProduct = product as ProductRow;

    return {
      ...typedProduct,
      price: Number(typedProduct.price),
      compare_at_price:
        typedProduct.compare_at_price !== null ? Number(typedProduct.compare_at_price) : null,
      images: (images as ProductImageRow[] | null) ?? [],
      components: (components as ProductComponentRow[] | null) ?? [],
      dataSource: "database",
    };
  } catch {
    return UNCONFIGURED_PRODUCT_FALLBACK;
  }
}

export async function getLiveProductsByIds(productIds: string[]): Promise<ProductRow[]> {
  if (productIds.length === 0) return [];
  const supabase = createPublicSupabaseClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .in("id", productIds)
    .eq("is_active", true);

  if (error || !data) return [];

  return (data as ProductRow[]).map((p) => ({
    ...p,
    price: Number(p.price),
    compare_at_price: p.compare_at_price !== null ? Number(p.compare_at_price) : null,
  }));
}
