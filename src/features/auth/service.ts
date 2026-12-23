import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { ProfileRow } from "@/types/database";

export interface AuthenticatedContext {
  userId: string;
  email: string;
  emailConfirmed: boolean;
  profile: ProfileRow | null;
}

export async function getCurrentUserWithProfile(): Promise<AuthenticatedContext | null> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  return {
    userId: user.id,
    email: user.email ?? "",
    emailConfirmed: Boolean(user.email_confirmed_at),
    profile: (profile as ProfileRow | null) ?? null,
  };
}

export async function requireAuthenticatedUser(): Promise<AuthenticatedContext> {
  const context = await getCurrentUserWithProfile();
  if (!context) {
    throw new Error("UNAUTHENTICATED");
  }
  return context;
}

export async function requireAdminUser(): Promise<AuthenticatedContext> {
  const context = await requireAuthenticatedUser();
  if (context.profile?.role !== "admin") {
    throw new Error("FORBIDDEN_ADMIN");
  }
  return context;
}
