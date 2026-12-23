import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { RegisterForm } from "@/components/AuthForms";
import { AuthShell } from "@/components/AuthShell";
import { getCurrentUserWithProfile } from "@/features/auth/service";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create your OxyGenX customer account.",
  robots: { index: false, follow: false },
};

async function RegisterContent() {
  const auth = await getCurrentUserWithProfile();
  if (auth) {
    redirect("/account");
  }

  return (
    <>
      {!isSupabaseConfigured() ? (
        <p className="auth-notice">
          Supabase authentication credentials are not configured in this environment yet.
        </p>
      ) : null}
      <RegisterForm />
    </>
  );
}

export default function RegisterPage() {
  return (
    <AuthShell
      kicker="Join OxyGenX"
      title="Create your account"
      subtitle="Enter your details to sync your cart and manage OxyGenX AER orders."
    >
      <Suspense fallback={<p className="auth-loading">Loading registration…</p>}>
        <RegisterContent />
      </Suspense>
    </AuthShell>
  );
}
