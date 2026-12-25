"use client";

import Link from "next/link";
import { ArrowRight, Eye, EyeOff, Lock, Mail, Phone, User } from "lucide-react";
import { useActionState, useId, useState, type ReactNode } from "react";
import {
  forgotPasswordAction,
  loginAction,
  registerAction,
  resetPasswordAction,
  signInWithGoogleAction,
  type AuthActionResult,
} from "@/features/auth/actions";
import {
  saveAddressAction,
  updateProfileAction,
  type SimpleActionResult,
} from "@/features/auth/profile-actions";

const initialAuthState: AuthActionResult = { ok: false, message: "" };
const initialSimpleState: SimpleActionResult = { ok: false, message: "" };

function AuthInputField({
  label,
  name,
  type = "text",
  autoComplete,
  placeholder,
  required = false,
  icon,
  error,
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
  placeholder?: string;
  required?: boolean;
  icon: ReactNode;
  error?: string;
}) {
  const id = useId();

  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <span className="field-wrap field-wrap--text field-wrap--icon">
        <span className="auth-input-icon" aria-hidden="true">
          {icon}
        </span>
        <input
          id={id}
          name={name}
          type={type}
          autoComplete={autoComplete}
          placeholder={placeholder}
          required={required}
        />
      </span>
      {error ? <span className="auth-field-error">{error}</span> : null}
    </div>
  );
}

function PasswordField({
  label,
  name,
  autoComplete,
  placeholder = "Enter your password",
  minLength,
  error,
  labelAction,
}: {
  label: string;
  name: string;
  autoComplete: string;
  placeholder?: string;
  minLength?: number;
  error?: string;
  labelAction?: ReactNode;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);

  return (
    <div className="auth-field">
      <div className="auth-label-row">
        <label htmlFor={id}>{label}</label>
        {labelAction}
      </div>
      <span className="field-wrap field-wrap--text field-wrap--icon field-wrap--password">
        <span className="auth-input-icon" aria-hidden="true">
          <Lock size={16} strokeWidth={1.85} />
        </span>
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          minLength={minLength}
          placeholder={placeholder}
          required
        />
        <button
          type="button"
          className="auth-eye-btn"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
        >
          <span key={visible ? "open" : "closed"} className="auth-eye-icon">
            {visible ? <EyeOff size={16} strokeWidth={1.85} /> : <Eye size={16} strokeWidth={1.85} />}
          </span>
        </button>
      </span>
      {error ? <span className="auth-field-error">{error}</span> : null}
    </div>
  );
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function GoogleOAuthForm({
  redirectTo = "/account",
  label = "Continue with Google",
}: {
  redirectTo?: string;
  label?: string;
}) {
  const [state, action, pending] = useActionState(signInWithGoogleAction, initialAuthState);

  return (
    <form action={action} className="auth-oauth-form">
      <input type="hidden" name="redirectTo" value={redirectTo} />
      <button className="btn auth-btn-google" type="submit" disabled={pending}>
        {pending ? <span className="ox-auth-spinner" aria-hidden="true" /> : <GoogleMark />}
        <span>{pending ? "Connecting to Google…" : label}</span>
      </button>
      {state.message ? (
        <p
          className={`auth-feedback ${state.ok ? "auth-feedback--ok" : "auth-feedback--error"}`}
          role="status"
        >
          {state.message}
        </p>
      ) : null}
    </form>
  );
}

function QuickExploreLinks() {
  return (
    <>
      <div className="auth-divider" aria-hidden="true">
        <span>or explore</span>
      </div>
      <div className="auth-secondary-grid">
        <Link className="btn auth-btn-secondary" href="/#product">
          Explore AER
        </Link>
        <Link className="btn auth-btn-secondary" href="/#contact">
          Contact team
        </Link>
      </div>
    </>
  );
}

export function LoginForm({
  redirectTo = "/account",
  callbackError,
  onSwitchToRegister,
  onSwitchToForgot,
}: {
  redirectTo?: string;
  callbackError?: string;
  onSwitchToRegister?: () => void;
  onSwitchToForgot?: () => void;
}) {
  const [state, action, pending] = useActionState(loginAction, initialAuthState);

  return (
    <div className="auth-stack">
      <form action={action} className="auth-form">
        <input type="hidden" name="redirectTo" value={redirectTo} />
        {callbackError ? (
          <p className="auth-feedback auth-feedback--error" role="alert">
            {callbackError === "oauth_denied"
              ? "Google sign-in was cancelled or denied. Please try again."
              : "Authentication link could not be verified. Please sign in again."}
          </p>
        ) : null}

        <AuthInputField
          label="Email address"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="name@example.com"
          required
          icon={<Mail size={16} strokeWidth={1.85} />}
          error={state.fieldErrors?.email?.[0]}
        />

        <PasswordField
          label="Password"
          name="password"
          autoComplete="current-password"
          error={state.fieldErrors?.password?.[0]}
          labelAction={
            onSwitchToForgot ? (
              <button type="button" className="auth-inline-action" onClick={onSwitchToForgot}>
                Forgot password?
              </button>
            ) : (
              <Link className="auth-inline-action" href="/auth/forgot-password">
                Forgot password?
              </Link>
            )
          }
        />

        {state.message ? (
          <p
            className={`auth-feedback ${state.ok ? "auth-feedback--ok" : "auth-feedback--error"}`}
            role="status"
          >
            {state.message}
          </p>
        ) : null}

        <button className="btn auth-btn-primary" type="submit" disabled={pending}>
          {pending ? <span className="ox-auth-spinner" aria-hidden="true" /> : null}
          <span>{pending ? "Signing in…" : "Sign in"}</span>
          {pending ? null : <ArrowRight className="auth-btn-arrow" size={16} strokeWidth={2} />}
        </button>
      </form>

      <div className="auth-divider" aria-hidden="true">
        <span>or continue with</span>
      </div>

      <GoogleOAuthForm redirectTo={redirectTo} label="Continue with Google" />

      <QuickExploreLinks />

      <p className="auth-switch">
        Don&apos;t have an account?{" "}
        {onSwitchToRegister ? (
          <button type="button" className="auth-switch-btn" onClick={onSwitchToRegister}>
            Create an account
          </button>
        ) : (
          <Link href="/auth/register">Create an account</Link>
        )}
      </p>
    </div>
  );
}

export function RegisterForm({ onSwitchToLogin }: { onSwitchToLogin?: () => void }) {
  const [state, action, pending] = useActionState(registerAction, initialAuthState);

  return (
    <div className="auth-stack">
      <GoogleOAuthForm redirectTo="/account" label="Create account with Google" />

      <div className="auth-divider" aria-hidden="true">
        <span>or register with email</span>
      </div>

      <form action={action} className="auth-form">
      <AuthInputField
        label="Full name"
        name="fullName"
        type="text"
        autoComplete="name"
        placeholder="Your full name"
        required
        icon={<User size={16} strokeWidth={1.85} />}
        error={state.fieldErrors?.fullName?.[0]}
      />

      <AuthInputField
        label="Email address"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="name@example.com"
        required
        icon={<Mail size={16} strokeWidth={1.85} />}
        error={state.fieldErrors?.email?.[0]}
      />

      <AuthInputField
        label="Phone number (optional)"
        name="phone"
        type="tel"
        autoComplete="tel"
        placeholder="+91 98765 43210"
        icon={<Phone size={16} strokeWidth={1.85} />}
        error={state.fieldErrors?.phone?.[0]}
      />

      <PasswordField
        label="Password"
        name="password"
        autoComplete="new-password"
        placeholder="At least 8 characters"
        minLength={8}
        error={state.fieldErrors?.password?.[0]}
      />

      {state.message ? (
        <p
          className={`auth-feedback ${state.ok ? "auth-feedback--ok" : "auth-feedback--error"}`}
          role="status"
        >
          {state.message}
        </p>
      ) : null}

      <button className="btn auth-btn-primary" type="submit" disabled={pending}>
        {pending ? <span className="ox-auth-spinner" aria-hidden="true" /> : null}
        <span>{pending ? "Creating account…" : "Create account"}</span>
        {pending ? null : <ArrowRight className="auth-btn-arrow" size={16} strokeWidth={2} />}
      </button>

      <QuickExploreLinks />

      <p className="auth-switch">
        Already have an account?{" "}
        {onSwitchToLogin ? (
          <button type="button" className="auth-switch-btn" onClick={onSwitchToLogin}>
            Sign in
          </button>
        ) : (
          <Link href="/auth/login">Sign in</Link>
        )}
      </p>
      </form>
    </div>
  );
}

export function ForgotPasswordForm({ onSwitchToLogin }: { onSwitchToLogin?: () => void }) {
  const [state, action, pending] = useActionState(forgotPasswordAction, initialAuthState);

  return (
    <form action={action} className="auth-form">
      <AuthInputField
        label="Email address"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="name@example.com"
        required
        icon={<Mail size={16} strokeWidth={1.85} />}
        error={state.fieldErrors?.email?.[0]}
      />

      {state.message ? (
        <p
          className={`auth-feedback ${state.ok ? "auth-feedback--ok" : "auth-feedback--error"}`}
          role="status"
        >
          {state.message}
        </p>
      ) : null}

      <button className="btn auth-btn-primary" type="submit" disabled={pending}>
        {pending ? <span className="ox-auth-spinner" aria-hidden="true" /> : null}
        <span>{pending ? "Sending reset link…" : "Send reset link"}</span>
        {pending ? null : <ArrowRight className="auth-btn-arrow" size={16} strokeWidth={2} />}
      </button>

      <QuickExploreLinks />

      <p className="auth-switch">
        Remembered your password?{" "}
        {onSwitchToLogin ? (
          <button type="button" className="auth-switch-btn" onClick={onSwitchToLogin}>
            Back to sign in
          </button>
        ) : (
          <Link href="/auth/login">Back to sign in</Link>
        )}
      </p>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(resetPasswordAction, initialAuthState);

  return (
    <form action={action} className="auth-form">
      <PasswordField
        label="New password"
        name="password"
        autoComplete="new-password"
        placeholder="At least 8 characters"
        minLength={8}
        error={state.fieldErrors?.password?.[0]}
      />

      <PasswordField
        label="Confirm new password"
        name="confirmPassword"
        autoComplete="new-password"
        placeholder="Re-enter your password"
        minLength={8}
        error={state.fieldErrors?.confirmPassword?.[0]}
      />

      {state.message ? (
        <p
          className={`auth-feedback ${state.ok ? "auth-feedback--ok" : "auth-feedback--error"}`}
          role="status"
        >
          {state.message}
        </p>
      ) : null}

      <button className="btn auth-btn-primary" type="submit" disabled={pending}>
        {pending ? <span className="ox-auth-spinner" aria-hidden="true" /> : null}
        <span>{pending ? "Updating…" : "Update password"}</span>
        {pending ? null : <ArrowRight className="auth-btn-arrow" size={16} strokeWidth={2} />}
      </button>

      <QuickExploreLinks />

      <p className="auth-switch">
        Ready to sign in? <Link href="/auth/login">Back to sign in</Link>
      </p>
    </form>
  );
}

export function ProfileUpdateForm({
  defaultName,
  defaultPhone,
}: {
  defaultName: string;
  defaultPhone: string;
}) {
  const [state, action, pending] = useActionState(updateProfileAction, initialSimpleState);

  return (
    <form action={action} className="auth-form">
      <label>
        Full name
        <span className="field-wrap field-wrap--text">
          <input name="fullName" defaultValue={defaultName} placeholder=" " required />
          <span className="field-caret" aria-hidden="true" />
        </span>
      </label>
      <label>
        Phone
        <span className="field-wrap field-wrap--text">
          <input name="phone" type="tel" defaultValue={defaultPhone} placeholder=" " />
          <span className="field-caret" aria-hidden="true" />
        </span>
      </label>
      {state.message ? (
        <p
          className={`auth-feedback ${state.ok ? "auth-feedback--ok" : "auth-feedback--error"}`}
          role="status"
        >
          {state.message}
        </p>
      ) : null}
      <div>
        <button className="btn" type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save profile"}
        </button>
      </div>
    </form>
  );
}

export function AddressAddForm() {
  const [state, action, pending] = useActionState(saveAddressAction, initialSimpleState);

  return (
    <form action={action} className="auth-form">
      <label>
        Recipient name
        <span className="field-wrap field-wrap--text">
          <input name="full_name" placeholder=" " required />
          <span className="field-caret" aria-hidden="true" />
        </span>
      </label>
      <label>
        Phone
        <span className="field-wrap field-wrap--text">
          <input name="phone" type="tel" placeholder=" " required />
          <span className="field-caret" aria-hidden="true" />
        </span>
      </label>
      <label>
        Address line 1
        <span className="field-wrap field-wrap--text">
          <input name="address_line_1" placeholder=" " required />
          <span className="field-caret" aria-hidden="true" />
        </span>
      </label>
      <label>
        Address line 2 (optional)
        <span className="field-wrap field-wrap--text">
          <input name="address_line_2" placeholder=" " />
          <span className="field-caret" aria-hidden="true" />
        </span>
      </label>
      <div className="auth-two-col">
        <label>
          City
          <span className="field-wrap field-wrap--text">
            <input name="city" placeholder=" " required />
            <span className="field-caret" aria-hidden="true" />
          </span>
        </label>
        <label>
          State
          <span className="field-wrap field-wrap--text">
            <input name="state" placeholder=" " required />
            <span className="field-caret" aria-hidden="true" />
          </span>
        </label>
      </div>
      <div className="auth-two-col">
        <label>
          PIN code
          <span className="field-wrap field-wrap--text">
            <input name="postal_code" placeholder=" " required />
            <span className="field-caret" aria-hidden="true" />
          </span>
        </label>
        <label>
          Country
          <span className="field-wrap field-wrap--text">
            <input name="country" defaultValue="India" placeholder=" " required />
            <span className="field-caret" aria-hidden="true" />
          </span>
        </label>
      </div>
      {state.message ? (
        <p
          className={`auth-feedback ${state.ok ? "auth-feedback--ok" : "auth-feedback--error"}`}
          role="status"
        >
          {state.message}
        </p>
      ) : null}
      <div>
        <button className="btn" type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save address"}
        </button>
      </div>
    </form>
  );
}
