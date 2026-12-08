import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth/admin-session";
import { aspirationRepository } from "@/lib/db/aspiration-repository";

export const dynamic = "force-dynamic";

function escapeCsvCell(value: string | null | undefined): string {
  const raw = value ?? "";
  // Cegah CSV formula injection di Excel/Sheets
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET(request: NextRequest) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  try {
    const sp = request.nextUrl.searchParams;
    const [aspirations, categories] = await Promise.all([
      aspirationRepository.listAdminAspirations({
        search: sp.get("search") || undefined,
        category: sp.get("category") || undefined,
        status: sp.get("status") || undefined,
      }),
      aspirationRepository.listCategories(true),
    ]);

    const categoryMap = new Map(categories.map((c) => [c.slug, c.name]));

    const headers = [
      "Kode Aspirasi",
      "Pengirim",
      "Program Studi",
      "Angkatan",
      "Kategori",
      "Lokasi Fasilitas",
      "Jenis Aspirasi",
      "Judul Aspirasi",
      "Deskripsi",
      "Status",
      "Dipublikasikan",
      "Tanggapan Admin",
      "Tanggal Dikirim",
      "Terakhir Diperbarui",
    ];

    const lines = [headers.map(escapeCsvCell).join(",")];

    for (const item of aspirations) {
      lines.push(
        [
          item.aspiration_code,
          "ANONIM",
          item.study_program || "-",
          item.generation || "-",
          categoryMap.get(item.category) || item.category,
          item.location,
          item.aspiration_type,
          item.title,
          item.description,
          item.status,
          item.is_published ? "Ya" : "Tidak",
          item.admin_response || "-",
          item.created_at,
          item.updated_at,
        ]
          .map(escapeCsvCell)
          .join(",")
      );
    }

    const csvContent = "\uFEFF" + lines.join("\r\n");
    const filename = `laporan-aspirasi-suara-saintek-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("CSV export failed:", error);
    return NextResponse.json(
      { error: "Gagal mengekspor laporan CSV." },
      { status: 500 }
    );
  }
}
