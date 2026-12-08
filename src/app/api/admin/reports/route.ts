import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth/admin-session";
import { aspirationRepository } from "@/lib/db/aspiration-repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  try {
    const summary = await aspirationRepository.getAdminReportSummary();
    return NextResponse.json({ summary });
  } catch (error) {
    console.error("Failed to generate report summary:", error);
    return NextResponse.json(
      { error: "Gagal memuat ringkasan laporan." },
      { status: 500 }
    );
  }
}
