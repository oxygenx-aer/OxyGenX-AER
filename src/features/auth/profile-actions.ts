"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedUser } from "@/features/auth/service";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { profileUpdateSchema } from "@/lib/validations/auth";
import { shippingAddressSchema } from "@/lib/validations/checkout";

export interface SimpleActionResult {
  ok: boolean;
  message: string;
}

export async function updateProfileAction(
  _prev: SimpleActionResult,
  formData: FormData
): Promise<SimpleActionResult> {
  try {
    const auth = await requireAuthenticatedUser();
    const parsed = profileUpdateSchema.safeParse({
      fullName: formData.get("fullName"),
      phone: formData.get("phone"),
    });

    if (!parsed.success) {
      return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid profile input." };
    }

    const supabase = await createServerSupabaseClient();
    if (!supabase) return { ok: false, message: "Database unavailable." };

    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: parsed.data.fullName,
        phone: parsed.data.phone || null,
      })
      .eq("id", auth.userId);

    if (error) return { ok: false, message: "Failed to save profile details." };

    revalidatePath("/account");
    return { ok: true, message: "Profile updated." };
  } catch {
    return { ok: false, message: "Please sign in again to update your profile." };
  }
}

export async function saveAddressAction(
  _prev: SimpleActionResult,
  formData: FormData
): Promise<SimpleActionResult> {
  try {
    const auth = await requireAuthenticatedUser();
    const parsed = shippingAddressSchema.safeParse({
      full_name: formData.get("full_name"),
      phone: formData.get("phone"),
      address_line_1: formData.get("address_line_1"),
      address_line_2: formData.get("address_line_2"),
      city: formData.get("city"),
      state: formData.get("state"),
      postal_code: formData.get("postal_code"),
      country: formData.get("country") || "India",
      saveAddress: true,
    });

    if (!parsed.success) {
      return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid address fields." };
    }

    const supabase = await createServerSupabaseClient();
    if (!supabase) return { ok: false, message: "Database unavailable." };

    const isDefault = formData.get("is_default") === "on";
    if (isDefault) {
      await supabase.from("addresses").update({ is_default: false }).eq("user_id", auth.userId);
    }

    const { error } = await supabase.from("addresses").insert({
      user_id: auth.userId,
      full_name: parsed.data.full_name,
      phone: parsed.data.phone,
      address_line_1: parsed.data.address_line_1,
      address_line_2: parsed.data.address_line_2 || null,
      city: parsed.data.city,
      state: parsed.data.state,
      postal_code: parsed.data.postal_code,
      country: parsed.data.country,
      is_default: isDefault,
    });

    if (error) return { ok: false, message: "Could not save shipping address." };

    revalidatePath("/account");
    revalidatePath("/checkout");
    return { ok: true, message: "Shipping address saved." };
  } catch {
    return { ok: false, message: "Authentication required." };
  }
}

export async function deleteAddressAction(addressId: string): Promise<SimpleActionResult> {
  try {
    const auth = await requireAuthenticatedUser();
    const supabase = await createServerSupabaseClient();
    if (!supabase) return { ok: false, message: "Database unavailable." };

    const { error } = await supabase
      .from("addresses")
      .delete()
      .eq("id", addressId)
      .eq("user_id", auth.userId);

    if (error) return { ok: false, message: "Unable to delete address." };

    revalidatePath("/account");
    revalidatePath("/checkout");
    return { ok: true, message: "Address removed." };
  } catch {
    return { ok: false, message: "Authentication required." };
  }
}
