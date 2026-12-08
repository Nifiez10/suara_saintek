import { NextResponse } from "next/server";
import { aspirationRepository } from "@/lib/db/aspiration-repository";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const stats = await aspirationRepository.getPublicStats();
    return NextResponse.json({ stats });
  } catch (error) {
    console.error("Error loading stats:", error);
    return NextResponse.json(
      { error: "Gagal memuat statistik aspirasi." },
      { status: 500 }
    );
  }
}
