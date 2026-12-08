import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth/admin-session";
import { aspirationRepository } from "@/lib/db/aspiration-repository";
import { adminUpdateAspirationSchema } from "@/lib/security/validation";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  const { id } = await context.params;
  const aspiration = await aspirationRepository.getAdminAspirationDetail(id);
  if (!aspiration) {
    return NextResponse.json(
      { error: "Aspirasi tidak ditemukan." },
      { status: 404 }
    );
  }
  return NextResponse.json({ aspiration });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = adminUpdateAspirationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid." },
        { status: 400 }
      );
    }

    const updated = await aspirationRepository.updateAdminAspiration(
      id,
      parsed.data
    );
    if (!updated) {
      return NextResponse.json(
        { error: "Aspirasi tidak ditemukan." },
        { status: 404 }
      );
    }

    const detail = await aspirationRepository.getAdminAspirationDetail(id);
    return NextResponse.json({ aspiration: detail || updated });
  } catch (error) {
    console.error("Admin update failed:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui status aspirasi." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const deleted = await aspirationRepository.deleteAdminAspiration(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Aspirasi tidak ditemukan." },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin delete failed:", error);
    return NextResponse.json(
      { error: "Gagal menghapus aspirasi." },
      { status: 500 }
    );
  }
}
