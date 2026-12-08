import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth/admin-session";
import { getDatabaseMode } from "@/lib/db/aspiration-repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json(
      { authenticated: false, mode: getDatabaseMode() },
      { status: 401 }
    );
  }
  return NextResponse.json({
    authenticated: true,
    admin,
    mode: getDatabaseMode(),
  });
}
