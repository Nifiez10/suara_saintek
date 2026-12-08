import { z } from "zod";
import { ASPIRATION_STATUSES, ASPIRATION_TYPES } from "@/config/campus";

/**
 * Membersihkan input teks dari potensi tag HTML/XSS dan karakter kontrol berbahaya.
 */
export function sanitizePlainText(input: string): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/<[^>]*>?/gm, "")
    .replace(/\r\n/g, "\n")
    .trim();
}

/**
 * Pemeriksaan moderasi dasar untuk mencegah spam berulang, tautan mencurigakan,
 * serta kata-kata kasar/ujaran kebencian sebelum masuk ke antrean verifikasi.
 */
const BLOCKED_TERMS = [
  "anjing",
  "bangsat",
  "bajingan",
  "kontol",
  "memek",
  "ngentot",
  "jancok",
  "tolol",
  "goblok",
  "slot gacor",
  "judi online",
];

export function checkModerationRules(text: string): { ok: boolean; reason?: string } {
  const normalized = text.toLowerCase();

  // Tolak karakter berulang ekstrem (spam)
  if (/(.)\1{14,}/.test(normalized)) {
    return {
      ok: false,
      reason: "Teks terdeteksi mengandung pengulangan karakter berlebih (spam).",
    };
  }

  // Tolak tautan eksternal dalam aspirasi untuk mencegah phishing/spam
  if (/https?:\/\/\S+|www\.\S+/i.test(normalized)) {
    return {
      ok: false,
      reason:
        "Demi keamanan, mohon tidak menyertakan tautan URL eksternal di dalam aspirasi.",
    };
  }

  for (const term of BLOCKED_TERMS) {
    const pattern = new RegExp(`\\b${term}\\b`, "i");
    if (pattern.test(normalized)) {
      return {
        ok: false,
        reason:
          "Aspirasi terdeteksi mengandung kata tidak pantas. Sampaikan kritik dan saran dengan bahasa yang santun dan konstruktif.",
      };
    }
  }

  return { ok: true };
}

export const createAspirationSchema = z.object({
  study_program: z
    .string()
    .max(80)
    .optional()
    .nullable()
    .transform((v) => (v && v.trim() ? sanitizePlainText(v) : null)),
  generation: z
    .string()
    .max(20)
    .optional()
    .nullable()
    .transform((v) => (v && v.trim() ? sanitizePlainText(v) : null)),
  category: z
    .string()
    .min(2, "Kategori fasilitas wajib dipilih.")
    .max(80)
    .transform(sanitizePlainText),
  location: z
    .string()
    .min(3, "Lokasi fasilitas minimal 3 karakter.")
    .max(120, "Lokasi fasilitas maksimal 120 karakter.")
    .transform(sanitizePlainText),
  aspiration_type: z.enum(
    ASPIRATION_TYPES as [
      "Kritik",
      "Saran",
      "Laporan Kerusakan",
      "Permintaan Perbaikan",
      "Apresiasi",
    ],
    { message: "Jenis aspirasi tidak valid." }
  ),
  title: z
    .string()
    .min(5, "Judul aspirasi minimal 5 karakter.")
    .max(140, "Judul aspirasi maksimal 140 karakter.")
    .transform(sanitizePlainText),
  description: z
    .string()
    .min(15, "Deskripsi aspirasi minimal 15 karakter agar jelas ditindaklanjuti.")
    .max(2500, "Deskripsi aspirasi maksimal 2500 karakter.")
    .transform(sanitizePlainText),
});

export const adminUpdateAspirationSchema = z.object({
  status: z.enum(
    ASPIRATION_STATUSES as [
      "Menunggu Verifikasi",
      "Terverifikasi",
      "Sedang Ditindaklanjuti",
      "Selesai",
      "Ditolak",
    ]
  ),
  admin_response: z
    .string()
    .max(1500, "Tanggapan admin maksimal 1500 karakter.")
    .optional()
    .nullable()
    .transform((v) => (v && v.trim() ? sanitizePlainText(v) : null)),
  is_published: z.boolean().optional(),
  is_image_approved: z.boolean().optional(),
  history_note: z
    .string()
    .max(500)
    .optional()
    .nullable()
    .transform((v) => (v && v.trim() ? sanitizePlainText(v) : null)),
});

export const categorySchema = z.object({
  slug: z
    .string()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/, "Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung."),
  name: z.string().min(2).max(80).transform(sanitizePlainText),
  description: z.string().min(4).max(240).transform(sanitizePlainText),
  items: z.array(z.string().min(1).max(60).transform(sanitizePlainText)).min(1).max(12),
  icon: z.string().min(2).max(40).default("layers"),
  sort_order: z.number().int().min(0).max(999).default(10),
  is_active: z.boolean().default(true),
});
