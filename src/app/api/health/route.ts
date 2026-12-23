import { NextResponse } from "next/server";
import { isRazorpayConfigured } from "@/lib/razorpay/server";
import { isSupabaseAdminConfigured, isSupabaseConfigured } from "@/lib/supabase/env";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "oxygenx-aer-backend",
    integrations: {
      supabasePublic: isSupabaseConfigured(),
      supabaseAdmin: isSupabaseAdminConfigured(),
      razorpay: isRazorpayConfigured(),
    },
  });
}
