import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth/admin-session";
import { aspirationRepository } from "@/lib/db/aspiration-repository";
import { categorySchema } from "@/lib/security/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }
  const categories = await aspirationRepository.listCategories(true);
  return NextResponse.json({ categories });
}

export async function POST(request: NextRequest) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data kategori tidak valid." },
        { status: 400 }
      );
    }

    const category = await aspirationRepository.upsertCategory({
      id: typeof body.id === "string" ? body.id : undefined,
      ...parsed.data,
    });
    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menyimpan kategori.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  const id = request.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID kategori wajib diisi." }, { status: 400 });
  }

  try {
    await aspirationRepository.deleteCategory(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menghapus kategori.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
