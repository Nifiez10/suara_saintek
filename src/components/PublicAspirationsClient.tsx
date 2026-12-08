"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Calendar,
  Filter,
  Inbox,
  Loader2,
  MapPin,
  Search,
  Send,
  UserCheck,
} from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { PUBLIC_VISIBLE_STATUSES } from "@/config/campus";
import type { FacilityCategory, PublicAspiration } from "@/types/aspiration";

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function PublicAspirationsClient({
  categories,
  initialAspirations,
  initialTotal,
  initialHasMore,
}: {
  categories: FacilityCategory[];
  initialAspirations: PublicAspiration[];
  initialTotal: number;
  initialHasMore: boolean;
}) {
  const [aspirations, setAspirations] =
    useState<PublicAspiration[]>(initialAspirations);
  const [total, setTotal] = useState(initialTotal);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const requestId = useRef(0);
  const isFirstRun = useRef(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState<"newest" | "oldest">("newest");
  const [loading, setLoading] = useState(false);

  const categoryNameMap = new Map(categories.map((c) => [c.slug, c.name]));

  const buildParams = useCallback(
    (pageNumber: number) => {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (category !== "all") params.set("category", category);
      if (status !== "all") params.set("status", status);
      params.set("sort", sort);
      params.set("page", String(pageNumber));
      return params.toString();
    },
    [search, category, status, sort]
  );

  // Filter berubah: muat ulang dari halaman pertama.
  // Pemuatan pertama dilewati karena data awal sudah dikirim dari server.
  useEffect(() => {
    if (isFirstRun.current) {
      isFirstRun.current = false;
      return;
    }

    const timer = setTimeout(async () => {
      const current = ++requestId.current;
      setLoading(true);
      try {
        const res = await fetch(`/api/aspirations?${buildParams(1)}`, {
          cache: "no-store",
        });
        if (res.ok && current === requestId.current) {
          const data = await res.json();
          setAspirations(data.aspirations || []);
          setTotal(data.total ?? 0);
          setHasMore(Boolean(data.hasMore));
          setPage(1);
        }
      } finally {
        if (current === requestId.current) setLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [buildParams]);

  const handleLoadMore = async () => {
    const current = ++requestId.current;
    setLoadingMore(true);
    try {
      const res = await fetch(`/api/aspirations?${buildParams(page + 1)}`, {
        cache: "no-store",
      });
      if (res.ok && current === requestId.current) {
        const data = await res.json();
        const incoming: PublicAspiration[] = data.aspirations || [];
        setAspirations((prev) => {
          const seen = new Set(prev.map((item) => item.id));
          return [...prev, ...incoming.filter((item) => !seen.has(item.id))];
        });
        setTotal(data.total ?? total);
        setHasMore(Boolean(data.hasMore));
        setPage(page + 1);
      }
    } finally {
      if (current === requestId.current) setLoadingMore(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Filter Bar */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="grid gap-4 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul, lokasi, atau isi aspirasi..."
              aria-label="Cari aspirasi"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-2 focus:ring-sky-500/20"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter kategori fasilitas"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-sky-500"
            >
              <option value="all">Semua Kategori</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              aria-label="Filter status aspirasi"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-sky-500"
            >
              <option value="all">Semua Status</option>
              {PUBLIC_VISIBLE_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={sort}
              onChange={(e) =>
                setSort(e.target.value === "oldest" ? "oldest" : "newest")
              }
              aria-label="Urutkan aspirasi"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-sky-500"
            >
              <option value="newest">Terbaru</option>
              <option value="oldest">Terlama</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5" />
            Menampilkan {aspirations.length} dari {total} aspirasi
          </span>
          {loading && (
            <span className="inline-flex items-center gap-1.5 text-sky-700">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Memperbarui...
            </span>
          )}
        </div>
      </div>

      {/* Empty State */}
      {!loading && aspirations.length === 0 && (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <Inbox className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-lg font-bold text-[#0B1F3B]">
            Belum Ada Aspirasi yang Ditampilkan
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
            Aspirasi baru baru tampil di sini setelah diverifikasi dan
            dipublikasikan moderator. Baru mengirim? Pantau statusnya di
            halaman Lacak dengan kode aspirasi Anda.
          </p>
          <Link
            href="/kirim"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#13315c]"
          >
            <Send className="h-4 w-4 text-amber-400" />
            Sampaikan Aspirasi
          </Link>
          <Link
            href="/lacak"
            className="mt-3 block text-sm font-semibold text-sky-700 hover:text-[#0B1F3B] sm:ml-4 sm:mt-6 sm:inline-block"
          >
            Lacak dengan kode
          </Link>
        </div>
      )}

      {/* Cards Grid */}
      {aspirations.length > 0 && (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {aspirations.map((item) => (
            <article
              key={item.id}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-colors duration-200 hover:border-sky-300"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-lg bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-800">
                    {categoryNameMap.get(item.category) || item.category}
                  </span>
                  <StatusBadge status={item.status} />
                </div>

                <h2 className="mt-4 line-clamp-2 text-lg font-bold text-[#0B1F3B] group-hover:text-sky-800">
                  {item.title}
                </h2>

                <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>

              <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-sky-600" />
                    <span className="truncate max-w-[160px]">{item.location}</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    {formatShortDate(item.created_at)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold tracking-wide text-slate-700">
                    <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                    Pengirim: ANONIM
                  </span>
                  <Link
                    href={`/aspirasi/${item.id}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0B1F3B] transition group-hover:text-sky-700"
                  >
                    Lihat Detail
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {hasMore && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={handleLoadMore}
            disabled={loadingMore}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-[#0B1F3B] transition-colors hover:border-sky-300 hover:bg-sky-50 disabled:opacity-60"
          >
            {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}
            {loadingMore ? "Memuat..." : "Muat lebih banyak"}
          </button>
        </div>
      )}
    </div>
  );
}
