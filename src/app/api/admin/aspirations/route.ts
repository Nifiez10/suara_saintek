import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth/admin-session";
import { aspirationRepository } from "@/lib/db/aspiration-repository";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  try {
    const sp = request.nextUrl.searchParams;
    const aspirations = await aspirationRepository.listAdminAspirations({
      search: sp.get("search") || undefined,
      category: sp.get("category") || undefined,
      status: sp.get("status") || undefined,
    });
    return NextResponse.json({ aspirations });
  } catch (error) {
    console.error("Admin list aspirations failed:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar aspirasi." },
      { status: 500 }
    );
  }
}
