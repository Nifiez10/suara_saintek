"use client";

import { useState } from "react";
import {
  AlertCircle,
  Calendar,
  Loader2,
  MapPin,
  MessageSquareText,
  Search,
  ShieldCheck,
  Tag,
} from "lucide-react";
import { AspirationTimeline } from "@/components/AspirationTimeline";
import { StatusBadge } from "@/components/StatusBadge";
import { STATUS_META } from "@/config/campus";
import type { FacilityCategory, TrackedAspiration } from "@/types/aspiration";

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

const PROGRESS_STEPS = [
  "Menunggu Verifikasi",
  "Terverifikasi",
  "Sedang Ditindaklanjuti",
  "Selesai",
] as const;

export function TrackingClient({
  categories,
  initialCode = "",
  initialResult = null,
  initialError = null,
}: {
  categories: FacilityCategory[];
  initialCode?: string;
  initialResult?: TrackedAspiration | null;
  initialError?: string | null;
}) {
  const [codeInput, setCodeInput] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [result, setResult] = useState<TrackedAspiration | null>(initialResult);

  const categoryNameMap = new Map(categories.map((c) => [c.slug, c.name]));

  const performLookup = async (rawCode: string) => {
    const cleaned = rawCode.trim().toUpperCase();
    if (!cleaned) {
      setError("Masukkan kode aspirasi Anda terlebih dahulu.");
      setResult(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/aspirations/track?code=${encodeURIComponent(cleaned)}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!res.ok) {
        setResult(null);
        setError(
          data.error ||
            "Kode aspirasi tidak ditemukan. Periksa kembali kode yang Anda masukkan."
        );
        return;
      }
      setResult(data.aspiration);
    } catch {
      setResult(null);
      setError("Terjadi gangguan koneksi saat melacak aspirasi.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLookup(codeInput);
  };

  const activeOrder = result ? STATUS_META[result.status]?.stepOrder ?? 0 : 0;

  return (
    <div className="space-y-8">
      {/* Form Input Pelacakan */}
      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
      >
        <label
          htmlFor="tracking_code"
          className="block text-sm font-semibold text-[#0B1F3B]"
        >
          Masukkan Kode Aspirasi Unik Anda
        </label>
        <p className="mt-1 text-xs text-slate-500">
          Format kode contoh:{" "}
          <code className="font-mono font-semibold">SS-8KX29M7Q</code>
        </p>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="tracking_code"
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
              placeholder="Contoh: SS-8KX29M7Q"
              className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 py-3.5 pl-11 pr-4 font-mono text-sm font-semibold tracking-wider text-[#0B1F3B] uppercase outline-none transition focus:border-sky-500 focus:bg-white focus:ring-2 focus:ring-sky-500/20"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0B1F3B] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#13315c] disabled:opacity-70"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Melacak...
              </>
            ) : (
              "Lacak Sekarang"
            )}
          </button>
        </div>

        <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>
            Pelacakan tanpa akun. Pencarian dibatasi secara berkala untuk
            melindungi keamanan kode aspirasi mahasiswa.
          </span>
        </div>
      </form>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div>
            <p className="font-semibold">Hasil Pelacakan</p>
            <p className="mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Result State */}
      {result && (
        <div className="space-y-6">
          {/* Summary Card */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
              <div>
                <span className="inline-block rounded-lg bg-slate-100 px-3 py-1 font-mono text-xs font-bold tracking-wider text-[#0B1F3B]">
                  {result.aspiration_code}
                </span>
                <h2 className="mt-3 text-xl font-bold text-[#0B1F3B] sm:text-2xl">
                  {result.title}
                </h2>
              </div>
              <StatusBadge status={result.status} />
            </div>

            {/* Stepper Progress (bila tidak ditolak) */}
            {result.status !== "Ditolak" ? (
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {PROGRESS_STEPS.map((step, index) => {
                  const completed = activeOrder >= index + 1;
                  const current = result.status === step;
                  return (
                    <div
                      key={step}
                      className={`rounded-2xl border p-3 text-xs transition ${
                        current
                          ? "border-sky-400 bg-sky-50 font-bold text-[#0B1F3B]"
                          : completed
                            ? "border-emerald-200 bg-emerald-50/70 font-semibold text-emerald-800"
                            : "border-slate-200 bg-slate-50 text-slate-400"
                      }`}
                    >
                      <span className="block text-[10px] uppercase tracking-wider opacity-75">
                        Tahap {index + 1}
                      </span>
                      <span className="mt-0.5 block">{step}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50/70 p-4 text-xs text-rose-800 sm:text-sm">
                Status aspirasi ini adalah <strong>Ditolak</strong>. Silakan
                baca catatan tanggapan admin di bawah untuk penjelasan.
              </div>
            )}

            {/* Metadata */}
            <div className="mt-6 grid gap-4 rounded-2xl bg-slate-50 p-4 text-sm sm:grid-cols-3">
              <div className="flex items-start gap-2.5">
                <Tag className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                <div>
                  <span className="block text-xs text-slate-500">
                    Kategori Fasilitas
                  </span>
                  <span className="font-semibold text-slate-800">
                    {categoryNameMap.get(result.category) || result.category}
                  </span>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                <div>
                  <span className="block text-xs text-slate-500">
                    Lokasi Fasilitas
                  </span>
                  <span className="font-semibold text-slate-800">
                    {result.location}
                  </span>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                <div>
                  <span className="block text-xs text-slate-500">
                    Tanggal Pengiriman
                  </span>
                  <span className="font-semibold text-slate-800">
                    {formatDate(result.created_at)}
                  </span>
                </div>
              </div>
            </div>

            {/* Tanggapan Admin */}
            <div className="mt-6 rounded-2xl border border-sky-100 bg-sky-50/50 p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0B1F3B]">
                <MessageSquareText className="h-4 w-4 text-sky-700" />
                Tanggapan &amp; Tindak Lanjut Admin
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                {result.admin_response ||
                  "Belum ada catatan tanggapan resmi dari admin. Aspirasi Anda tercatat dalam antrean sistem."}
              </p>
            </div>
          </div>

          {/* Riwayat Timeline */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h3 className="mb-5 text-lg font-bold text-[#0B1F3B]">
              Riwayat Perkembangan Aspirasi
            </h3>
            <AspirationTimeline history={result.history} />
          </div>
        </div>
      )}
    </div>
  );
}
