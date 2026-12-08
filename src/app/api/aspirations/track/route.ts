import { NextRequest, NextResponse } from "next/server";
import { aspirationRepository } from "@/lib/db/aspiration-repository";
import {
  isValidAspirationCode,
  normalizeAspirationCode,
} from "@/lib/security/code-generator";
import { checkRateLimit, deriveEphemeralClientKey } from "@/lib/security/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const rateKey = deriveEphemeralClientKey(request.headers, "track-lookup");
  const rate = await checkRateLimit(rateKey, 15, 5 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Terlalu banyak percobaan pelacakan. Silakan coba lagi dalam ${rate.retryAfterSeconds} detik.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  const rawCode = request.nextUrl.searchParams.get("code") || "";
  const normalized = normalizeAspirationCode(rawCode);

  if (!normalized || !isValidAspirationCode(normalized)) {
    return NextResponse.json(
      {
        error:
          "Kode aspirasi tidak ditemukan. Periksa kembali kode yang Anda masukkan.",
      },
      { status: 404 }
    );
  }

  try {
    const tracked = await aspirationRepository.trackAspirationByCode(normalized);
    if (!tracked) {
      return NextResponse.json(
        {
          error:
            "Kode aspirasi tidak ditemukan. Periksa kembali kode yang Anda masukkan.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({ aspiration: tracked });
  } catch (error) {
    console.error("Track lookup failed:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat melacak aspirasi." },
      { status: 500 }
    );
  }
}
