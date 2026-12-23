import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/AuthForms";
import { AuthShell } from "@/components/AuthShell";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Request a password reset email for your OxyGenX account.",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      kicker="Account Recovery"
      title="Reset your password"
      subtitle="Enter your registered email address and we will send a verification link."
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
