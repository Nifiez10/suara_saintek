import crypto from "node:crypto";
import { cookies } from "next/headers";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  createSupabaseAdminClient,
  createSupabaseServerAuthClient,
} from "@/lib/supabase/server";

const LOCAL_COOKIE_NAME = "ss_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 jam

export interface AdminIdentity {
  id: string;
  email: string;
  fullName: string;
  role: "admin" | "super_admin";
  mode: "supabase" | "local";
}

const IS_PRODUCTION = process.env.NODE_ENV === "production";
const DEV_ONLY_SECRET = "dev-only-secret-tidak-untuk-produksi-0123456789";
const DEV_ONLY_PASSWORD = "AdminSaintek#2026!";

function isPlaceholder(value: string): boolean {
  return /^(ganti|change|isi|your|contoh)/i.test(value);
}

/**
 * Secret penanda tangan cookie sesi admin (mode lokal).
 * Di produksi WAJIB diisi (min. 32 karakter, bukan placeholder); bila tidak,
 * sesi admin ditolak alih-alih memakai nilai bawaan yang bisa ditebak.
 */
function getLocalSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET?.trim() || "";
  if (secret.length >= 32 && !isPlaceholder(secret)) return secret;
  if (IS_PRODUCTION) {
    throw new Error(
      "ADMIN_SESSION_SECRET belum diatur dengan benar (min. 32 karakter acak)."
    );
  }
  return DEV_ONLY_SECRET;
}

/**
 * Kredensial admin mode lokal. Di produksi, password bawaan tidak berlaku:
 * email dan password harus diisi lewat environment variable (min. 12 karakter).
 */
export function getLocalAdminCredentials() {
  const email = process.env.ADMIN_LOCAL_EMAIL?.trim() || "";
  const password = process.env.ADMIN_LOCAL_PASSWORD?.trim() || "";

  if (IS_PRODUCTION) {
    const valid =
      email.length > 0 && password.length >= 12 && password !== DEV_ONLY_PASSWORD;
    return valid ? { email, password } : { email: "", password: "" };
  }

  return {
    email: email || "admin@saintek.uinsaizu.ac.id",
    password: password || DEV_ONLY_PASSWORD,
  };
}

function signToken(payloadBase64: string): string {
  return crypto
    .createHmac("sha256", getLocalSecret())
    .update(payloadBase64)
    .digest("base64url");
}

export function createLocalSessionCookieValue(email: string): string {
  const payload = {
    sub: "local-admin",
    email,
    role: "admin",
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = signToken(encoded);
  return `${encoded}.${sig}`;
}

function verifyLocalSessionCookieValue(token: string | undefined): AdminIdentity | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  let expected: string;
  try {
    expected = signToken(encoded);
  } catch {
    return null;
  }

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return {
      id: "local-admin",
      email: String(parsed.email || "admin@saintek.uinsaizu.ac.id"),
      fullName: "Admin SUARA SAINTEK",
      role: "admin",
      mode: "local",
    };
  } catch {
    return null;
  }
}

export async function getAuthenticatedAdmin(): Promise<AdminIdentity | null> {
  if (isSupabaseConfigured()) {
    try {
      const authClient = await createSupabaseServerAuthClient();
      const {
        data: { user },
        error,
      } = await authClient.auth.getUser();

      if (error || !user) {
        return null;
      }

      const adminClient = createSupabaseAdminClient();
      const { data: profile } = await adminClient
        .from("admin_profiles")
        .select("id, full_name, role, is_active")
        .eq("id", user.id)
        .single();

      if (!profile || !profile.is_active) {
        return null;
      }

      return {
        id: user.id,
        email: user.email || "admin",
        fullName: profile.full_name,
        role: profile.role === "super_admin" ? "super_admin" : "admin",
        mode: "supabase",
      };
    } catch {
      return null;
    }
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(LOCAL_COOKIE_NAME)?.value;
  return verifyLocalSessionCookieValue(token);
}

export async function setLocalAdminCookie(email: string) {
  const cookieStore = await cookies();
  const value = createLocalSessionCookieValue(email);
  cookieStore.set(LOCAL_COOKIE_NAME, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearLocalAdminCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(LOCAL_COOKIE_NAME);
}
