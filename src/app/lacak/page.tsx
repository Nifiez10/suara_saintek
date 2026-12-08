import type { Metadata } from "next";
import { SearchCheck } from "lucide-react";
import { TrackingClient } from "@/components/TrackingClient";
import { aspirationRepository } from "@/lib/db/aspiration-repository";
import {
  isValidAspirationCode,
  normalizeAspirationCode,
} from "@/lib/security/code-generator";
import type { TrackedAspiration } from "@/types/aspiration";

export const metadata: Metadata = {
  title: "Lacak Aspirasi",
  description:
    "Lacak status verifikasi dan tindak lanjut aspirasi anonim Anda menggunakan kode unik pelacakan.",
};

export const dynamic = "force-dynamic";

export default async function LacakAspirasiPage({
  searchParams,
}: {
  searchParams: Promise<{ kode?: string }>;
}) {
  const [categories, params] = await Promise.all([
    aspirationRepository.listCategories(true),
    searchParams,
  ]);

  const rawCode = params.kode?.trim() || "";
  let initialResult: TrackedAspiration | null = null;
  let initialError: string | null = null;

  if (rawCode) {
    const normalized = normalizeAspirationCode(rawCode);
    if (!isValidAspirationCode(normalized)) {
      initialError =
        "Kode aspirasi tidak ditemukan. Periksa kembali kode yang Anda masukkan.";
    } else {
      initialResult = await aspirationRepository.trackAspirationByCode(normalized);
      if (!initialResult) {
        initialError =
          "Kode aspirasi tidak ditemukan. Periksa kembali kode yang Anda masukkan.";
      }
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-sky-800">
          <SearchCheck className="h-3.5 w-3.5 text-sky-600" />
          Sistem Pelacakan Anonim
        </span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0B1F3B] sm:text-4xl">
          Lacak Aspirasi Anda
        </h1>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
          Pantau perkembangan verifikasi dan tindak lanjut fasilitas tanpa perlu
          login, cukup masukkan kode unik yang Anda peroleh saat mengirim
          aspirasi.
        </p>
      </div>

      <TrackingClient
        categories={categories}
        initialCode={rawCode.toUpperCase()}
        initialResult={initialResult}
        initialError={initialError}
      />
    </div>
  );
}
