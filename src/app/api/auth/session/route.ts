import { NextResponse } from "next/server";
import { getCurrentUserWithProfile } from "@/features/auth/service";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export async function GET() {
  const configured = isSupabaseConfigured();
  if (!configured) {
    return NextResponse.json({
      configured: false,
      authenticated: false,
      user: null,
    });
  }

  try {
    const auth = await getCurrentUserWithProfile();
    if (!auth) {
      return NextResponse.json({
        configured: true,
        authenticated: false,
        user: null,
      });
    }

    return NextResponse.json({
      configured: true,
      authenticated: true,
      user: {
        id: auth.userId,
        email: auth.email,
        fullName: auth.profile?.full_name ?? "",
        phone: auth.profile?.phone ?? "",
        role: auth.profile?.role ?? "customer",
      },
    });
  } catch {
    return NextResponse.json({
      configured: true,
      authenticated: false,
      user: null,
    });
  }
}
