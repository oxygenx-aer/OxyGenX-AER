"use client";

import { useState } from "react";
import { ForgotPasswordForm, LoginForm, RegisterForm } from "@/components/AuthForms";
import { AuthShell } from "@/components/AuthShell";

export type AuthMode = "login" | "register" | "forgot";

const MODE_COPY: Record<
  AuthMode,
  { kicker: string; title: string; subtitle: string }
> = {
  login: {
    kicker: "OxyGenX Account",
    title: "Welcome back",
    subtitle: "Sign in to your account to continue your clean-air journey.",
  },
  register: {
    kicker: "Join OxyGenX",
    title: "Create your account",
    subtitle: "Enter your details to sync your cart and manage OxyGenX AER orders.",
  },
  forgot: {
    kicker: "Account Recovery",
    title: "Reset your password",
    subtitle: "Enter your registered email address and we will send a verification link.",
  },
};

export function AuthPortal({
  initialMode = "login",
  redirectTo = "/account",
  callbackError,
  supabaseConfigured,
}: {
  initialMode?: AuthMode;
  redirectTo?: string;
  callbackError?: string;
  supabaseConfigured: boolean;
}) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const copy = MODE_COPY[mode];

  return (
    <AuthShell kicker={copy.kicker} title={copy.title} subtitle={copy.subtitle} stageKey={mode}>
      {!supabaseConfigured ? (
        <p className="auth-notice">
          Supabase authentication credentials are not configured in this environment yet. Forms
          stay live and ready once keys are added.
        </p>
      ) : null}

      {mode === "login" ? (
        <LoginForm
          redirectTo={redirectTo}
          callbackError={callbackError}
          onSwitchToRegister={() => setMode("register")}
          onSwitchToForgot={() => setMode("forgot")}
        />
      ) : mode === "register" ? (
        <RegisterForm onSwitchToLogin={() => setMode("login")} />
      ) : (
        <ForgotPasswordForm onSwitchToLogin={() => setMode("login")} />
      )}
    </AuthShell>
  );
}
