import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/AuthForms";
import { AuthShell } from "@/components/AuthShell";

export const metadata: Metadata = {
  title: "Set new password",
  description: "Choose a new password for your OxyGenX account.",
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return (
    <AuthShell
      kicker="Account Recovery"
      title="Choose a new password"
      subtitle="Enter at least 8 characters to finish resetting your account password."
    >
      <ResetPasswordForm />
    </AuthShell>
  );
}
