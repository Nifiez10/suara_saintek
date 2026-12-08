import crypto from "node:crypto";
import sharp from "sharp";

const MAX_MB = Number(process.env.MAX_UPLOAD_SIZE_MB || "5");
export const MAX_UPLOAD_BYTES = (Number.isFinite(MAX_MB) && MAX_MB > 0 ? MAX_MB : 5) * 1024 * 1024;

export interface SanitizedImageResult {
  buffer: Buffer;
  mimeType: "image/jpeg" | "image/png";
  extension: "jpg" | "png";
  filename: string;
}

function detectImageTypeByMagicBytes(buf: Buffer): "jpeg" | "png" | null {
  if (buf.length < 8) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "jpeg";
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return "png";
  }
  return null;
}

/**
 * Memvalidasi tipe file (hanya JPG/JPEG/PNG berbasis magic bytes),
 * membatasi ukuran, lalu melakukan re-encoding via Sharp untuk menghapus
 * seluruh metadata EXIF, GPS, kamera, dan profil warna pribadi pengunggah.
 */
export async function sanitizeEvidenceImage(file: File): Promise<SanitizedImageResult> {
  if (file.size === 0) {
    throw new Error("File foto kosong.");
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error(`Ukuran foto melebihi batas maksimal ${MAX_MB} MB.`);
  }

  const allowedClientMimes = new Set(["image/jpeg", "image/jpg", "image/png"]);
  if (file.type && !allowedClientMimes.has(file.type.toLowerCase())) {
    throw new Error("Format foto harus JPG, JPEG, atau PNG.");
  }

  const rawBuffer = Buffer.from(await file.arrayBuffer());
  const detected = detectImageTypeByMagicBytes(rawBuffer);
  if (!detected) {
    throw new Error("File tidak dikenali sebagai gambar JPG atau PNG yang valid.");
  }

  // Re-encode tanpa .withMetadata() agar seluruh EXIF/GPS terhapus total.
  const pipeline = sharp(rawBuffer, { failOn: "error" })
    .rotate() // terapkan orientasi dari EXIF sebelum EXIF dibuang
    .resize({
      width: 1600,
      height: 1600,
      fit: "inside",
      withoutEnlargement: true,
    });

  if (detected === "png") {
    const cleanBuffer = await pipeline.png({ compressionLevel: 9 }).toBuffer();
    return {
      buffer: cleanBuffer,
      mimeType: "image/png",
      extension: "png",
      filename: `${crypto.randomUUID()}.png`,
    };
  }

  const cleanBuffer = await pipeline.jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  return {
    buffer: cleanBuffer,
    mimeType: "image/jpeg",
    extension: "jpg",
    filename: `${crypto.randomUUID()}.jpg`,
  };
}
