import type { Metadata } from "next";
import { Inter, Newsreader } from "next/font/google";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AccountDashboard } from "@/components/account/AccountDashboard";
import type { AccountBundle } from "@/components/account/types";
import { AuthPageFrame } from "@/components/AuthPageFrame";
import { getCurrentUserWithProfile } from "@/features/auth/service";
import { getUserOrders } from "@/features/orders/service";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { AddressRow } from "@/types/database";
import "@/styles/account-dashboard.css";

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Account",
  description:
    "Manage your OxyGenX AER account details, order history, saved shipping addresses, and security preferences.",
  robots: { index: false, follow: false },
};

function AccountSkeletonFallback() {
  return (
    <div className="ox-acct" aria-busy="true" aria-label="Loading account dashboard">
      <header className="ox-header">
        <div className="ox-header-inner">
          <Link href="/" className="auth-brand" aria-label="OxyGenX AER Home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/oxygenx/oxygenx-aer-logo-light.png"
              alt="OxyGenX AER"
              width={1360}
              height={506}
              className="auth-brand-logo"
            />
          </Link>
          <Link href="/" className="btn auth-back-btn">
            Back to OxyGenX AER
          </Link>
        </div>
      </header>
      <main className="ox-main">
        <div style={{ display: "flex", flexDirection: "column", gap: 14, marginBottom: 32 }}>
          <div className="ox-skeleton" style={{ height: 14, width: 160 }} />
          <div className="ox-skeleton" style={{ height: 42, width: 290 }} />
          <div className="ox-skeleton" style={{ height: 18, width: 380, maxWidth: "100%" }} />
        </div>
        <div className="ox-overview-grid">
          <div className="ox-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div className="ox-skeleton" style={{ width: 56, height: 56, borderRadius: 999 }} />
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
                <div className="ox-skeleton" style={{ height: 16, width: "55%" }} />
                <div className="ox-skeleton" style={{ height: 13, width: "75%" }} />
              </div>
            </div>
            <div className="ox-skeleton" style={{ height: 42, width: "100%" }} />
            <div className="ox-skeleton" style={{ height: 42, width: "100%" }} />
          </div>
          <div className="ox-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="ox-skeleton" style={{ height: 22, width: "45%" }} />
            <div className="ox-skeleton" style={{ height: 170, width: "100%" }} />
            <div className="ox-skeleton" style={{ height: 40, width: 180 }} />
          </div>
        </div>
      </main>
    </div>
  );
}

async function AccountContent() {
  const auth = await getCurrentUserWithProfile();
  if (!auth) {
    redirect("/auth/login?next=/account");
  }

  const supabase = await createServerSupabaseClient();
  const [orders, addressesRes] = await Promise.all([
    getUserOrders(auth.userId),
    supabase
      ? supabase
          .from("addresses")
          .select("*")
          .eq("user_id", auth.userId)
          .order("is_default", { ascending: false })
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as AddressRow[] }),
  ]);

  const initialBundle: AccountBundle = {
    user: {
      id: auth.userId,
      fullName: auth.profile?.full_name ?? "",
      email: auth.email,
      phone: auth.profile?.phone ?? "",
      avatarUrl: auth.profile?.avatar_url ?? null,
      emailConfirmed: auth.emailConfirmed,
      status: auth.emailConfirmed ? "Active" : "Pending verification",
      authMethod: auth.authMethod,
      hasPasswordAuth: auth.hasPasswordAuth,
      lastSignInAt: auth.lastSignInAt,
      createdAt: auth.accountCreatedAt ?? auth.profile?.created_at ?? null,
      updatedAt: auth.profile?.updated_at ?? null,
      role: auth.profile?.role ?? "customer",
    },
    orders,
    addresses: (addressesRes.data as AddressRow[] | null) ?? [],
  };

  return <AccountDashboard initialBundle={initialBundle} />;
}

export default function AccountPage() {
  return (
    <div className={`${newsreader.variable} ${inter.variable}`}>
      <AuthPageFrame>
        <Suspense fallback={<AccountSkeletonFallback />}>
          <AccountContent />
        </Suspense>
      </AuthPageFrame>
    </div>
  );
}
