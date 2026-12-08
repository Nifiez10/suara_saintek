import crypto from "node:crypto";
import { sqliteStore } from "@/lib/db/sqlite-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

/**
 * Cadangan berbasis memori. Dipakai hanya bila penyimpanan di database gagal,
 * supaya pengiriman aspirasi tidak ikut berhenti saat database bermasalah.
 */
const globalForRateLimit = globalThis as unknown as {
  __suaraSaintekRateStore?: Map<string, RateLimitEntry>;
  __suaraSaintekRateSalt?: { value: string; rotatedAt: number };
};

const memoryStore =
  globalForRateLimit.__suaraSaintekRateStore ?? new Map<string, RateLimitEntry>();
globalForRateLimit.__suaraSaintekRateStore = memoryStore;

/**
 * Garam untuk hash kunci. Bila ADMIN_SESSION_SECRET valid, garam diturunkan dari
 * secret itu dan diganti tiap jam, sehingga konsisten di semua instance server.
 * Bila tidak, dipakai garam acak per proses (hanya berlaku di satu instance).
 */
function getSalt(): string {
  const now = Date.now();
  const secret = process.env.ADMIN_SESSION_SECRET?.trim() || "";
  if (secret.length >= 32) {
    const hourBucket = Math.floor(now / (60 * 60 * 1000));
    return crypto
      .createHmac("sha256", secret)
      .update(`rate-limit:${hourBucket}`)
      .digest("hex");
  }

  const current = globalForRateLimit.__suaraSaintekRateSalt;
  if (!current || now - current.rotatedAt > 60 * 60 * 1000) {
    const next = { value: crypto.randomBytes(16).toString("hex"), rotatedAt: now };
    globalForRateLimit.__suaraSaintekRateSalt = next;
    memoryStore.clear();
    return next.value;
  }
  return current.value;
}

/** Hash satu arah dari IP + cakupan. Alamat IP asli tidak pernah disimpan. */
export function deriveEphemeralClientKey(headers: Headers, scope: string): string {
  const rawForward =
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip")?.trim() ||
    "local-client";
  return crypto
    .createHmac("sha256", getSalt())
    .update(`${scope}:${rawForward}`)
    .digest("hex");
}

function checkMemoryRateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  const existing = memoryStore.get(key);

  if (!existing || existing.resetAt <= now) {
    memoryStore.set(key, { count: 1, resetAt: now + windowMs });
    return {
      allowed: true,
      remaining: limit - 1,
      retryAfterSeconds: Math.ceil(windowMs / 1000),
    };
  }

  if (existing.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}

/**
 * Batas percobaan yang tersimpan di database (SQLite lokal atau Supabase),
 * jadi tetap berlaku setelah restart dan di deployment serverless.
 */
export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  try {
    if (!isSupabaseConfigured()) {
      return sqliteStore.hitRateLimit(key, limit, windowMs);
    }

    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase.rpc("hit_rate_limit", {
      p_key: key,
      p_limit: limit,
      p_window_seconds: Math.ceil(windowMs / 1000),
    });
    if (error) throw new Error(error.message);

    const row = Array.isArray(data) ? data[0] : data;
    if (!row) throw new Error("Respons rate limit kosong.");

    return {
      allowed: Boolean(row.allowed),
      remaining: Number(row.remaining),
      retryAfterSeconds: Number(row.retry_after),
    };
  } catch (error) {
    console.error(
      "Rate limit database gagal, memakai cadangan memori. Pastikan supabase/schema.sql bagian 9 sudah dijalankan:",
      error
    );
    return checkMemoryRateLimit(key, limit, windowMs);
  }
}
