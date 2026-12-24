import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AddressAddForm, ProfileUpdateForm } from "@/components/AuthForms";
import { AuthPageFrame } from "@/components/AuthPageFrame";
import { signOutAction } from "@/features/auth/actions";
import { getCurrentUserWithProfile } from "@/features/auth/service";
import { getUserOrders } from "@/features/orders/service";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { formatDate, formatINR } from "@/lib/utils/format";
import type { AddressRow } from "@/types/database";

export const metadata: Metadata = {
  title: "Account",
  description: "Manage your OxyGenX profile, saved addresses, and orders.",
  robots: { index: false, follow: false },
};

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
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as AddressRow[] }),
  ]);

  const addresses = (addressesRes.data as AddressRow[] | null) ?? [];

  return (
    <>
      <div className="account-header">
        <div>
          <div className="auth-kicker">Signed in as</div>
          <h1>{auth.profile?.full_name || auth.email}</h1>
          <p className="auth-subtitle">{auth.email}</p>
        </div>
        <form action={signOutAction}>
          <button type="submit" className="btn">
            Sign out
          </button>
        </form>
      </div>

      <div className="account-grid">
        <section className="account-panel">
          <h2>Profile</h2>
          <ProfileUpdateForm
            defaultName={auth.profile?.full_name ?? ""}
            defaultPhone={auth.profile?.phone ?? ""}
          />
        </section>

        <section className="account-panel">
          <h2>Orders</h2>
          {orders.length === 0 ? (
            <p className="account-empty">No orders placed yet.</p>
          ) : (
            <ul className="account-list">
              {orders.map((order) => (
                <li key={order.id}>
                  <div>
                    <strong>{order.order_number}</strong>
                    <span>{formatDate(order.created_at)}</span>
                  </div>
                  <div>
                    <span>{order.order_status}</span>
                    <strong>{formatINR(order.total_amount)}</strong>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="account-panel">
          <h2>Saved addresses</h2>
          {addresses.length === 0 ? (
            <p className="account-empty">No shipping addresses saved yet.</p>
          ) : (
            <ul className="account-list">
              {addresses.map((addr) => (
                <li key={addr.id}>
                  <div>
                    <strong>{addr.full_name}</strong>
                    <span>
                      {addr.address_line_1}, {addr.city}, {addr.state} {addr.postal_code}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div style={{ marginTop: 24 }}>
            <h3>Add shipping address</h3>
            <AddressAddForm />
          </div>
        </section>
      </div>
    </>
  );
}

export default function AccountPage() {
  return (
    <AuthPageFrame>
      <header className="auth-topbar">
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
      </header>
      <main className="account-main">
        <Suspense fallback={<p className="auth-loading">Loading your account…</p>}>
          <AccountContent />
        </Suspense>
      </main>
    </AuthPageFrame>
  );
}
