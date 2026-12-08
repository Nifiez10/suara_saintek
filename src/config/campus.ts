import type { AspirationStatus, AspirationType } from "@/types/aspiration";

export const CAMPUS_CONFIG = {
  appName: "SUARA SAINTEK",
  tagline: "Satu Suara, Sejuta Perubahan untuk Kampus Kita.",
  facultyName: "Fakultas Sains dan Teknologi",
  universityName: "UIN Prof. K.H. Saifuddin Zuhri Purwokerto",
  universityShortName: "UIN SAIZU",
  courseInfo: "Project UAS Mata Kuliah Pancasila",
  themeTitle: "Pancasila, Demokrasi, dan Partisipasi Warga Negara",
  year: 2026,
  disclaimer:
    "SUARA SAINTEK merupakan inisiatif platform aspirasi anonim mahasiswa yang dikembangkan sebagai bentuk aktualisasi nilai-nilai Pancasila dalam kehidupan kampus. Platform ini bukan kanal pengaduan resmi universitas kecuali telah memperoleh pengesahan dari pihak terkait.",
  // Konfigurasi fleksibel program studi FST UIN SAIZU (dapat diubah sesuai pembaruan fakultas)
  studyPrograms: [
    "Informatika",
    "Arsitektur",
    "Ilmu Lingkungan",
    "Perpustakaan dan Sains Informasi",
    "Program Studi Lainnya (FST)",
  ],
  generations: ["2026", "2025", "2024", "2023", "2022", "2021", "Lainnya"],
} as const;

export const ASPIRATION_TYPES: AspirationType[] = [
  "Kritik",
  "Saran",
  "Laporan Kerusakan",
  "Permintaan Perbaikan",
  "Apresiasi",
];

export const ASPIRATION_STATUSES: AspirationStatus[] = [
  "Menunggu Verifikasi",
  "Terverifikasi",
  "Sedang Ditindaklanjuti",
  "Selesai",
  "Ditolak",
];

export const PUBLIC_VISIBLE_STATUSES: AspirationStatus[] = [
  "Terverifikasi",
  "Sedang Ditindaklanjuti",
  "Selesai",
];

export interface DefaultCategorySeed {
  slug: string;
  name: string;
  description: string;
  items: string[];
  icon: string;
  sort_order: number;
}

export const DEFAULT_CATEGORIES: DefaultCategorySeed[] = [
  {
    slug: "ruang-kelas",
    name: "Ruang Kelas",
    description: "Kenyamanan dan kelengkapan fasilitas ruang perkuliahan.",
    items: ["AC", "Kursi", "Meja", "Papan tulis", "Proyektor"],
    icon: "presentation",
    sort_order: 1,
  },
  {
    slug: "laboratorium",
    name: "Laboratorium",
    description: "Kesiapan alat praktikum, perangkat keras, dan infrastruktur lab.",
    items: [
      "Peralatan praktikum",
      "Komputer",
      "Jaringan",
      "Perlengkapan laboratorium",
    ],
    icon: "flask-conical",
    sort_order: 2,
  },
  {
    slug: "toilet-sanitasi",
    name: "Toilet dan Sanitasi",
    description: "Kebersihan, ketersediaan air bersih, dan sanitasi lingkungan gedung.",
    items: ["Kebersihan toilet", "Air", "Wastafel", "Fasilitas sanitasi"],
    icon: "droplets",
    sort_order: 3,
  },
  {
    slug: "wifi-jaringan",
    name: "WiFi dan Jaringan Internet",
    description: "Kualitas koneksi internet, stabilitas jaringan, dan jangkauan hotspot.",
    items: ["Koneksi internet lambat", "Jaringan tidak stabil", "Akses WiFi"],
    icon: "wifi",
    sort_order: 4,
  },
  {
    slug: "kebersihan-lingkungan",
    name: "Kebersihan dan Lingkungan",
    description:
      "Kebersihan area kampus, pengelolaan sampah, dan kenyamanan ruang terbuka.",
    items: ["Kebersihan lingkungan", "Tempat sampah", "Kenyamanan kampus"],
    icon: "leaf",
    sort_order: 5,
  },
  {
    slug: "fasilitas-umum",
    name: "Fasilitas Umum",
    description: "Sarana pendukung aktivitas mahasiswa sehari-hari di area fakultas.",
    items: [
      "Tempat parkir",
      "Tempat ibadah",
      "Ruang diskusi",
      "Fasilitas umum lainnya",
    ],
    icon: "building-2",
    sort_order: 6,
  },
  {
    slug: "lainnya",
    name: "Lainnya",
    description: "Aspirasi fasilitas lain yang belum tercakup dalam kategori di atas.",
    items: ["Fasilitas lainnya", "Aksesibilitas", "Keamanan kampus"],
    icon: "layers",
    sort_order: 7,
  },
];

export const STATUS_META: Record<
  AspirationStatus,
  {
    label: string;
    description: string;
    badgeClass: string;
    dotClass: string;
    stepOrder: number;
  }
> = {
  "Menunggu Verifikasi": {
    label: "Menunggu Verifikasi",
    description: "Aspirasi baru diterima dan sedang menunggu peninjauan moderasi admin.",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    dotClass: "bg-amber-500",
    stepOrder: 1,
  },
  Terverifikasi: {
    label: "Terverifikasi",
    description: "Aspirasi telah diverifikasi dan dipublikasikan secara anonim.",
    badgeClass: "bg-sky-50 text-sky-800 border-sky-200",
    dotClass: "bg-sky-500",
    stepOrder: 2,
  },
  "Sedang Ditindaklanjuti": {
    label: "Sedang Ditindaklanjuti",
    description: "Aspirasi diteruskan dan sedang dalam proses penanganan fasilitas.",
    badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-200",
    dotClass: "bg-indigo-600",
    stepOrder: 3,
  },
  Selesai: {
    label: "Selesai",
    description: "Tindak lanjut telah selesai dilakukan dan tercatat di riwayat.",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
    dotClass: "bg-emerald-600",
    stepOrder: 4,
  },
  Ditolak: {
    label: "Ditolak",
    description: "Aspirasi tidak memenuhi pedoman etika, spam, atau di luar cakupan.",
    badgeClass: "bg-rose-50 text-rose-800 border-rose-200",
    dotClass: "bg-rose-600",
    stepOrder: 0,
  },
};
