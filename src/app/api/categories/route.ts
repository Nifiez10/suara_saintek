import { NextResponse } from "next/server";
import { aspirationRepository } from "@/lib/db/aspiration-repository";

export async function GET() {
  try {
    const categories = await aspirationRepository.listCategories(false);
    return NextResponse.json({ categories });
  } catch (error) {
    console.error("Error loading categories:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar kategori fasilitas." },
      { status: 500 }
    );
  }
}
