import {
  CheckCircle2,
  Clock,
  ShieldCheck,
  Wrench,
  XCircle,
} from "lucide-react";
import type {
  AspirationStatus,
  AspirationStatusHistoryItem,
} from "@/types/aspiration";

function formatDateTime(iso: string): string {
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

function getStepIcon(status: AspirationStatus) {
  switch (status) {
    case "Menunggu Verifikasi":
      return <Clock className="h-4 w-4 text-amber-600" />;
    case "Terverifikasi":
      return <ShieldCheck className="h-4 w-4 text-sky-600" />;
    case "Sedang Ditindaklanjuti":
      return <Wrench className="h-4 w-4 text-indigo-600" />;
    case "Selesai":
      return <CheckCircle2 className="h-4 w-4 text-emerald-600" />;
    case "Ditolak":
      return <XCircle className="h-4 w-4 text-rose-600" />;
  }
}

function getStepRing(status: AspirationStatus) {
  switch (status) {
    case "Menunggu Verifikasi":
      return "border-amber-200 bg-amber-50";
    case "Terverifikasi":
      return "border-sky-200 bg-sky-50";
    case "Sedang Ditindaklanjuti":
      return "border-indigo-200 bg-indigo-50";
    case "Selesai":
      return "border-emerald-200 bg-emerald-50";
    case "Ditolak":
      return "border-rose-200 bg-rose-50";
  }
}

export function AspirationTimeline({
  history,
}: {
  history: AspirationStatusHistoryItem[];
}) {
  if (!history.length) {
    return (
      <p className="text-sm text-slate-500">
        Belum ada catatan riwayat perubahan status.
      </p>
    );
  }

  return (
    <ol className="relative space-y-6 before:absolute before:left-[17px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
      {history.map((item, idx) => {
        const isLatest = idx === history.length - 1;
        return (
          <li key={item.id} className="relative flex gap-4">
            <div
              className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${getStepRing(
                item.status
              )} ${isLatest ? "ring-4 ring-slate-100" : ""}`}
            >
              {getStepIcon(item.status)}
            </div>
            <div className="flex-1 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#0B1F3B]">
                  {item.status}
                </span>
                <time className="text-xs text-slate-500">
                  {formatDateTime(item.created_at)}
                </time>
              </div>
              {item.note && (
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {item.note}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
