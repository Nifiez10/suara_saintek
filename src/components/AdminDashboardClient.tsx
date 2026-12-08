"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Bell,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Database,
  Download,
  ExternalLink,
  FileText,
  FolderCog,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { AdminCharts } from "@/components/AdminCharts";
import { AspirationTimeline } from "@/components/AspirationTimeline";
import { BrandLogo } from "@/components/BrandLogo";
import { StatusBadge } from "@/components/StatusBadge";
import { ASPIRATION_STATUSES } from "@/config/campus";
import type { AdminIdentity } from "@/lib/auth/admin-session";
import type {
  AdminAspiration,
  AdminReportSummary,
  AspirationStatus,
  FacilityCategory,
} from "@/types/aspiration";

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

type AdminTab = "aspirations" | "charts" | "reports" | "categories";

export function AdminDashboardClient({
  admin,
  dbMode,
  initialAspirations,
  initialSummary,
  initialCategories,
}: {
  admin: AdminIdentity;
  dbMode: "supabase" | "local";
  initialAspirations: AdminAspiration[];
  initialSummary: AdminReportSummary;
  initialCategories: FacilityCategory[];
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("aspirations");
  const [aspirations, setAspirations] =
    useState<AdminAspiration[]>(initialAspirations);
  const [summary, setSummary] = useState<AdminReportSummary>(initialSummary);
  const [categories, setCategories] =
    useState<FacilityCategory[]>(initialCategories);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [refreshing, setRefreshing] = useState(false);

  // Modal Detail & Moderasi
  const [selected, setSelected] = useState<AdminAspiration | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [editStatus, setEditStatus] = useState<AspirationStatus>(
    "Menunggu Verifikasi"
  );
  const [editResponse, setEditResponse] = useState("");
  const [editPublished, setEditPublished] = useState(false);
  const [editImageApproved, setEditImageApproved] = useState(false);
  const [editHistoryNote, setEditHistoryNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Form Tambah Kategori
  const [catName, setCatName] = useState("");
  const [catSlug, setCatSlug] = useState("");
  const [catDescription, setCatDescription] = useState("");
  const [catItemsText, setCatItemsText] = useState("");
  const [catSaving, setCatSaving] = useState(false);

  const categoryMap = new Map(categories.map((c) => [c.slug, c.name]));

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const refreshAll = useCallback(
    async (nextSearch = search, nextCat = categoryFilter, nextStat = statusFilter) => {
      setRefreshing(true);
      try {
        const sp = new URLSearchParams();
        if (nextSearch.trim()) sp.set("search", nextSearch.trim());
        if (nextCat !== "all") sp.set("category", nextCat);
        if (nextStat !== "all") sp.set("status", nextStat);

        const [aspRes, repRes, catRes] = await Promise.all([
          fetch(`/api/admin/aspirations?${sp.toString()}`, { cache: "no-store" }),
          fetch("/api/admin/reports", { cache: "no-store" }),
          fetch("/api/admin/categories", { cache: "no-store" }),
        ]);

        if (aspRes.status === 401) {
          router.push("/admin/login");
          return;
        }
        if (aspRes.ok) {
          const d = await aspRes.json();
          setAspirations(d.aspirations || []);
        }
        if (repRes.ok) {
          const d = await repRes.json();
          if (d.summary) setSummary(d.summary);
        }
        if (catRes.ok) {
          const d = await catRes.json();
          setCategories(d.categories || []);
        }
      } finally {
        setRefreshing(false);
      }
    },
    [categoryFilter, router, search, statusFilter]
  );

  const pendingCount = summary.stats.pending;

  // Simpan fungsi terbaru di ref agar polling tidak perlu dibuat ulang tiap render.
  const latest = useRef({ refreshAll, showToast, pendingCount });
  useEffect(() => {
    latest.current = { refreshAll, showToast, pendingCount };
  });

  // Jumlah aspirasi menunggu verifikasi ikut tampil di judul tab browser.
  useEffect(() => {
    document.title =
      pendingCount > 0
        ? `(${pendingCount}) Dashboard Admin | SUARA SAINTEK`
        : "Dashboard Admin | SUARA SAINTEK";
  }, [pendingCount]);

  // Cek aspirasi baru tiap 60 detik selama tab terlihat.
  useEffect(() => {
    const timer = setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch("/api/admin/reports", { cache: "no-store" });
        if (res.status === 401) {
          router.push("/admin/login");
          return;
        }
        if (!res.ok) return;
        const data = await res.json();
        if (!data.summary) return;

        const before = latest.current.pendingCount;
        const after: number = data.summary.stats.pending;
        setSummary(data.summary);

        if (after > before) {
          const added = after - before;
          latest.current.showToast(
            "success",
            `${added} aspirasi baru menunggu verifikasi.`
          );
          latest.current.refreshAll();
        }
      } catch {
        // Abaikan gangguan jaringan sementara; pengecekan berikutnya akan mencoba lagi.
      }
    }, 60_000);

    return () => clearInterval(timer);
  }, [router]);

  const showPendingOnly = () => {
    setActiveTab("aspirations");
    setStatusFilter("Menunggu Verifikasi");
    refreshAll(search, categoryFilter, "Menunggu Verifikasi");
  };

  const openDetailModal = async (item: AdminAspiration) => {
    setSelected(item);
    setEditStatus(item.status);
    setEditResponse(item.admin_response || "");
    setEditPublished(item.is_published);
    setEditImageApproved(item.is_image_approved);
    setEditHistoryNote("");
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/admin/aspirations/${item.id}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        if (data.aspiration) {
          setSelected(data.aspiration);
          setEditStatus(data.aspiration.status);
          setEditResponse(data.aspiration.admin_response || "");
          setEditPublished(data.aspiration.is_published);
          setEditImageApproved(data.aspiration.is_image_approved);
        }
      }
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSaveModeration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/aspirations/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: editStatus,
          admin_response: editResponse.trim() || null,
          is_published: editPublished,
          is_image_approved: editImageApproved,
          history_note: editHistoryNote.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "Gagal menyimpan perubahan.");
        return;
      }
      setSelected(data.aspiration);
      setEditHistoryNote("");
      showToast("success", "Status dan tindak lanjut aspirasi berhasil disimpan.");
      await refreshAll();
    } catch {
      showToast("error", "Terjadi kesalahan jaringan saat menyimpan.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAspiration = async (id: string) => {
    if (
      !window.confirm(
        "Hapus permanen aspirasi ini? Tindakan ini digunakan untuk spam atau konten tidak pantas dan tidak dapat dibatalkan."
      )
    ) {
      return;
    }
    setDeletingId(id);
    try {
      const res = await fetch(`/api/admin/aspirations/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        showToast("error", data.error || "Gagal menghapus aspirasi.");
        return;
      }
      if (selected?.id === id) setSelected(null);
      showToast("success", "Aspirasi berhasil dihapus.");
      await refreshAll();
    } finally {
      setDeletingId(null);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setCatSaving(true);
    try {
      const slug =
        catSlug.trim() ||
        catName
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
      const items = catItemsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          name: catName.trim(),
          description: catDescription.trim(),
          items: items.length ? items : [catName.trim()],
          icon: "layers",
          sort_order: categories.length + 1,
          is_active: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "Gagal menambah kategori.");
        return;
      }
      setCatName("");
      setCatSlug("");
      setCatDescription("");
      setCatItemsText("");
      showToast("success", "Kategori fasilitas berhasil disimpan.");
      await refreshAll();
    } finally {
      setCatSaving(false);
    }
  };

  const handleToggleCategoryActive = async (cat: FacilityCategory) => {
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...cat,
        is_active: !cat.is_active,
      }),
    });
    if (res.ok) {
      showToast("success", `Kategori ${cat.name} diperbarui.`);
      await refreshAll();
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const statCards = [
    {
      label: "Total Aspirasi",
      value: summary.stats.total,
      style: "border-slate-200 bg-white text-[#0B1F3B]",
    },
    {
      label: "Menunggu Verifikasi",
      value: summary.stats.pending,
      style: "border-amber-200 bg-amber-50/70 text-amber-900",
    },
    {
      label: "Terverifikasi",
      value: summary.stats.verified,
      style: "border-sky-200 bg-sky-50/70 text-sky-900",
    },
    {
      label: "Sedang Ditindaklanjuti",
      value: summary.stats.inProgress,
      style: "border-indigo-200 bg-indigo-50/70 text-indigo-900",
    },
    {
      label: "Selesai",
      value: summary.stats.resolved,
      style: "border-emerald-200 bg-emerald-50/70 text-emerald-900",
    },
    {
      label: "Ditolak",
      value: summary.stats.rejected,
      style: "border-rose-200 bg-rose-50/70 text-rose-900",
    },
  ];

  const exportParams = new URLSearchParams();
  if (search.trim()) exportParams.set("search", search.trim());
  if (categoryFilter !== "all") exportParams.set("category", categoryFilter);
  if (statusFilter !== "all") exportParams.set("status", statusFilter);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-[#0B1F3B] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <BrandLogo variant="dark" />
            <span className="hidden rounded-lg border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-xs font-bold text-amber-300 sm:inline-block">
              Dashboard Admin Moderator
            </span>
            {pendingCount > 0 && (
              <button
                type="button"
                onClick={showPendingOnly}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-2.5 py-1 text-xs font-bold text-[#0B1F3B] transition-colors hover:bg-amber-300"
                aria-label={`${pendingCount} aspirasi menunggu verifikasi. Tampilkan.`}
              >
                <Bell className="h-3.5 w-3.5" />
                {pendingCount} perlu diverifikasi
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium ${
                dbMode === "supabase"
                  ? "bg-emerald-500/20 text-emerald-200"
                  : "bg-sky-500/20 text-sky-200"
              }`}
            >
              <Database className="h-3.5 w-3.5" />
              {dbMode === "supabase" ? "Supabase PostgreSQL" : "Local SQLite Mode"}
            </span>
            <span className="hidden text-xs text-sky-100/80 md:inline">
              {admin.email}
            </span>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/10"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Lihat Publik
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-500"
            >
              <LogOut className="h-3.5 w-3.5" />
              Keluar
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        {/* Privacy Guarantee Notice */}
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50/70 p-4 text-xs text-[#0B1F3B] sm:flex-row sm:items-center sm:text-sm">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" />
            <span>
              <strong>Mode Privasi Ketat:</strong> Sistem tidak menyimpan
              nama, NIM, email, nomor HP, atau alamat IP mahasiswa pengirim.
            </span>
          </div>
          {dbMode === "local" && (
            <span className="text-xs text-slate-600">
              Berjalan di SQLite lokal. Isi <code>.env.local</code> untuk beralih ke
              Supabase.
            </span>
          )}
        </div>

        {/* Toast Feedback */}
        {toast && (
          <div
            role="status"
            className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium shadow-sm ${
              toast.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
        )}

        {/* A. Ringkasan 6 Kartu Statistik */}
        <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {statCards.map((c) => (
            <div
              key={c.label}
              className={`rounded-2xl border p-4 shadow-2xs ${c.style}`}
            >
              <p className="text-xs font-semibold opacity-80">{c.label}</p>
              <p className="mt-2 text-2xl font-extrabold tracking-tight">
                {c.value}
              </p>
            </div>
          ))}
        </section>

        {/* Tab Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("aspirations")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                activeTab === "aspirations"
                  ? "bg-[#0B1F3B] text-white"
                  : "bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              <ClipboardList className="h-4 w-4" />
              Manajemen Aspirasi
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("charts")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                activeTab === "charts"
                  ? "bg-[#0B1F3B] text-white"
                  : "bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              Grafik Statistik
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("reports")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                activeTab === "reports"
                  ? "bg-[#0B1F3B] text-white"
                  : "bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              <FileText className="h-4 w-4" />
              Laporan &amp; Rekomendasi
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("categories")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                activeTab === "categories"
                  ? "bg-[#0B1F3B] text-white"
                  : "bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              <FolderCog className="h-4 w-4" />
              Kategori Fasilitas
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => refreshAll()}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              Segarkan
            </button>
            <a
              href={`/api/admin/export?${exportParams.toString()}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-600"
            >
              <Download className="h-3.5 w-3.5" />
              Ekspor CSV
            </a>
          </div>
        </div>

        {/* TAB 1: MANAJEMEN ASPIRASI */}
        {activeTab === "aspirations" && (
          <section className="space-y-5">
            {/* Filters */}
            <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-12">
              <div className="relative sm:col-span-5">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSearch(val);
                    refreshAll(val, categoryFilter, statusFilter);
                  }}
                  placeholder="Cari judul atau kode aspirasi (SS-...)..."
                  className="w-full rounded-xl border border-slate-200 py-2 pl-10 pr-3 text-sm outline-none focus:border-sky-500"
                />
              </div>
              <div className="sm:col-span-4">
                <select
                  value={categoryFilter}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCategoryFilter(val);
                    refreshAll(search, val, statusFilter);
                  }}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                >
                  <option value="all">Semua Kategori</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.slug}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-3">
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    const val = e.target.value;
                    setStatusFilter(val);
                    refreshAll(search, categoryFilter, val);
                  }}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                >
                  <option value="all">Semua Status</option>
                  {ASPIRATION_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs">
              {aspirations.length === 0 ? (
                <div className="p-12 text-center text-sm text-slate-500">
                  Belum ada data aspirasi yang sesuai filter.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-600">
                      <tr>
                        <th className="px-4 py-3.5">Kode</th>
                        <th className="px-4 py-3.5">Judul &amp; Lokasi</th>
                        <th className="px-4 py-3.5">Kategori</th>
                        <th className="px-4 py-3.5">Status</th>
                        <th className="px-4 py-3.5">Publik</th>
                        <th className="px-4 py-3.5">Tanggal</th>
                        <th className="px-4 py-3.5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {aspirations.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3.5 font-mono text-xs font-bold text-[#0B1F3B]">
                            {item.aspiration_code}
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-semibold text-[#0B1F3B] line-clamp-1">
                              {item.title}
                            </p>
                            <p className="text-xs text-slate-500">
                              {item.location} &bull; {item.aspiration_type}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-slate-700">
                            {categoryMap.get(item.category) || item.category}
                          </td>
                          <td className="px-4 py-3.5">
                            <StatusBadge status={item.status} />
                          </td>
                          <td className="px-4 py-3.5 text-xs">
                            {item.is_published ? (
                              <span className="rounded-lg bg-emerald-50 px-2 py-1 font-semibold text-emerald-700">
                                Terbit
                              </span>
                            ) : (
                              <span className="rounded-lg bg-slate-100 px-2 py-1 font-medium text-slate-500">
                                Privat
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                            {formatDate(item.created_at)}
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openDetailModal(item)}
                                className="rounded-xl bg-[#0B1F3B] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#13315c]"
                              >
                                Kelola
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteAspiration(item.id)}
                                disabled={deletingId === item.id}
                                className="rounded-xl border border-rose-200 p-1.5 text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                                aria-label={`Hapus aspirasi ${item.aspiration_code}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {/* TAB 2: GRAFIK STATISTIK */}
        {activeTab === "charts" && <AdminCharts summary={summary} />}

        {/* TAB 3: LAPORAN & REKOMENDASI */}
        {activeTab === "reports" && (
          <section className="grid gap-6 lg:grid-cols-2">
            {/* Fasilitas Paling Sering Dilaporkan */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
              <h3 className="text-base font-bold text-[#0B1F3B]">
                Lokasi Fasilitas Paling Membutuhkan Perhatian
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Berdasarkan frekuensi laporan non-ditolak yang masuk ke sistem
              </p>
              {summary.topReportedLocations.length === 0 ? (
                <p className="mt-6 text-sm text-slate-500">
                  Belum ada data lokasi yang dilaporkan.
                </p>
              ) : (
                <ul className="mt-5 space-y-3">
                  {summary.topReportedLocations.map((loc, i) => (
                    <li
                      key={`${loc.location}-${i}`}
                      className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#0B1F3B]">
                          {loc.location}
                        </p>
                        <p className="text-xs text-slate-500">
                          {loc.categoryName}
                        </p>
                      </div>
                      <span className="rounded-xl bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                        {loc.count} laporan
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Rekomendasi Perbaikan */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
              <h3 className="text-base font-bold text-[#0B1F3B]">
                Rekomendasi Perbaikan Fasilitas Kampus
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Disusun otomatis dari tingkat penyelesaian laporan per kategori
              </p>
              {summary.recommendations.length === 0 ? (
                <p className="mt-6 text-sm text-slate-500">
                  Rekomendasi akan tersedia setelah ada aspirasi masuk.
                </p>
              ) : (
                <div className="mt-5 space-y-3">
                  {summary.recommendations.map((rec) => (
                    <div
                      key={rec.categoryName}
                      className="rounded-2xl border border-sky-100 bg-sky-50/50 p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#0B1F3B]">
                          {rec.categoryName}
                        </span>
                        <span className="text-xs font-semibold text-slate-600">
                          {rec.unresolvedCount} aktif / {rec.totalReports} total
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                        {rec.recommendation}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* TAB 4: KELOLA KATEGORI */}
        {activeTab === "categories" && (
          <section className="grid gap-6 lg:grid-cols-12">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
              <h3 className="text-base font-bold text-[#0B1F3B]">
                Daftar Kategori Fasilitas
              </h3>
              <div className="mt-4 space-y-3">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4"
                  >
                    <div>
                      <p className="font-bold text-[#0B1F3B]">
                        {cat.name}{" "}
                        <span className="font-mono text-xs font-normal text-slate-400">
                          ({cat.slug})
                        </span>
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {cat.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleCategoryActive(cat)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                        cat.is_active
                          ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                      }`}
                    >
                      {cat.is_active ? "Aktif" : "Nonaktif"}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <form
              onSubmit={handleAddCategory}
              className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5 space-y-4 h-fit"
            >
              <h3 className="text-base font-bold text-[#0B1F3B]">
                Tambah Kategori Baru
              </h3>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Nama Kategori
                </label>
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Contoh: Perpustakaan Fakultas"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Slug (opsional)
                </label>
                <input
                  type="text"
                  value={catSlug}
                  onChange={(e) => setCatSlug(e.target.value)}
                  placeholder="perpustakaan-fakultas"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Deskripsi Singkat
                </label>
                <input
                  type="text"
                  required
                  value={catDescription}
                  onChange={(e) => setCatDescription(e.target.value)}
                  placeholder="Kenyamanan ruang baca dan koleksi referensi"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Sub-fasilitas (pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  value={catItemsText}
                  onChange={(e) => setCatItemsText(e.target.value)}
                  placeholder="Ruang baca, Meja belajar, Loker"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
                />
              </div>
              <button
                type="submit"
                disabled={catSaving}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B1F3B] py-2.5 text-sm font-semibold text-white transition hover:bg-[#13315c] disabled:opacity-70"
              >
                <Plus className="h-4 w-4" />
                {catSaving ? "Menyimpan..." : "Simpan Kategori"}
              </button>
            </form>
          </section>
        )}
      </div>

      {/* DETAIL & MODERATION MODAL */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="font-mono text-xs font-bold text-sky-700">
                  {selected.aspiration_code}
                </span>
                <h2 className="mt-1 text-xl font-bold text-[#0B1F3B]">
                  {selected.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Tutup modal detail"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {detailLoading ? (
              <div className="flex items-center justify-center py-12 text-sm text-slate-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Memuat detail aspirasi...
              </div>
            ) : (
              <div className="mt-5 space-y-6">
                {/* Metadata */}
                <div className="grid gap-3 rounded-2xl bg-slate-50 p-4 text-xs sm:grid-cols-3">
                  <div>
                    <span className="text-slate-500">Pengirim</span>
                    <p className="font-bold text-[#0B1F3B]">ANONIM</p>
                  </div>
                  <div>
                    <span className="text-slate-500">Kategori &amp; Jenis</span>
                    <p className="font-semibold text-slate-800">
                      {categoryMap.get(selected.category) || selected.category} &bull;{" "}
                      {selected.aspiration_type}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Lokasi Fasilitas</span>
                    <p className="font-semibold text-slate-800">
                      {selected.location}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Program Studi</span>
                    <p className="font-semibold text-slate-800">
                      {selected.study_program || "Tidak diisi"}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Angkatan</span>
                    <p className="font-semibold text-slate-800">
                      {selected.generation || "Tidak diisi"}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Tanggal Dikirim</span>
                    <p className="font-semibold text-slate-800">
                      {formatDate(selected.created_at)}
                    </p>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Deskripsi Lengkap
                  </h3>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                    {selected.description}
                  </p>
                </div>

                {selected.image_url && (
                  <div>
                    <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Foto Bukti (EXIF Telah Dibersihkan)
                    </h3>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={selected.image_url}
                      alt="Foto bukti aspirasi"
                      className="max-h-72 w-full rounded-2xl border border-slate-200 bg-slate-50 object-contain"
                    />
                  </div>
                )}

                {/* Form Moderasi */}
                <form
                  onSubmit={handleSaveModeration}
                  className="space-y-4 rounded-2xl border border-sky-200 bg-sky-50/40 p-5"
                >
                  <h3 className="text-sm font-bold text-[#0B1F3B]">
                    Verifikasi &amp; Tindak Lanjut Admin
                  </h3>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Status Aspirasi
                      </label>
                      <select
                        value={editStatus}
                        onChange={(e) => {
                          const next = e.target.value as AspirationStatus;
                          setEditStatus(next);
                          if (
                            next === "Terverifikasi" ||
                            next === "Sedang Ditindaklanjuti" ||
                            next === "Selesai"
                          ) {
                            setEditPublished(true);
                          } else {
                            setEditPublished(false);
                          }
                        }}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500"
                      >
                        {ASPIRATION_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col justify-end gap-2">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                        <input
                          type="checkbox"
                          checked={editPublished}
                          onChange={(e) => setEditPublished(e.target.checked)}
                          disabled={
                            editStatus === "Menunggu Verifikasi" ||
                            editStatus === "Ditolak"
                          }
                          className="h-4 w-4 rounded border-slate-300 text-[#0B1F3B]"
                        />
                        Publikasikan di halaman Daftar Aspirasi
                      </label>
                      {selected.image_url && (
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                          <input
                            type="checkbox"
                            checked={editImageApproved}
                            onChange={(e) =>
                              setEditImageApproved(e.target.checked)
                            }
                            className="h-4 w-4 rounded border-slate-300 text-[#0B1F3B]"
                          />
                          Setujui foto bukti tampil ke publik
                        </label>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Tanggapan / Keterangan Tindak Lanjut Admin
                    </label>
                    <textarea
                      rows={3}
                      value={editResponse}
                      onChange={(e) => setEditResponse(e.target.value)}
                      placeholder="Tuliskan catatan tindak lanjut, koordinasi unit terkait, atau hasil perbaikan..."
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Catatan Timeline Khusus (Opsional)
                    </label>
                    <input
                      type="text"
                      value={editHistoryNote}
                      onChange={(e) => setEditHistoryNote(e.target.value)}
                      placeholder="Contoh: Teknisi sarana menjadwalkan pengecekan AC pukul 13.00"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => handleDeleteAspiration(selected.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Hapus Spam / Tidak Layak
                    </button>

                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#13315c] disabled:opacity-70"
                    >
                      {saving ? "Menyimpan..." : "Simpan Perubahan"}
                    </button>
                  </div>
                </form>

                {/* Timeline */}
                {selected.history && (
                  <div>
                    <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Riwayat Perubahan Status
                    </h3>
                    <AspirationTimeline history={selected.history} />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
