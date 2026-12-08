import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth/admin-session";
import { aspirationRepository } from "@/lib/db/aspiration-repository";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || id.length > 80) {
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
  }

  const admin = await getAuthenticatedAdmin();
  const image = await aspirationRepository.getEvidenceImageBytes(
    id,
    Boolean(admin)
  );

  if (!image) {
    return NextResponse.json({ error: "Foto tidak ditemukan." }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(image.buffer), {
    status: 200,
    headers: {
      "Content-Type": image.mimeType,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=300",
    },
  });
}
