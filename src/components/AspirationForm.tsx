"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ImagePlus,
  Loader2,
  Lock,
  SearchCheck,
  Send,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { ASPIRATION_TYPES, CAMPUS_CONFIG } from "@/config/campus";
import type { FacilityCategory } from "@/types/aspiration";

interface AspirationFormProps {
  categories: FacilityCategory[];
  initialCategorySlug?: string;
}

export function AspirationForm({
  categories,
  initialCategorySlug = "",
}: AspirationFormProps) {
  const validInitialCategory = categories.some(
    (c) => c.slug === initialCategorySlug
  )
    ? initialCategorySlug
    : "";

  const [studyProgram, setStudyProgram] = useState("");
  const [generation, setGeneration] = useState("");
  const [category, setCategory] = useState(validInitialCategory);
  const [location, setLocation] = useState("");
  const [aspirationType, setAspirationType] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setErrorMessage(null);
    if (!file) {
      setImageFile(null);
      setImagePreviewUrl(null);
      return;
    }

    const allowedTypes = ["image/jpeg", "image/jpg", "image/png"];
    if (!allowedTypes.includes(file.type.toLowerCase())) {
      setErrorMessage("Format foto bukti hanya diperbolehkan JPG, JPEG, atau PNG.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage("Ukuran foto bukti maksimal 5 MB.");
      e.target.value = "";
      return;
    }

    setImageFile(file);
    const objectUrl = URL.createObjectURL(file);
    setImagePreviewUrl(objectUrl);
  };

  const clearImage = () => {
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImageFile(null);
    setImagePreviewUrl(null);
  };

  const handleCopyCode = async () => {
    if (!submittedCode) return;
    try {
      await navigator.clipboard.writeText(submittedCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleResetForm = () => {
    setStudyProgram("");
    setGeneration("");
    setCategory(validInitialCategory);
    setLocation("");
    setAspirationType("");
    setTitle("");
    setDescription("");
    clearImage();
    setSubmittedCode(null);
    setErrorMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!category) {
      setErrorMessage("Silakan pilih kategori fasilitas terlebih dahulu.");
      return;
    }
    if (location.trim().length < 3) {
      setErrorMessage("Lokasi fasilitas wajib diisi (minimal 3 karakter).");
      return;
    }
    if (!aspirationType) {
      setErrorMessage("Silakan pilih jenis aspirasi.");
      return;
    }
    if (title.trim().length < 5) {
      setErrorMessage("Judul aspirasi minimal 5 karakter.");
      return;
    }
    if (description.trim().length < 15) {
      setErrorMessage(
        "Deskripsi aspirasi minimal 15 karakter agar jelas untuk ditindaklanjuti."
      );
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      if (studyProgram) formData.append("study_program", studyProgram);
      if (generation) formData.append("generation", generation);
      formData.append("category", category);
      formData.append("location", location.trim());
      formData.append("aspiration_type", aspirationType);
      formData.append("title", title.trim());
      formData.append("description", description.trim());
      if (imageFile) formData.append("image", imageFile);

      const response = await fetch("/api/aspirations", {
        method: "POST",
        body: formData,
      });

      const payload = await response.json();
      if (!response.ok) {
        setErrorMessage(
          payload.error || "Gagal mengirim aspirasi. Silakan periksa kembali isian Anda."
        );
        return;
      }

      setSubmittedCode(payload.aspiration_code);
      clearImage();
    } catch {
      setErrorMessage(
        "Terjadi gangguan koneksi saat mengirim aspirasi. Silakan coba kembali."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedCode) {
    return (
      <div className="rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-sm sm:p-12">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="h-9 w-9" />
        </div>

        <h2 className="mt-5 text-2xl font-extrabold tracking-tight text-[#0B1F3B] sm:text-3xl">
          TERIMA KASIH ATAS ASPIRASI ANDA!
        </h2>
        <p className="mt-2 text-sm font-medium text-emerald-700 sm:text-base">
          Aspirasi berhasil dikirim secara anonim.
        </p>

        <div className="mx-auto mt-5 max-w-md rounded-2xl border border-amber-200 bg-amber-50 p-4 text-left">
          <p className="text-sm font-semibold text-amber-900">
            Belum tampil di Daftar Aspirasi
          </p>
          <p className="mt-1 text-xs leading-relaxed text-amber-900/80 sm:text-sm">
            Moderator perlu memverifikasi aspirasi Anda terlebih dahulu. Setelah
            diverifikasi dan dipublikasikan, aspirasi akan muncul di Daftar
            Aspirasi. Sementara itu, pantau statusnya dengan kode di bawah.
          </p>
        </div>

        <div className="mx-auto mt-7 max-w-md rounded-2xl border border-sky-200 bg-sky-50/70 p-6">
          <p className="text-xs font-bold uppercase tracking-widest text-sky-800">
            Kode Aspirasi
          </p>
          <div className="mt-2 flex items-center justify-center gap-3">
            <code className="font-mono text-2xl font-extrabold tracking-wider text-[#0B1F3B] sm:text-3xl">
              {submittedCode}
            </code>
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300 bg-white px-3 py-2 text-xs font-semibold text-[#0B1F3B] transition hover:bg-sky-100"
              aria-label="Salin kode aspirasi"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600" />
                  Tersalin
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-sky-700" />
                  Salin
                </>
              )}
            </button>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-600">
            Catat dan simpan kode ini untuk melihat perkembangan aspirasi Anda.{" "}
            <strong className="text-slate-800">
              Kode ini tidak dapat dipulihkan jika hilang.
            </strong>
          </p>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href={`/lacak?kode=${encodeURIComponent(submittedCode)}`}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B1F3B] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#13315c]"
          >
            <SearchCheck className="h-4 w-4 text-amber-400" />
            Lacak Aspirasi
          </Link>
          <button
            type="button"
            onClick={handleResetForm}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Kirim Aspirasi Lain
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10"
      noValidate
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
        <div>
          <h2 className="text-xl font-bold text-[#0B1F3B]">
            Formulir Aspirasi Anonim
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            Pengirim tercatat otomatis sebagai{" "}
            <span className="font-bold text-[#0B1F3B]">ANONIM</span>.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
          <Lock className="h-3.5 w-3.5" />
          Pengirim: ANONIM
        </span>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="space-y-6">
        {/* Opsional: Program Studi & Angkatan */}
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="study_program"
              className="block text-sm font-semibold text-slate-800"
            >
              Program Studi{" "}
              <span className="text-xs font-normal text-slate-500">
                (Opsional)
              </span>
            </label>
            <select
              id="study_program"
              value={studyProgram}
              onChange={(e) => setStudyProgram(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
            >
              <option value="">Tidak perlu disebutkan</option>
              {CAMPUS_CONFIG.studyPrograms.map((prodi) => (
                <option key={prodi} value={prodi}>
                  {prodi}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="generation"
              className="block text-sm font-semibold text-slate-800"
            >
              Angkatan{" "}
              <span className="text-xs font-normal text-slate-500">
                (Opsional)
              </span>
            </label>
            <select
              id="generation"
              value={generation}
              onChange={(e) => setGeneration(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
            >
              <option value="">Tidak perlu disebutkan</option>
              {CAMPUS_CONFIG.generations.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Wajib: Kategori & Jenis Aspirasi */}
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="category"
              className="block text-sm font-semibold text-slate-800"
            >
              Kategori Fasilitas <span className="text-rose-600">*</span>
            </label>
            <select
              id="category"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
            >
              <option value="">-- Pilih Kategori Fasilitas --</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="aspiration_type"
              className="block text-sm font-semibold text-slate-800"
            >
              Jenis Aspirasi <span className="text-rose-600">*</span>
            </label>
            <select
              id="aspiration_type"
              required
              value={aspirationType}
              onChange={(e) => setAspirationType(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
            >
              <option value="">-- Pilih Jenis Aspirasi --</option>
              {ASPIRATION_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Wajib: Lokasi Fasilitas */}
        <div>
          <label
            htmlFor="location"
            className="block text-sm font-semibold text-slate-800"
          >
            Lokasi Fasilitas <span className="text-rose-600">*</span>
          </label>
          <input
            id="location"
            type="text"
            required
            maxLength={120}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Contoh: Gedung Saintek Lantai 2, Ruang Kuliah R.204, atau Lab Informatika"
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
          />
        </div>

        {/* Wajib: Judul Aspirasi */}
        <div>
          <label
            htmlFor="title"
            className="block text-sm font-semibold text-slate-800"
          >
            Judul Aspirasi <span className="text-rose-600">*</span>
          </label>
          <input
            id="title"
            type="text"
            required
            maxLength={140}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ringkas pokok aspirasi Anda dalam satu kalimat jelas"
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
          />
        </div>

        {/* Wajib: Deskripsi Aspirasi */}
        <div>
          <label
            htmlFor="description"
            className="block text-sm font-semibold text-slate-800"
          >
            Deskripsi atau Penjelasan Aspirasi{" "}
            <span className="text-rose-600">*</span>
          </label>
          <textarea
            id="description"
            required
            rows={5}
            maxLength={2500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Jelaskan kondisi fasilitas, dampak bagi kegiatan belajar, dan saran perbaikan yang diharapkan secara santun dan objektif..."
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm leading-relaxed text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
          />
          <div className="mt-1 flex justify-between text-xs text-slate-400">
            <span>Minimal 15 karakter. Jangan mencantumkan data pribadi orang lain.</span>
            <span>{description.length}/2500</span>
          </div>
        </div>

        {/* Opsional: Upload Foto Bukti */}
        <div>
          <label
            htmlFor="evidence_image"
            className="block text-sm font-semibold text-slate-800"
          >
            Upload Foto Bukti{" "}
            <span className="text-xs font-normal text-slate-500">
              (Opsional &bull; JPG, JPEG, PNG &bull; Maks 5 MB)
            </span>
          </label>

          {!imagePreviewUrl ? (
            <label
              htmlFor="evidence_image"
              className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-6 py-8 text-center transition hover:border-sky-400 hover:bg-sky-50/40"
            >
              <ImagePlus className="h-8 w-8 text-sky-600" />
              <span className="mt-2 text-sm font-semibold text-[#0B1F3B]">
                Pilih atau unggah foto kondisi fasilitas
              </span>
              <span className="mt-1 text-xs text-slate-500">
                Metadata EXIF &amp; lokasi GPS foto otomatis dibersihkan oleh
                sistem demi privasi Anda.
              </span>
              <input
                id="evidence_image"
                type="file"
                accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                onChange={handleImageChange}
                className="sr-only"
              />
            </label>
          ) : (
            <div className="mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imagePreviewUrl}
                  alt="Pratinjau foto bukti fasilitas"
                  className="h-28 w-40 rounded-xl object-cover ring-1 ring-slate-200"
                />
                <div className="flex-1 space-y-1">
                  <p className="text-sm font-semibold text-[#0B1F3B]">
                    {imageFile?.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    Siap diunggah. Seluruh metadata EXIF/GPS akan dihapus saat
                    dikirim.
                  </p>
                  <button
                    type="button"
                    onClick={clearImage}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus Foto
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Submit */}
        <div className="flex flex-col items-stretch justify-between gap-4 border-t border-slate-100 pt-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              Tidak ada data identitas maupun alamat IP yang disimpan ke
              database.
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0B1F3B] px-7 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#13315c] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Mengirim Secara Anonim...
              </>
            ) : (
              <>
                <Send className="h-4 w-4 text-amber-400" />
                Kirim Aspirasi
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
