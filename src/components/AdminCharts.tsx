"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AdminReportSummary } from "@/types/aspiration";

const STATUS_COLORS: Record<string, string> = {
  "Menunggu Verifikasi": "#F59E0B",
  Terverifikasi: "#0284C7",
  "Sedang Ditindaklanjuti": "#4F46E5",
  Selesai: "#10B981",
  Ditolak: "#E11D48",
};

export function AdminCharts({ summary }: { summary: AdminReportSummary }) {
  const hasAnyData = summary.stats.total > 0;

  if (!hasAnyData) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <h3 className="text-base font-bold text-[#0B1F3B]">
          Belum Ada Data Grafik
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          Grafik kategori, status, dan tren bulanan akan muncul otomatis
          setelah ada aspirasi mahasiswa yang masuk ke database.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Grafik Kategori */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="text-base font-bold text-[#0B1F3B]">
          Jumlah Aspirasi Berdasarkan Kategori
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Distribusi laporan fasilitas di Fakultas Sains dan Teknologi
        </p>
        <div className="mt-5 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={summary.byCategory}
              margin={{ top: 10, right: 12, left: -16, bottom: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                dataKey="categoryName"
                tick={{ fontSize: 11, fill: "#475569" }}
                interval={0}
                angle={-15}
                textAnchor="end"
                height={55}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "#475569" }}
              />
              <Tooltip />
              <Bar
                dataKey="count"
                name="Jumlah Aspirasi"
                fill="#0B1F3B"
                radius={[8, 8, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Grafik Status */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="text-base font-bold text-[#0B1F3B]">
          Jumlah Aspirasi Berdasarkan Status
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Proporsi proses verifikasi dan penyelesaian laporan
        </p>
        <div className="mt-5 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={summary.byStatus.filter((s) => s.count > 0)}
                dataKey="count"
                nameKey="status"
                cx="50%"
                cy="48%"
                outerRadius={90}
                innerRadius={48}
                paddingAngle={3}
                label={({ name, value }) => `${name}: ${value}`}
              >
                {summary.byStatus
                  .filter((s) => s.count > 0)
                  .map((entry) => (
                    <Cell
                      key={entry.status}
                      fill={STATUS_COLORS[entry.status] || "#0284C7"}
                    />
                  ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Grafik Tren Bulanan */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
        <h3 className="text-base font-bold text-[#0B1F3B]">
          Tren Aspirasi Berdasarkan Bulan
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Perkembangan jumlah aspirasi masuk dari waktu ke waktu
        </p>
        <div className="mt-5 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={summary.trends}
              margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
            >
              <defs>
                <linearGradient id="ssTrendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0284C7" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#0284C7" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                dataKey="period"
                tick={{ fontSize: 12, fill: "#475569" }}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 12, fill: "#475569" }}
              />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="count"
                name="Aspirasi Masuk"
                stroke="#0B1F3B"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#ssTrendFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
