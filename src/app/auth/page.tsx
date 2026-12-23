import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthPortal, type AuthMode } from "@/components/AuthPortal";
import { AuthShell } from "@/components/AuthShell";
import { getCurrentUserWithProfile } from "@/features/auth/service";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Account access",
  description: "Sign in or create your OxyGenX AER account.",
  robots: { index: false, follow: false },
};

function resolveInitialMode(rawMode: string | undefined): AuthMode {
  if (rawMode === "register" || rawMode === "forgot") {
    return rawMode;
  }
  return "login";
}

async function AuthPageContent({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; next?: string; error?: string }>;
}) {
  const [auth, params] = await Promise.all([getCurrentUserWithProfile(), searchParams]);
  const nextPath =
    params.next && params.next.startsWith("/") && !params.next.startsWith("//")
      ? params.next
      : "/account";

  if (auth) {
    redirect(nextPath);
  }

  return (
    <AuthPortal
      initialMode={resolveInitialMode(params.mode)}
      redirectTo={nextPath}
      callbackError={params.error}
      supabaseConfigured={isSupabaseConfigured()}
    />
  );
}

export default function AuthPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; next?: string; error?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <AuthShell
          kicker="OxyGenX Account"
          title="Welcome back"
          subtitle="Sign in to your account to continue your clean-air journey."
        >
          <p className="auth-loading">Loading authentication…</p>
        </AuthShell>
      }
    >
      <AuthPageContent searchParams={searchParams} />
    </Suspense>
  );
}
