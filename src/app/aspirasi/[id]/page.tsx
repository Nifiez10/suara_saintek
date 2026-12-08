import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  GraduationCap,
  Lock,
  MapPin,
  MessageSquareText,
  Tag,
} from "lucide-react";
import { AspirationTimeline } from "@/components/AspirationTimeline";
import { StatusBadge } from "@/components/StatusBadge";
import { aspirationRepository } from "@/lib/db/aspiration-repository";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Detail Aspirasi",
  description:
    "Detail lengkap aspirasi anonim mahasiswa beserta tanggapan dan timeline tindak lanjut.",
};

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export default async function DetailAspirasiPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [detail, categories] = await Promise.all([
    aspirationRepository.getPublicAspirationDetail(id),
    aspirationRepository.listCategories(true),
  ]);

  if (!detail) {
    notFound();
  }

  const { aspiration, history } = detail;
  const categoryName =
    categories.find((c) => c.slug === aspiration.category)?.name ||
    aspiration.category;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <Link
        href="/aspirasi"
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-[#0B1F3B]"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Daftar Aspirasi
      </Link>

      <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-xl bg-sky-50 px-3 py-1 text-xs font-bold text-sky-800">
              {aspiration.aspiration_type}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
              <Lock className="h-3.5 w-3.5 text-emerald-600" />
              Pengirim: ANONIM
            </span>
          </div>
          <StatusBadge status={aspiration.status} />
        </div>

        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-[#0B1F3B] sm:text-3xl">
          {aspiration.title}
        </h1>

        {/* Metadata */}
        <div className="mt-6 grid gap-4 rounded-2xl bg-slate-50 p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-start gap-2">
            <Tag className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
            <div>
              <span className="block text-xs text-slate-500">Kategori</span>
              <span className="font-semibold text-slate-800">{categoryName}</span>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
            <div>
              <span className="block text-xs text-slate-500">Lokasi</span>
              <span className="font-semibold text-slate-800">
                {aspiration.location}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
            <div>
              <span className="block text-xs text-slate-500">Dikirim</span>
              <span className="font-semibold text-slate-800">
                {formatDate(aspiration.created_at)}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
            <div>
              <span className="block text-xs text-slate-500">
                Prodi / Angkatan
              </span>
              <span className="font-semibold text-slate-800">
                {aspiration.study_program || "Tidak disebutkan"}
                {aspiration.generation ? ` (${aspiration.generation})` : ""}
              </span>
            </div>
          </div>
        </div>

        {/* Deskripsi lengkap */}
        <div className="mt-6">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
            Uraian Aspirasi
          </h2>
          <p className="mt-2 whitespace-pre-line text-base leading-relaxed text-slate-700">
            {aspiration.description}
          </p>
        </div>

        {/* Foto bukti jika disetujui publikasi */}
        {aspiration.image_url && (
          <div className="mt-7">
            <h2 className="mb-2.5 text-sm font-bold uppercase tracking-wider text-slate-500">
              Foto Bukti Kondisi Fasilitas
            </h2>
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={aspiration.image_url}
                alt={`Foto bukti untuk ${aspiration.title}`}
                className="max-h-[460px] w-full object-contain"
              />
            </div>
          </div>
        )}

        {/* Catatan Tindak Lanjut Admin */}
        <div className="mt-8 rounded-2xl border border-sky-200 bg-sky-50/60 p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0B1F3B]">
            <MessageSquareText className="h-4 w-4 text-sky-700" />
            Tanggapan &amp; Catatan Tindak Lanjut Admin
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">
            {aspiration.admin_response ||
              "Aspirasi telah diverifikasi dan sedang dipantau perkembangannya."}
          </p>
        </div>
      </article>

      {/* Timeline Perkembangan */}
      <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <h2 className="mb-6 text-lg font-bold text-[#0B1F3B]">
          Timeline Perkembangan Aspirasi
        </h2>
        <AspirationTimeline history={history} />
      </section>
    </div>
  );
}
