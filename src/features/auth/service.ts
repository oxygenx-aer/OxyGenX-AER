import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { ProfileRow } from "@/types/database";

export interface AuthenticatedContext {
  userId: string;
  email: string;
  emailConfirmed: boolean;
  authMethod: string;
  hasPasswordAuth: boolean;
  lastSignInAt: string | null;
  accountCreatedAt: string | null;
  profile: ProfileRow | null;
}

function resolveAuthProviderInfo(user: {
  app_metadata?: Record<string, unknown>;
  identities?: Array<{ provider?: string }>;
}): { authMethod: string; hasPasswordAuth: boolean } {
  const providerSet = new Set<string>();
  const primaryProvider = user.app_metadata?.provider;
  if (typeof primaryProvider === "string" && primaryProvider) {
    providerSet.add(primaryProvider.toLowerCase());
  }
  const providersList = user.app_metadata?.providers;
  if (Array.isArray(providersList)) {
    for (const item of providersList) {
      if (typeof item === "string" && item) {
        providerSet.add(item.toLowerCase());
      }
    }
  }
  if (Array.isArray(user.identities)) {
    for (const identity of user.identities) {
      if (typeof identity.provider === "string" && identity.provider) {
        providerSet.add(identity.provider.toLowerCase());
      }
    }
  }

  const hasPasswordAuth = providerSet.has("email");
  const hasGoogle = providerSet.has("google");

  if (hasGoogle && hasPasswordAuth) {
    return { authMethod: "Google & Email Password", hasPasswordAuth: true };
  }
  if (hasGoogle) {
    return { authMethod: "Google OAuth", hasPasswordAuth: false };
  }
  if (hasPasswordAuth) {
    return { authMethod: "Email & Password", hasPasswordAuth: true };
  }

  const first = Array.from(providerSet)[0];
  if (first) {
    const label = first.charAt(0).toUpperCase() + first.slice(1);
    return { authMethod: label, hasPasswordAuth: false };
  }
  return { authMethod: "Email & Password", hasPasswordAuth: true };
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

  const { authMethod, hasPasswordAuth } = resolveAuthProviderInfo(user);

  return {
    userId: user.id,
    email: user.email ?? "",
    emailConfirmed: Boolean(user.email_confirmed_at),
    authMethod,
    hasPasswordAuth,
    lastSignInAt: user.last_sign_in_at ?? null,
    accountCreatedAt: user.created_at ?? null,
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
