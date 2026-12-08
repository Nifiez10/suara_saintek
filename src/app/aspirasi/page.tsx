import type { Metadata } from "next";
import Link from "next/link";
import { MessageSquareHeart, Send } from "lucide-react";
import { PublicAspirationsClient } from "@/components/PublicAspirationsClient";
import { aspirationRepository } from "@/lib/db/aspiration-repository";

export const metadata: Metadata = {
  title: "Aspirasi Mahasiswa",
  description:
    "Daftar aspirasi anonim mahasiswa Fakultas Sains dan Teknologi UIN SAIZU yang telah terverifikasi dan dipublikasikan.",
};

export const dynamic = "force-dynamic";

export default async function DaftarAspirasiPage() {
  const [categories, initial] = await Promise.all([
    aspirationRepository.listCategories(true),
    aspirationRepository.listPublicAspirations({ sort: "newest" }),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-sky-800">
            <MessageSquareHeart className="h-3.5 w-3.5 text-sky-600" />
            Transparansi Publik Kampus
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0B1F3B] sm:text-4xl">
            Daftar Aspirasi Mahasiswa
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
            Aspirasi anonim yang sudah diverifikasi moderator. Aspirasi yang baru
            dikirim tampil di sini setelah diverifikasi.
          </p>
        </div>

        <Link
          href="/kirim"
          className="inline-flex items-center gap-2 self-start rounded-2xl bg-[#0B1F3B] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#13315c]"
        >
          <Send className="h-4 w-4 text-amber-400" />
          Sampaikan Aspirasi
        </Link>
      </div>

      <PublicAspirationsClient
        categories={categories}
        initialAspirations={initial.items}
        initialTotal={initial.total}
        initialHasMore={initial.hasMore}
      />
    </div>
  );
}
