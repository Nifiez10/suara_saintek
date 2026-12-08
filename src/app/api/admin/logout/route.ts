import { NextResponse } from "next/server";
import { clearLocalAdminCookie } from "@/lib/auth/admin-session";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerAuthClient } from "@/lib/supabase/server";

export async function POST() {
  if (isSupabaseConfigured()) {
    try {
      const authClient = await createSupabaseServerAuthClient();
      await authClient.auth.signOut();
    } catch {
      // Ignore signout error
    }
  } else {
    await clearLocalAdminCookie();
  }

  return NextResponse.json({ ok: true });
}
