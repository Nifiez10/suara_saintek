"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Lock, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { CAMPUS_CONFIG } from "@/config/campus";

export function Footer() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <footer className="border-t border-slate-800 bg-[#071426] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          {/* Brand & Description */}
          <div className="md:col-span-5 space-y-4">
            <BrandLogo variant="dark" />
            <p className="text-sm leading-relaxed text-slate-300/90">
              <strong className="text-white">{CAMPUS_CONFIG.tagline}</strong>{" "}
              Ruang partisipasi demokratis yang aman dan anonim bagi mahasiswa{" "}
              {CAMPUS_CONFIG.facultyName} {CAMPUS_CONFIG.universityName} untuk
              mengawal kualitas fasilitas kampus.
            </p>
            <div className="inline-flex items-center gap-2 rounded-xl border border-sky-400/20 bg-sky-950/50 px-3.5 py-2 text-xs text-sky-200">
              <ShieldCheck className="h-4 w-4 shrink-0 text-amber-400" />
              <span>
                {CAMPUS_CONFIG.courseInfo} &bull; Tema:{" "}
                {CAMPUS_CONFIG.themeTitle}
              </span>
            </div>
          </div>

          {/* Navigasi Website */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Navigasi
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/" className="transition hover:text-amber-400">
                  Beranda
                </Link>
              </li>
              <li>
                <Link href="/kirim" className="transition hover:text-amber-400">
                  Kirim Aspirasi Anonim
                </Link>
              </li>
              <li>
                <Link href="/lacak" className="transition hover:text-amber-400">
                  Lacak Aspirasi
                </Link>
              </li>
              <li>
                <Link
                  href="/aspirasi"
                  className="transition hover:text-amber-400"
                >
                  Daftar Aspirasi Mahasiswa
                </Link>
              </li>
              <li>
                <Link
                  href="/tentang"
                  className="transition hover:text-amber-400"
                >
                  Tentang &amp; Nilai Pancasila
                </Link>
              </li>
            </ul>
          </div>

          {/* Identitas Akademik & Akses Admin */}
          <div className="md:col-span-4 space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Identitas Akademik
            </h3>
            <div className="rounded-2xl border border-slate-800 bg-[#0B1F3B]/70 p-4 text-sm space-y-1.5">
              <p className="font-semibold text-white">
                {CAMPUS_CONFIG.facultyName}
              </p>
              <p className="text-slate-300">{CAMPUS_CONFIG.universityName}</p>
              <p className="text-xs text-amber-400 font-medium">
                {CAMPUS_CONFIG.courseInfo} &bull; Tahun {CAMPUS_CONFIG.year}
              </p>
            </div>
            <div className="pt-1">
              <Link
                href="/admin/login"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-3.5 py-2 text-xs font-medium text-slate-300 transition hover:border-amber-400/50 hover:text-white"
              >
                <Lock className="h-3.5 w-3.5 text-amber-400" />
                Portal Admin Moderator
              </Link>
            </div>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="mt-10 rounded-2xl border border-slate-800 bg-[#0B1F3B]/50 p-4 text-xs leading-relaxed text-slate-400">
          <strong className="text-slate-200">Disclaimer:</strong>{" "}
          {CAMPUS_CONFIG.disclaimer}
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-slate-800 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>
            &copy; {CAMPUS_CONFIG.year} {CAMPUS_CONFIG.appName} &mdash;{" "}
            {CAMPUS_CONFIG.facultyName} {CAMPUS_CONFIG.universityShortName}.
          </p>
          <p>Dibangun dengan prinsip Privacy by Design &amp; Nilai Pancasila.</p>
        </div>
      </div>
    </footer>
  );
}
