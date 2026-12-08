import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";
import { getAuthenticatedAdmin } from "@/lib/auth/admin-session";
import {
  aspirationRepository,
  getDatabaseMode,
} from "@/lib/db/aspiration-repository";

export const metadata: Metadata = {
  title: "Dashboard Admin",
  description:
    "Panel moderasi, verifikasi, statistik, dan pelaporan aspirasi mahasiswa SUARA SAINTEK.",
};

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect("/admin/login");
  }

  const [aspirations, summary, categories] = await Promise.all([
    aspirationRepository.listAdminAspirations(),
    aspirationRepository.getAdminReportSummary(),
    aspirationRepository.listCategories(true),
  ]);

  return (
    <AdminDashboardClient
      admin={admin}
      dbMode={getDatabaseMode()}
      initialAspirations={aspirations}
      initialSummary={summary}
      initialCategories={categories}
    />
  );
}
