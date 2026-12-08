import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  Eye,
  FileSearch,
  Lock,
  MessageSquarePlus,
  Scale,
  Send,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import { HeroIllustration } from "@/components/HeroIllustration";
import { CAMPUS_CONFIG } from "@/config/campus";
import { aspirationRepository } from "@/lib/db/aspiration-repository";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [stats, categories] = await Promise.all([
    aspirationRepository.getPublicStats(),
    aspirationRepository.listCategories(false),
  ]);

  const statCards = [
    {
      label: "Total Aspirasi Masuk",
      value: stats.total,
      description: "Seluruh suara mahasiswa yang terekam",
      icon: BarChart3,
      iconBg: "bg-sky-100 text-sky-700",
    },
    {
      label: "Menunggu Verifikasi",
      value: stats.pending,
      description: "Sedang ditinjau oleh tim moderator",
      icon: Clock,
      iconBg: "bg-amber-100 text-amber-700",
    },
    {
      label: "Sedang Ditindaklanjuti",
      value: stats.inProgress,
      description: "Dalam proses penanganan fasilitas",
      icon: Wrench,
      iconBg: "bg-indigo-100 text-indigo-700",
    },
    {
      label: "Aspirasi Selesai",
      value: stats.resolved,
      description: "Telah diselesaikan & dilaporkan",
      icon: CheckCircle2,
      iconBg: "bg-emerald-100 text-emerald-700",
    },
  ];

  return (
    <div>
      {/* HERO SECTION */}
      <section className="navy-hero-gradient relative overflow-hidden text-white">
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="space-y-7 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-400/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                {CAMPUS_CONFIG.facultyName} &bull;{" "}
                {CAMPUS_CONFIG.universityShortName}
              </div>

              <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-[3.25rem]">
                Suaramu Penting, Perubahan Dimulai dari Kita.
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-sky-100/90 sm:text-lg">
                Ruang aspirasi digital anonim mahasiswa Fakultas Sains dan
                Teknologi UIN SAIZU untuk menyampaikan kritik, saran, dan
                kepedulian terhadap fasilitas kampus demi lingkungan akademik
                yang lebih baik.
              </p>

              {/* Keterangan menonjol 100% Anonim */}
              <div className="flex items-start gap-3 rounded-2xl border border-sky-400/30 bg-white/10 p-4 backdrop-blur-xs">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-[#0B1F3B]">
                  <Lock className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white sm:text-base">
                    100% Anonim &mdash; Suaramu Didengar Tanpa Harus Mengungkap
                    Identitas.
                  </p>
                  <p className="mt-0.5 text-xs text-sky-100/80 sm:text-sm">
                    Tanpa login, tanpa nama, tanpa NIM, tanpa email. Cukup
                    simpan kode unik pelacakan setelah mengirim aspirasi.
                  </p>
                </div>
              </div>

              {/* Dua tombol CTA */}
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <Link
                  href="/kirim"
                  className="inline-flex items-center gap-2.5 rounded-2xl bg-amber-400 px-6 py-3.5 text-sm font-bold text-[#0B1F3B] transition hover:bg-amber-300 sm:text-base"
                >
                  <Send className="h-4 w-4" />
                  Sampaikan Aspirasi
                </Link>
                <Link
                  href="/aspirasi"
                  className="inline-flex items-center gap-2.5 rounded-2xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/20 sm:text-base"
                >
                  <Eye className="h-4 w-4 text-sky-300" />
                  Lihat Aspirasi
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <HeroIllustration />
            </div>
          </div>
        </div>
      </section>

      {/* STATISTIK ASPIRASI DINAMIS */}
      <section id="statistik" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#0B1F3B] sm:text-3xl">
              Statistik Aspirasi Mahasiswa
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              Angka dihitung langsung dari seluruh aspirasi yang masuk.
            </p>
          </div>
          <Link
            href="/lacak"
            className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#0B1F3B] shadow-2xs transition hover:border-sky-300 hover:bg-sky-50"
          >
            <FileSearch className="h-4 w-4 text-sky-600" />
            Lacak dengan Kode Unik
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="rounded-2xl border border-slate-200 bg-white p-6"
              >
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.iconBg}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <p className="mt-5 text-3xl font-extrabold tracking-tight text-[#0B1F3B]">
                  {card.value}
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {card.label}
                </p>
                <p className="mt-1 text-xs text-slate-500">{card.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* KATEGORI FASILITAS */}
      <section className="border-y border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold tracking-tight text-[#0B1F3B] sm:text-3xl">
              Kategori Fasilitas Kampus
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Pilih kategori fasilitas yang ingin Anda laporkan atau beri
              masukan untuk mempercepat proses tindak lanjut.
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/kirim?kategori=${encodeURIComponent(cat.slug)}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-colors duration-200 hover:border-sky-300"
              >
                <div>
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0B1F3B] text-amber-400 transition group-hover:bg-[#13315c]">
                      <CategoryIcon icon={cat.icon} className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-[#0B1F3B]">
                        {cat.name}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Klik untuk kirim aspirasi
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-slate-600">
                    {cat.description}
                  </p>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {cat.items.map((sub) => (
                      <li
                        key={sub}
                        className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                      >
                        {sub}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 flex items-center gap-1.5 text-xs font-semibold text-sky-700 group-hover:text-[#0B1F3B]">
                  Laporkan kategori ini
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CARA KERJA ANONIM */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <h2 className="text-2xl font-bold tracking-tight text-[#0B1F3B] sm:text-3xl">
            Tiga Langkah Menyampaikan Suara
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky-800 font-bold">
              1
            </div>
            <h3 className="mt-4 text-lg font-bold text-[#0B1F3B]">
              Isi Formulir Secara Anonim
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Sampaikan keluhan, saran, atau apresiasi tanpa perlu login atau
              mengisi nama, NIM, email, maupun nomor telepon.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-800 font-bold">
              2
            </div>
            <h3 className="mt-4 text-lg font-bold text-[#0B1F3B]">
              Simpan Kode Unik Pelacakan
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Sistem menghasilkan kode acak kriptografis (contoh:{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-[#0B1F3B]">
                SS-8KX29M7Q
              </code>
              ) agar hanya Anda yang dapat memantau progresnya.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800 font-bold">
              3
            </div>
            <h3 className="mt-4 text-lg font-bold text-[#0B1F3B]">
              Pantau Verifikasi &amp; Tindak Lanjut
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Moderator memverifikasi aspirasi. Setelah dipublikasikan, aspirasi
              tampil di Daftar Aspirasi dan tindak lanjutnya tercatat di
              timeline.
            </p>
          </div>
        </div>
      </section>

      {/* TENTANG PLATFORM */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="grid lg:grid-cols-12">
            <div className="space-y-5 p-8 sm:p-12 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full bg-sky-50 px-3.5 py-1 text-xs font-semibold text-sky-800">
                <Scale className="h-3.5 w-3.5" />
                Demokrasi Kampus &amp; Aktualisasi Pancasila
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-[#0B1F3B] sm:text-3xl">
                Tentang Platform SUARA SAINTEK
              </h2>
              <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
                <strong>SUARA SAINTEK</strong> merupakan inisiatif mahasiswa
                Fakultas Sains dan Teknologi UIN SAIZU sebagai bentuk partisipasi
                aktif dalam mewujudkan lingkungan kampus yang nyaman,
                transparan, demokratis, dan berkeadilan.
              </p>
              <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
                Setiap mahasiswa memiliki hak yang sama untuk menyampaikan
                aspirasi tanpa harus mengungkapkan identitas pribadi. Dengan
                semangat musyawarah dan tanggung jawab digital, kritik dan saran
                yang santun menjadi fondasi perbaikan fasilitas akademik bersama.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/tentang"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#13315c]"
                >
                  Pelajari Nilai Pancasila
                  <ArrowRight className="h-4 w-4 text-amber-400" />
                </Link>
                <Link
                  href="/kirim"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-5 py-2.5 text-sm font-semibold text-[#0B1F3B] transition hover:bg-slate-100"
                >
                  <MessageSquarePlus className="h-4 w-4 text-sky-600" />
                  Kirim Aspirasi Sekarang
                </Link>
              </div>
            </div>

            <div className="flex flex-col justify-center gap-4 bg-[#0B1F3B] p-8 text-white sm:p-12 lg:col-span-5">
              <div className="flex items-start gap-3.5">
                <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-amber-400" />
                <div>
                  <h3 className="font-bold text-white">
                    Privasi Terjamin Secara Teknis
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-sky-100/80 sm:text-sm">
                    Basis data tidak memiliki kolom nama, NIM, email, nomor HP,
                    maupun alamat IP. Metadata EXIF foto bukti juga dibersihkan
                    otomatis sebelum disimpan.
                  </p>
                </div>
              </div>
              <div className="h-px bg-white/10" />
              <div className="flex items-start gap-3.5">
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-sky-300" />
                <div>
                  <h3 className="font-bold text-white">
                    Evaluasi Berbasis Data Nyata
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-sky-100/80 sm:text-sm">
                    Setiap laporan terstruktur membantu memetakan fasilitas mana
                    yang paling membutuhkan perhatian dan perbaikan.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
