import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseConfig } from "./config";

/**
 * Klien Supabase berbasis Service Role Key (KHUSUS SERVER).
 * Tidak boleh pernah diimpor di komponen klien ("use client").
 */
export function createSupabaseAdminClient() {
  const { url, serviceRoleKey } = getSupabaseConfig();
  if (!url || !serviceRoleKey) {
    throw new Error("Kredensial Supabase server belum dikonfigurasi.");
  }
  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

/**
 * Klien Supabase Auth untuk memverifikasi sesi login admin via cookie SSR.
 */
export async function createSupabaseServerAuthClient() {
  const { url, anonKey } = getSupabaseConfig();
  if (!url || !anonKey) {
    throw new Error("Kredensial Supabase Auth belum dikonfigurasi.");
  }

  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Diabaikan bila dipanggil dari Server Component read-only
        }
      },
    },
  });
}
