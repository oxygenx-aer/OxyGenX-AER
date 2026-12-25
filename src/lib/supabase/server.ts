import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { io } from "next/cache";
import { cookies } from "next/headers";
import {
  getSupabaseAdminEnv,
  getSupabasePublicEnv,
  isSupabaseAdminConfigured,
  isSupabaseConfigured,
} from "./env";

/**
 * Stateless public client (no cookie access) safe for `'use cache'` public catalog queries.
 */
export function createPublicSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  const { url, anonKey } = getSupabasePublicEnv();
  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

/**
 * Request-scoped SSR Supabase client wired to Next.js async cookies().
 * Awaits `io()` first so Next.js 16 Cache Components / Partial Prefetching
 * excludes Supabase's internal `Date.now()` reads from static/runtime prerendering.
 */
export async function createServerSupabaseClient(): Promise<SupabaseClient | null> {
  if (!isSupabaseConfigured()) return null;
  await io();
  const { url, anonKey } = getSupabasePublicEnv();
  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component where setting cookies is not permitted; proxy.ts refreshes sessions.
        }
      },
    },
  });
}

/**
 * Privileged server-only client bypassing RLS for verified payment/webhook/order RPCs.
 */
export function createServiceRoleClient(): SupabaseClient | null {
  if (!isSupabaseAdminConfigured()) return null;
  const { url, serviceRoleKey } = getSupabaseAdminEnv();
  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
