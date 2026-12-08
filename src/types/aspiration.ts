export type AspirationType =
  | "Kritik"
  | "Saran"
  | "Laporan Kerusakan"
  | "Permintaan Perbaikan"
  | "Apresiasi";

export type AspirationStatus =
  | "Menunggu Verifikasi"
  | "Terverifikasi"
  | "Sedang Ditindaklanjuti"
  | "Selesai"
  | "Ditolak";

export interface FacilityCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
  items: string[];
  icon: string;
  sort_order: number;
  is_active: boolean;
}

export interface AspirationStatusHistoryItem {
  id: string;
  aspiration_id: string;
  status: AspirationStatus;
  note: string | null;
  created_at: string;
}

/**
 * Representasi aspirasi untuk daftar dan detail publik.
 * Sengaja TIDAK menyertakan `aspiration_code` agar kode pelacakan tetap rahasia bagi pengirim.
 * Tidak memiliki kolom identitas pengirim apa pun.
 */
export interface PublicAspiration {
  id: string;
  study_program: string | null;
  generation: string | null;
  category: string;
  location: string;
  aspiration_type: AspirationType;
  title: string;
  description: string;
  image_url: string | null;
  status: Exclude<AspirationStatus, "Menunggu Verifikasi" | "Ditolak">;
  admin_response: string | null;
  created_at: string;
  updated_at: string;
  sender_label: "ANONIM";
}

/**
 * Representasi hasil pelacakan berdasarkan kode unik rahasia pengirim.
 */
export interface TrackedAspiration {
  aspiration_code: string;
  title: string;
  category: string;
  location: string;
  aspiration_type: AspirationType;
  status: AspirationStatus;
  admin_response: string | null;
  created_at: string;
  updated_at: string;
  history: AspirationStatusHistoryItem[];
}

/**
 * Representasi lengkap aspirasi untuk Dashboard Admin.
 * Tetap 100% anonim: tidak memiliki kolom nama, NIM, email, telepon, atau IP.
 */
export interface AdminAspiration {
  id: string;
  aspiration_code: string;
  study_program: string | null;
  generation: string | null;
  category: string;
  location: string;
  aspiration_type: AspirationType;
  title: string;
  description: string;
  image_url: string | null;
  is_image_approved: boolean;
  status: AspirationStatus;
  admin_response: string | null;
  is_published: boolean;
  created_at: string;
  updated_at: string;
  history?: AspirationStatusHistoryItem[];
}

export interface AspirationStats {
  total: number;
  pending: number;
  verified: number;
  inProgress: number;
  resolved: number;
  rejected: number;
  published: number;
}

export interface CategoryBreakdownItem {
  category: string;
  categoryName: string;
  count: number;
}

export interface TrendBreakdownItem {
  period: string;
  count: number;
}

export interface AdminReportSummary {
  stats: AspirationStats;
  byCategory: CategoryBreakdownItem[];
  byStatus: { status: AspirationStatus; count: number }[];
  byType: { type: AspirationType; count: number }[];
  trends: TrendBreakdownItem[];
  topReportedLocations: { location: string; categoryName: string; count: number }[];
  recommendations: {
    categoryName: string;
    totalReports: number;
    unresolvedCount: number;
    recommendation: string;
  }[];
}
