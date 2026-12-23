export function isValidHttpUrl(value: string | undefined): value is string {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return (
    isValidHttpUrl(url) &&
    !url.includes("your-project-ref") &&
    Boolean(anonKey) &&
    anonKey !== "your-supabase-anon-key"
  );
}

export function isSupabaseAdminConfigured(): boolean {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return (
    isSupabaseConfigured() &&
    Boolean(serviceRoleKey) &&
    serviceRoleKey !== "your-supabase-service-role-key"
  );
}

export function getSupabasePublicEnv(): { url: string; anonKey: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!isValidHttpUrl(url) || !anonKey) {
    throw new Error("Supabase public environment variables are not configured.");
  }
  return { url, anonKey };
}

export function getSupabaseAdminEnv(): { url: string; serviceRoleKey: string } {
  if (typeof window !== "undefined") {
    throw new Error("Service role credentials must never be accessed in browser code.");
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!isValidHttpUrl(url) || !serviceRoleKey) {
    throw new Error("Supabase service role environment variables are not configured.");
  }
  return { url, serviceRoleKey };
}
