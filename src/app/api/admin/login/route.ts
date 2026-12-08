import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getLocalAdminCredentials,
  setLocalAdminCookie,
} from "@/lib/auth/admin-session";
import { checkRateLimit, deriveEphemeralClientKey } from "@/lib/security/rate-limit";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  createSupabaseAdminClient,
  createSupabaseServerAuthClient,
} from "@/lib/supabase/server";

const loginSchema = z.object({
  email: z.string().email("Format email tidak valid."),
  password: z.string().min(6, "Kata sandi wajib diisi."),
});

function timingSafeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(request: NextRequest) {
  const rateKey = deriveEphemeralClientKey(request.headers, "admin-login");
  const rate = await checkRateLimit(rateKey, 10, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Terlalu banyak percobaan login. Coba lagi dalam ${rate.retryAfterSeconds} detik.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Kredensial tidak valid." },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;

    if (isSupabaseConfigured()) {
      const authClient = await createSupabaseServerAuthClient();
      const { data, error } = await authClient.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data.user) {
        return NextResponse.json(
          { error: "Email atau kata sandi admin salah." },
          { status: 401 }
        );
      }

      const adminClient = createSupabaseAdminClient();
      const { data: profile } = await adminClient
        .from("admin_profiles")
        .select("id, full_name, role, is_active")
        .eq("id", data.user.id)
        .single();

      if (!profile || !profile.is_active) {
        await authClient.auth.signOut();
        return NextResponse.json(
          { error: "Akun Anda tidak memiliki hak akses admin aktif." },
          { status: 403 }
        );
      }

      return NextResponse.json({
        admin: {
          id: data.user.id,
          email: data.user.email,
          fullName: profile.full_name,
          role: profile.role,
          mode: "supabase",
        },
      });
    }

    const expected = getLocalAdminCredentials();
    if (!expected.email || !expected.password) {
      return NextResponse.json(
        {
          error:
            "Login admin belum dikonfigurasi. Atur ADMIN_LOCAL_EMAIL dan ADMIN_LOCAL_PASSWORD (min. 12 karakter) atau hubungkan Supabase.",
        },
        { status: 503 }
      );
    }
    const emailMatch = timingSafeEqualString(
      email.toLowerCase(),
      expected.email.toLowerCase()
    );
    const passMatch = timingSafeEqualString(password, expected.password);

    if (!emailMatch || !passMatch) {
      return NextResponse.json(
        { error: "Email atau kata sandi admin salah." },
        { status: 401 }
      );
    }

    await setLocalAdminCookie(expected.email);

    return NextResponse.json({
      admin: {
        id: "local-admin",
        email: expected.email,
        fullName: "Admin SUARA SAINTEK",
        role: "admin",
        mode: "local",
      },
    });
  } catch (error) {
    console.error("Admin login error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memproses login admin." },
      { status: 500 }
    );
  }
}
