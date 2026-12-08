import type { Metadata } from "next";
import { ShieldCheck, Lock } from "lucide-react";
import { AspirationForm } from "@/components/AspirationForm";
import { aspirationRepository } from "@/lib/db/aspiration-repository";

export const metadata: Metadata = {
  title: "Kirim Aspirasi Anonim",
  description:
    "Sampaikan kritik, saran, laporan kerusakan, dan apresiasi fasilitas kampus Fakultas Sains dan Teknologi UIN SAIZU secara 100% anonim.",
};

export const dynamic = "force-dynamic";

export default async function KirimAspirasiPage({
  searchParams,
}: {
  searchParams: Promise<{ kategori?: string }>;
}) {
  const [categories, params] = await Promise.all([
    aspirationRepository.listCategories(false),
    searchParams,
  ]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-sky-800">
          <Lock className="h-3.5 w-3.5 text-amber-500" />
          Tanpa Login &bull; 100% Anonim
        </span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0B1F3B] sm:text-4xl">
          Sampaikan Aspirasi Anda
        </h1>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
          Suara Anda membantu meningkatkan mutu ruang kelas, laboratorium,
          sanitasi, jaringan internet, dan fasilitas umum di Fakultas Sains dan
          Teknologi.
        </p>
      </div>

      {/* Card Informasi Privasi (wajib sebelum mengisi formulir) */}
      <div className="mb-8 rounded-3xl border border-amber-200/80 bg-gradient-to-br from-[#0B1F3B] to-[#13315c] p-6 text-white shadow-md sm:p-8">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-amber-400 text-[#0B1F3B] shadow-inner">
            <ShieldCheck className="h-8 w-8" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base font-extrabold tracking-wide text-amber-300 sm:text-lg">
              KEBEBASAN BERSUARA, PRIVASI TETAP TERJAGA.
            </h2>
            <p className="text-sm leading-relaxed text-sky-100/90">
              Tenang, aspirasi Anda dikirim secara anonim. Kami tidak meminta
              nama, NIM, email, maupun nomor telepon. Sampaikan kritik dan
              saran Anda dengan jujur, santun, dan bertanggung jawab.
            </p>
          </div>
        </div>
      </div>

      {/* Formulir Utama */}
      <AspirationForm
        categories={categories}
        initialCategorySlug={params.kategori || ""}
      />
    </div>
  );
}
