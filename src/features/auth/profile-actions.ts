"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { AccountBundle, AccountUserSummary } from "@/components/account/types";
import { requireAuthenticatedUser, type AuthenticatedContext } from "@/features/auth/service";
import { getUserOrders } from "@/features/orders/service";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { detectImageMimeFromMagicBytes } from "@/lib/utils/security";
import { profileUpdateSchema, resetPasswordSchema } from "@/lib/validations/auth";
import { shippingAddressSchema } from "@/lib/validations/checkout";
import type { AddressRow, ProfileRow } from "@/types/database";

export interface SimpleActionResult {
  ok: boolean;
  message: string;
}

export interface ProfileActionResult extends SimpleActionResult {
  user?: AccountUserSummary;
  fieldErrors?: Record<string, string>;
}

export interface AvatarActionResult extends SimpleActionResult {
  avatarUrl?: string | null;
}

export interface AddressActionResult extends SimpleActionResult {
  addresses?: AddressRow[];
  fieldErrors?: Record<string, string>;
}

export interface PasswordActionResult extends SimpleActionResult {
  fieldErrors?: Record<string, string>;
}

export interface RefreshBundleResult extends SimpleActionResult {
  unauthenticated?: boolean;
  bundle?: AccountBundle;
}

const AVATAR_BUCKET = "user-avatars";
const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
const AVATAR_MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const uuidSchema = z.string().uuid("Invalid identifier.");

function mapAuthContextToUser(auth: AuthenticatedContext): AccountUserSummary {
  return {
    id: auth.userId,
    fullName: auth.profile?.full_name ?? "",
    email: auth.email,
    phone: auth.profile?.phone ?? "",
    avatarUrl: auth.profile?.avatar_url ?? null,
    emailConfirmed: auth.emailConfirmed,
    status: auth.emailConfirmed ? "Active" : "Pending verification",
    authMethod: auth.authMethod,
    hasPasswordAuth: auth.hasPasswordAuth,
    lastSignInAt: auth.lastSignInAt,
    createdAt: auth.accountCreatedAt ?? auth.profile?.created_at ?? null,
    updatedAt: auth.profile?.updated_at ?? null,
    role: auth.profile?.role ?? "customer",
  };
}

function extractOwnedAvatarPath(avatarUrl: string | null | undefined, userId: string): string | null {
  if (!avatarUrl) return null;
  const marker = `/storage/v1/object/public/${AVATAR_BUCKET}/`;
  const idx = avatarUrl.indexOf(marker);
  if (idx === -1) return null;
  const rawPath = avatarUrl.slice(idx + marker.length).split("?")[0];
  if (!rawPath) return null;
  const decoded = decodeURIComponent(rawPath);
  if (!decoded.startsWith(`${userId}/`) || decoded.includes("..")) return null;
  return decoded;
}

async function fetchUserAddresses(
  supabase: NonNullable<Awaited<ReturnType<typeof createServerSupabaseClient>>>,
  userId: string
): Promise<AddressRow[]> {
  const { data } = await supabase
    .from("addresses")
    .select("*")
    .eq("user_id", userId)
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: false });
  return (data as AddressRow[] | null) ?? [];
}

function mapZodFieldErrors(issues: z.ZodIssue[]): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    if (!result[key]) {
      result[key] = issue.message;
    }
  }
  return result;
}

async function persistProfilePatch(
  supabase: NonNullable<Awaited<ReturnType<typeof createServerSupabaseClient>>>,
  auth: AuthenticatedContext,
  patch: {
    full_name?: string;
    phone?: string | null;
    avatar_url?: string | null;
  }
): Promise<{ data: ProfileRow | null; error: unknown }> {
  const nowIso = new Date().toISOString();
  if (auth.profile) {
    return supabase
      .from("profiles")
      .update({ ...patch, updated_at: nowIso })
      .eq("id", auth.userId)
      .select("*")
      .single();
  }

  return supabase
    .from("profiles")
    .insert({
      id: auth.userId,
      ...patch,
      updated_at: nowIso,
    })
    .select("*")
    .single();
}

export async function refreshAccountBundleAction(): Promise<RefreshBundleResult> {
  try {
    const auth = await requireAuthenticatedUser();
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return { ok: false, message: "Database service is currently unavailable." };
    }

    const [orders, addresses] = await Promise.all([
      getUserOrders(auth.userId),
      fetchUserAddresses(supabase, auth.userId),
    ]);

    return {
      ok: true,
      message: "Account details refreshed.",
      bundle: {
        user: mapAuthContextToUser(auth),
        orders,
        addresses,
      },
    };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHENTICATED") {
      return { ok: false, unauthenticated: true, message: "Your session has expired. Please sign in again." };
    }
    return { ok: false, message: "Unable to refresh account details right now." };
  }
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

    const { error } = await persistProfilePatch(supabase, auth, {
      full_name: parsed.data.fullName,
      phone: parsed.data.phone || null,
    });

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
    const { data: created, error } = await supabase
      .from("addresses")
      .insert({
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
      })
      .select("id")
      .single();

    if (error || !created) return { ok: false, message: "Could not save shipping address." };

    if (isDefault) {
      await supabase
        .from("addresses")
        .update({ is_default: false })
        .eq("user_id", auth.userId)
        .neq("id", created.id);
    }

    revalidatePath("/account");
    revalidatePath("/checkout");
    return { ok: true, message: "Shipping address saved." };
  } catch {
    return { ok: false, message: "Authentication required." };
  }
}

export async function saveProfileDetailsAction(input: {
  fullName: string;
  phone: string;
}): Promise<ProfileActionResult> {
  try {
    const auth = await requireAuthenticatedUser();
    const parsed = profileUpdateSchema.safeParse({
      fullName: input.fullName,
      phone: input.phone,
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Please review the highlighted fields.",
        fieldErrors: mapZodFieldErrors(parsed.error.issues),
      };
    }

    const supabase = await createServerSupabaseClient();
    if (!supabase) return { ok: false, message: "Database unavailable." };

    const nowIso = new Date().toISOString();
    const { data, error } = await persistProfilePatch(supabase, auth, {
      full_name: parsed.data.fullName,
      phone: parsed.data.phone || null,
    });

    if (error) {
      return { ok: false, message: "Failed to save profile details." };
    }

    revalidatePath("/account");
    return {
      ok: true,
      message: "Personal information saved.",
      user: mapAuthContextToUser({
        ...auth,
        profile: data ?? {
          ...(auth.profile ?? {
            id: auth.userId,
            avatar_url: null,
            role: "customer",
            created_at: nowIso,
          }),
          full_name: parsed.data.fullName,
          phone: parsed.data.phone || null,
          updated_at: nowIso,
        },
      }),
    };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHENTICATED") {
      return { ok: false, message: "Please sign in again to update your profile." };
    }
    return { ok: false, message: "Unable to save profile details right now." };
  }
}

export async function uploadAvatarAction(formData: FormData): Promise<AvatarActionResult> {
  try {
    const auth = await requireAuthenticatedUser();
    const file = formData.get("avatar");

    if (!(file instanceof File) || file.size === 0) {
      return { ok: false, message: "Please select an image file to upload." };
    }

    const ext = AVATAR_MIME_TO_EXT[file.type];
    if (!ext) {
      return { ok: false, message: "Only JPG, PNG, and WebP images are supported." };
    }

    if (file.size > AVATAR_MAX_BYTES) {
      return { ok: false, message: "Image must be 2 MB or smaller." };
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const detectedMime = detectImageMimeFromMagicBytes(bytes);
    if (!detectedMime || detectedMime !== file.type) {
      return {
        ok: false,
        message: "Uploaded file contents do not match a valid JPG, PNG, or WebP image.",
      };
    }

    const supabase = await createServerSupabaseClient();
    if (!supabase) return { ok: false, message: "Storage service is unavailable." };

    const previousPath = extractOwnedAvatarPath(auth.profile?.avatar_url, auth.userId);
    const objectPath = `${auth.userId}/avatar-${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from(AVATAR_BUCKET)
      .upload(objectPath, bytes, {
        contentType: detectedMime,
        upsert: false,
      });

    if (uploadError) {
      return { ok: false, message: "Could not upload profile photo. Please try again." };
    }

    const { data: publicUrlData } = supabase.storage
      .from(AVATAR_BUCKET)
      .getPublicUrl(objectPath);
    const newAvatarUrl = publicUrlData.publicUrl;

    const { error: profileError } = await persistProfilePatch(supabase, auth, {
      avatar_url: newAvatarUrl,
    });

    if (profileError) {
      await supabase.storage.from(AVATAR_BUCKET).remove([objectPath]).catch(() => {});
      return { ok: false, message: "Uploaded photo could not be linked to your profile." };
    }

    if (previousPath && previousPath !== objectPath) {
      await supabase.storage.from(AVATAR_BUCKET).remove([previousPath]).catch(() => {});
    }

    revalidatePath("/account");
    return {
      ok: true,
      message: "Profile portrait updated.",
      avatarUrl: newAvatarUrl,
    };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHENTICATED") {
      return { ok: false, message: "Please sign in again to update your profile photo." };
    }
    return { ok: false, message: "Unable to upload profile photo right now." };
  }
}

export async function removeAvatarAction(): Promise<AvatarActionResult> {
  try {
    const auth = await requireAuthenticatedUser();
    const supabase = await createServerSupabaseClient();
    if (!supabase) return { ok: false, message: "Database unavailable." };

    const previousPath = extractOwnedAvatarPath(auth.profile?.avatar_url, auth.userId);

    const { error } = await persistProfilePatch(supabase, auth, {
      avatar_url: null,
    });

    if (error) {
      return { ok: false, message: "Unable to remove profile photo." };
    }

    if (previousPath) {
      await supabase.storage.from(AVATAR_BUCKET).remove([previousPath]).catch(() => {});
    }

    revalidatePath("/account");
    return {
      ok: true,
      message: "Profile portrait removed.",
      avatarUrl: null,
    };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHENTICATED") {
      return { ok: false, message: "Please sign in again to remove your profile photo." };
    }
    return { ok: false, message: "Unable to remove profile photo right now." };
  }
}

export async function upsertAddressAction(input: {
  id?: string;
  full_name: string;
  phone: string;
  address_line_1: string;
  address_line_2?: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default?: boolean;
}): Promise<AddressActionResult> {
  try {
    const auth = await requireAuthenticatedUser();
    const parsed = shippingAddressSchema.safeParse({
      full_name: input.full_name,
      phone: input.phone,
      address_line_1: input.address_line_1,
      address_line_2: input.address_line_2 ?? "",
      city: input.city,
      state: input.state,
      postal_code: input.postal_code,
      country: input.country || "India",
      saveAddress: true,
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Please review the address fields.",
        fieldErrors: mapZodFieldErrors(parsed.error.issues),
      };
    }

    const supabase = await createServerSupabaseClient();
    if (!supabase) return { ok: false, message: "Database unavailable." };

    const existingList = await fetchUserAddresses(supabase, auth.userId);
    const trimmedId = input.id?.trim() || "";
    const isEdit = Boolean(trimmedId);

    if (isEdit && !uuidSchema.safeParse(trimmedId).success) {
      return { ok: false, message: "Invalid address identifier." };
    }
    if (isEdit && !existingList.some((a) => a.id === trimmedId)) {
      return { ok: false, message: "Address not found." };
    }

    const isFirst = !isEdit && existingList.length === 0;
    const makeDefault = Boolean(input.is_default) || isFirst;

    const payload = {
      full_name: parsed.data.full_name,
      phone: parsed.data.phone,
      address_line_1: parsed.data.address_line_1,
      address_line_2: parsed.data.address_line_2 || null,
      city: parsed.data.city,
      state: parsed.data.state,
      postal_code: parsed.data.postal_code,
      country: parsed.data.country,
      is_default: makeDefault,
    };

    let savedId = trimmedId;
    if (isEdit) {
      const { error } = await supabase
        .from("addresses")
        .update({ ...payload, updated_at: new Date().toISOString() })
        .eq("id", trimmedId)
        .eq("user_id", auth.userId);

      if (error) {
        return { ok: false, message: "Could not update shipping address." };
      }
    } else {
      const { data: created, error } = await supabase
        .from("addresses")
        .insert({
          user_id: auth.userId,
          ...payload,
        })
        .select("id")
        .single();

      if (error || !created) {
        return { ok: false, message: "Could not save shipping address." };
      }
      savedId = created.id;
    }

    if (makeDefault && savedId) {
      await supabase
        .from("addresses")
        .update({ is_default: false })
        .eq("user_id", auth.userId)
        .neq("id", savedId);
    }

    let updated = await fetchUserAddresses(supabase, auth.userId);
    if (updated.length > 0 && !updated.some((a) => a.is_default)) {
      const fallbackId = updated[0].id;
      await supabase
        .from("addresses")
        .update({ is_default: true })
        .eq("id", fallbackId)
        .eq("user_id", auth.userId);
      updated = await fetchUserAddresses(supabase, auth.userId);
    }

    revalidatePath("/account");
    revalidatePath("/checkout");
    return {
      ok: true,
      message: isEdit ? "Shipping address updated." : "Shipping address saved.",
      addresses: updated,
    };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHENTICATED") {
      return { ok: false, message: "Please sign in again to manage addresses." };
    }
    return { ok: false, message: "Unable to save shipping address right now." };
  }
}

export async function setDefaultAddressAction(addressId: string): Promise<AddressActionResult> {
  try {
    const auth = await requireAuthenticatedUser();
    if (!uuidSchema.safeParse(addressId).success) {
      return { ok: false, message: "Invalid address identifier." };
    }

    const supabase = await createServerSupabaseClient();
    if (!supabase) return { ok: false, message: "Database unavailable." };

    const { data: target, error: findError } = await supabase
      .from("addresses")
      .select("id")
      .eq("id", addressId)
      .eq("user_id", auth.userId)
      .maybeSingle();

    if (findError || !target) {
      return { ok: false, message: "Address not found." };
    }

    const { error } = await supabase
      .from("addresses")
      .update({ is_default: true, updated_at: new Date().toISOString() })
      .eq("id", addressId)
      .eq("user_id", auth.userId);

    if (error) {
      return { ok: false, message: "Unable to update default delivery address." };
    }

    await supabase
      .from("addresses")
      .update({ is_default: false })
      .eq("user_id", auth.userId)
      .neq("id", addressId);

    const updated = await fetchUserAddresses(supabase, auth.userId);
    revalidatePath("/account");
    revalidatePath("/checkout");
    return {
      ok: true,
      message: "Default delivery address updated.",
      addresses: updated,
    };
  } catch {
    return { ok: false, message: "Authentication required." };
  }
}

export async function removeAddressAction(addressId: string): Promise<AddressActionResult> {
  try {
    const auth = await requireAuthenticatedUser();
    if (!uuidSchema.safeParse(addressId).success) {
      return { ok: false, message: "Invalid address identifier." };
    }

    const supabase = await createServerSupabaseClient();
    if (!supabase) return { ok: false, message: "Database unavailable." };

    const { data: existing } = await supabase
      .from("addresses")
      .select("id, is_default")
      .eq("id", addressId)
      .eq("user_id", auth.userId)
      .maybeSingle();

    if (!existing) {
      return { ok: false, message: "Address not found." };
    }

    const { error } = await supabase
      .from("addresses")
      .delete()
      .eq("id", addressId)
      .eq("user_id", auth.userId);

    if (error) {
      return { ok: false, message: "Unable to delete address." };
    }

    let updated = await fetchUserAddresses(supabase, auth.userId);
    if (existing.is_default && updated.length > 0 && !updated.some((a) => a.is_default)) {
      await supabase
        .from("addresses")
        .update({ is_default: true })
        .eq("id", updated[0].id)
        .eq("user_id", auth.userId);
      updated = await fetchUserAddresses(supabase, auth.userId);
    }

    revalidatePath("/account");
    revalidatePath("/checkout");
    return {
      ok: true,
      message: "Shipping address deleted.",
      addresses: updated,
    };
  } catch {
    return { ok: false, message: "Authentication required." };
  }
}

export async function changePasswordAction(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<PasswordActionResult> {
  try {
    const auth = await requireAuthenticatedUser();

    if (!auth.hasPasswordAuth) {
      return {
        ok: false,
        message:
          "Your account signs in with an external provider (such as Google). Password changes are managed by that provider.",
      };
    }

    if (!input.currentPassword) {
      return {
        ok: false,
        message: "Please enter your current password.",
        fieldErrors: { currentPassword: "Please enter your current password." },
      };
    }

    const parsed = resetPasswordSchema.safeParse({
      password: input.newPassword,
      confirmPassword: input.confirmPassword,
    });

    if (!parsed.success) {
      const mapped = mapZodFieldErrors(parsed.error.issues);
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Please review your password entries.",
        fieldErrors: {
          ...(mapped.password ? { newPassword: mapped.password } : {}),
          ...(mapped.confirmPassword ? { confirmPassword: mapped.confirmPassword } : {}),
        },
      };
    }

    if (input.currentPassword === parsed.data.password) {
      return {
        ok: false,
        message: "Your new password must be different from your current password.",
        fieldErrors: {
          newPassword: "Your new password must be different from your current password.",
        },
      };
    }

    const supabase = await createServerSupabaseClient();
    if (!supabase) return { ok: false, message: "Authentication service is unavailable." };

    const { error: verifyError } = await supabase.auth.signInWithPassword({
      email: auth.email,
      password: input.currentPassword,
    });

    if (verifyError) {
      return {
        ok: false,
        message: "Current password is incorrect.",
        fieldErrors: { currentPassword: "Current password is incorrect." },
      };
    }

    const { error: updateError } = await supabase.auth.updateUser({
      password: parsed.data.password,
    });

    if (updateError) {
      return {
        ok: false,
        message: updateError.message || "Unable to update your password right now.",
      };
    }

    return {
      ok: true,
      message: "Password updated successfully.",
    };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHENTICATED") {
      return { ok: false, message: "Your session has expired. Please sign in again." };
    }
    return { ok: false, message: "Unable to update password right now." };
  }
}

export async function deleteAddressAction(addressId: string): Promise<SimpleActionResult> {
  try {
    const auth = await requireAuthenticatedUser();
    if (!uuidSchema.safeParse(addressId).success) {
      return { ok: false, message: "Invalid address identifier." };
    }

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
