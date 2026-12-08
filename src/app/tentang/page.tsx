import type { Metadata } from "next";
import Link from "next/link";
import {
  BookOpenCheck,
  Compass,
  HeartHandshake,
  Scale,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { CAMPUS_CONFIG } from "@/config/campus";

export const metadata: Metadata = {
  title: "Tentang Kami & Nilai Pancasila",
  description:
    "Implementasi nilai-nilai Pancasila melalui demokrasi dan partisipasi mahasiswa di Fakultas Sains dan Teknologi UIN SAIZU.",
};

const SILA_CARDS = [
  {
    number: "SILA 1",
    title: "KETUHANAN YANG MAHA ESA",
    description:
      "Menghargai pendapat mahasiswa dengan menjunjung tinggi etika, moral, dan tanggung jawab.",
    practice:
      "Setiap aspirasi disampaikan dengan jujur, santun, bebas fitnah, serta berorientasi pada kemaslahatan bersama di lingkungan kampus Islami.",
    icon: Sparkles,
    color: "bg-amber-50 text-amber-700 border-amber-200",
  },
  {
    number: "SILA 2",
    title: "KEMANUSIAAN YANG ADIL DAN BERADAB",
    description:
      "Mendorong lingkungan kampus yang nyaman, layak, dan manusiawi bagi seluruh mahasiswa.",
    practice:
      "Pengawasan terhadap fasilitas sanitasi, ruang kelas, aksesibilitas, dan keamanan memastikan hak dasar kenyamanan belajar terpenuhi secara bermartabat.",
    icon: HeartHandshake,
    color: "bg-rose-50 text-rose-700 border-rose-200",
  },
  {
    number: "SILA 3",
    title: "PERSATUAN INDONESIA",
    description:
      "Menyatukan berbagai aspirasi mahasiswa tanpa membedakan program studi, angkatan, maupun latar belakang.",
    practice:
      "Seluruh mahasiswa Fakultas Sains dan Teknologi bersatu mengawal fasilitas bersama dengan label pengirim yang setara: ANONIM.",
    icon: Users,
    color: "bg-sky-50 text-sky-700 border-sky-200",
  },
  {
    number: "SILA 4",
    title:
      "KERAKYATAN YANG DIPIMPIN OLEH HIKMAT KEBIJAKSANAAN DALAM PERMUSYAWARATAN/PERWAKILAN",
    description:
      "Memberikan ruang demokrasi kepada mahasiswa untuk menyampaikan aspirasi secara anonim dan mendorong penyelesaian masalah melalui musyawarah.",
    practice:
      "Aspirasi diverifikasi secara bijak oleh moderator dan ditindaklanjuti secara transparan melalui catatan tanggapan serta riwayat status.",
    icon: Compass,
    color: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  {
    number: "SILA 5",
    title: "KEADILAN SOSIAL BAGI SELURUH RAKYAT INDONESIA",
    description:
      "Mendorong pemerataan kualitas fasilitas kampus agar dapat dinikmati seluruh mahasiswa secara adil.",
    practice:
      "Statistik kategori dan lokasi laporan membantu memprioritaskan perbaikan sarana yang paling mendesak bagi seluruh sivitas akademika.",
    icon: Scale,
    color: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
];

export default function TentangPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="navy-hero-gradient relative overflow-hidden rounded-3xl p-8 text-white shadow-lg sm:p-12">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-400/10 px-3.5 py-1 text-xs font-semibold text-amber-300">
            <BookOpenCheck className="h-3.5 w-3.5" />
            {CAMPUS_CONFIG.courseInfo} &bull; {CAMPUS_CONFIG.year}
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            Aktualisasi Nilai-Nilai Pancasila dalam Demokrasi Kampus
          </h1>
          <p className="text-sm leading-relaxed text-sky-100/90 sm:text-base">
            Tema:{" "}
            <strong className="text-white">
              &ldquo;{CAMPUS_CONFIG.themeTitle}&rdquo;
            </strong>
            . SUARA SAINTEK hadir bukan sekadar kotak keluhan, melainkan wujud
            nyata partisipasi warga negara muda di lingkungan{" "}
            {CAMPUS_CONFIG.facultyName} {CAMPUS_CONFIG.universityName}.
          </p>
        </div>
      </div>

      {/* 5 Sila Cards */}
      <section className="mt-12 space-y-6">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-[#0B1F3B]">
            Implementasi Lima Sila Pancasila
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Setiap fitur SUARA SAINTEK dirancang selaras dengan nilai-nilai
            dasar Pancasila.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {SILA_CARDS.map((sila, idx) => {
            const Icon = sila.icon;
            return (
              <article
                key={sila.number}
                className={`rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:shadow-md ${
                  idx === 4 ? "md:col-span-2" : ""
                }`}
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border ${sila.color}`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <div className="space-y-2">
                    <span className="inline-block rounded-lg bg-[#0B1F3B] px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-amber-300">
                      {sila.number}
                    </span>
                    <h3 className="text-base font-bold leading-snug text-[#0B1F3B] sm:text-lg">
                      {sila.title}
                    </h3>
                    <p className="text-sm font-medium text-slate-800">
                      {sila.description}
                    </p>
                    <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
                      {sila.practice}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Privacy & Ethical Commitment */}
      <section className="mt-12 rounded-3xl border border-slate-200 bg-white p-8 shadow-xs">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 text-sm font-bold text-[#0B1F3B]">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              Prinsip Privacy by Design &amp; Tanggung Jawab Digital
            </div>
            <p className="text-sm leading-relaxed text-slate-600">
              Platform ini dirancang tanpa pengumpulan nama, NIM, email, nomor
              telepon, akun mahasiswa, alamat IP di database, maupun metadata
              EXIF foto bukti. Di sisi lain, sistem moderasi menjaga agar ruang
              demokrasi ini bebas dari fitnah, ujaran kebencian, dan pelanggaran
              privasi pihak lain.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Link
              href="/kirim"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0B1F3B] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#13315c]"
            >
              <Send className="h-4 w-4 text-amber-400" />
              Sampaikan Aspirasi
            </Link>
            <Link
              href="/aspirasi"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-5 py-3 text-sm font-semibold text-[#0B1F3B] transition hover:bg-slate-100"
            >
              Lihat Aspirasi Publik
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
