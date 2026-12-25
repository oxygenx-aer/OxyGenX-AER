import { NextResponse } from "next/server";
import { mergeGuestCartIntoUserCart } from "@/features/cart/service";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { sanitizeRelativeRedirect } from "@/lib/utils/security";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const oauthError = searchParams.get("error");
  const safeNext = sanitizeRelativeRedirect(searchParams.get("next"), "/account");

  if (oauthError) {
    return NextResponse.redirect(`${origin}/auth/login?error=oauth_denied`);
  }

  if (code) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error && data.user) {
        const meta = data.user.user_metadata ?? {};
        const fullName =
          typeof meta.full_name === "string"
            ? meta.full_name.trim()
            : typeof meta.name === "string"
              ? meta.name.trim()
              : "";
        const avatarUrl =
          typeof meta.avatar_url === "string"
            ? meta.avatar_url.trim()
            : typeof meta.picture === "string"
              ? meta.picture.trim()
              : "";

        if (fullName || avatarUrl) {
          const { data: existingProfile } = await supabase
            .from("profiles")
            .select("full_name, avatar_url")
            .eq("id", data.user.id)
            .maybeSingle();

          const patch: { full_name?: string; avatar_url?: string } = {};
          if (fullName && !existingProfile?.full_name) {
            patch.full_name = fullName;
          }
          if (avatarUrl && !existingProfile?.avatar_url) {
            patch.avatar_url = avatarUrl;
          }

          if (Object.keys(patch).length > 0) {
            await supabase.from("profiles").update(patch).eq("id", data.user.id);
          }
        }

        await mergeGuestCartIntoUserCart(data.user.id);
        return NextResponse.redirect(`${origin}${safeNext}`);
      }
    }
  }

  return NextResponse.redirect(`${origin}/auth/login?error=callback_failed`);
}
