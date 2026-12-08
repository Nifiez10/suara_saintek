import crypto from "node:crypto";

// Alfabet 32-karakter tanpa huruf/angka yang mudah tertukar (0/O, 1/I/L)
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 8;

export const ASPIRATION_CODE_REGEX = /^SS-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/;

/**
 * Menghasilkan kode aspirasi acak yang aman secara kriptografis (40-bit entropy).
 * Contoh: SS-8KX29M7Q
 */
export function generateAspirationCode(): string {
  const bytes = crypto.randomBytes(CODE_LENGTH);
  let suffix = "";
  for (let i = 0; i < CODE_LENGTH; i++) {
    suffix += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `SS-${suffix}`;
}

export function normalizeAspirationCode(raw: string): string {
  return raw.trim().toUpperCase();
}

export function isValidAspirationCode(code: string): boolean {
  return ASPIRATION_CODE_REGEX.test(normalizeAspirationCode(code));
}
