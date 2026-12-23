"use server";

import { createServerSupabaseClient } from "@/lib/supabase/server";
import { supportMessageSchema } from "@/lib/validations/reviews";

export interface SupportActionResult {
  ok: boolean;
  message: string;
}

export async function submitSupportMessageAction(
  _prev: SupportActionResult,
  formData: FormData
): Promise<SupportActionResult> {
  const parsed = supportMessageSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    subject: formData.get("subject"),
    message: formData.get("message"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Please review your message fields.",
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      message: "Support database is not configured in this environment.",
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase.from("support_messages").insert({
    user_id: user?.id ?? null,
    name: parsed.data.name,
    email: parsed.data.email,
    subject: parsed.data.subject,
    message: parsed.data.message,
  });

  if (error) {
    return { ok: false, message: "Unable to send your message right now. Please try again." };
  }

  return {
    ok: true,
    message: "Your inquiry has been logged. Our support team will respond via email.",
  };
}
