import { NextResponse } from "next/server";
import { getDatabaseMode } from "@/lib/db/aspiration-repository";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "SUARA SAINTEK",
    mode: getDatabaseMode(),
  });
}
