import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/components/AuthForms";
import { AuthShell } from "@/components/AuthShell";
import { getCurrentUserWithProfile } from "@/features/auth/service";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your OxyGenX account to manage orders, addresses, and cart.",
  robots: { index: false, follow: false },
};

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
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
    <>
      {!isSupabaseConfigured() ? (
        <p className="auth-notice">
          Supabase authentication credentials are not configured in this environment yet. Forms
          stay live and ready once keys are added.
        </p>
      ) : null}
      <LoginForm redirectTo={nextPath} callbackError={params.error} />
    </>
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  return (
    <AuthShell
      kicker="OxyGenX Account"
      title="Welcome back"
      subtitle="Sign in to your account to continue your clean-air journey."
    >
      <Suspense fallback={<p className="auth-loading">Loading sign-in form…</p>}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
