import { NextRequest, NextResponse } from "next/server";
import { aspirationRepository } from "@/lib/db/aspiration-repository";
import { checkRateLimit, deriveEphemeralClientKey } from "@/lib/security/rate-limit";
import {
  checkModerationRules,
  createAspirationSchema,
} from "@/lib/security/validation";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const search = sp.get("search") || undefined;
    const category = sp.get("category") || undefined;
    const status = sp.get("status") || undefined;
    const sort = sp.get("sort") === "oldest" ? "oldest" : "newest";

    const pageParam = Number.parseInt(sp.get("page") || "1", 10);
    const page = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;

    const result = await aspirationRepository.listPublicAspirations({
      search,
      category,
      status,
      sort,
      page,
    });

    return NextResponse.json({
      aspirations: result.items,
      total: result.total,
      page: result.page,
      hasMore: result.hasMore,
    });
  } catch (error) {
    console.error("Failed to list public aspirations:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar aspirasi mahasiswa." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const rateKey = deriveEphemeralClientKey(request.headers, "submit-aspiration");
  const rate = await checkRateLimit(rateKey, 6, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Batas pengiriman sementara tercapai. Demi mencegah spam, silakan coba lagi dalam ${rate.retryAfterSeconds} detik.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  try {
    const contentType = request.headers.get("content-type") || "";
    let rawPayload: Record<string, unknown> = {};
    let evidenceFile: File | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      rawPayload = {
        study_program: formData.get("study_program")?.toString() || null,
        generation: formData.get("generation")?.toString() || null,
        category: formData.get("category")?.toString() || "",
        location: formData.get("location")?.toString() || "",
        aspiration_type: formData.get("aspiration_type")?.toString() || "",
        title: formData.get("title")?.toString() || "",
        description: formData.get("description")?.toString() || "",
      };
      const fileEntry = formData.get("image");
      if (fileEntry instanceof File && fileEntry.size > 0) {
        evidenceFile = fileEntry;
      }
    } else {
      rawPayload = await request.json();
    }

    const parsed = createAspirationSchema.safeParse(rawPayload);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        { error: firstIssue?.message || "Data formulir belum lengkap atau tidak valid." },
        { status: 400 }
      );
    }

    const modCheck = checkModerationRules(
      `${parsed.data.title} ${parsed.data.description} ${parsed.data.location}`
    );
    if (!modCheck.ok) {
      return NextResponse.json({ error: modCheck.reason }, { status: 400 });
    }

    const categories = await aspirationRepository.listCategories(false);
    const matchedCategory = categories.find(
      (c) =>
        c.slug === parsed.data.category ||
        c.name.toLowerCase() === parsed.data.category.toLowerCase()
    );
    if (!matchedCategory) {
      return NextResponse.json(
        { error: "Kategori fasilitas yang dipilih tidak valid." },
        { status: 400 }
      );
    }

    const result = await aspirationRepository.createAspiration(
      {
        ...parsed.data,
        category: matchedCategory.slug,
      },
      evidenceFile
    );

    return NextResponse.json(
      {
        message: "Aspirasi berhasil dikirim secara anonim.",
        aspiration_code: result.aspiration_code,
        created_at: result.created_at,
      },
      { status: 201 }
    );
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Terjadi kesalahan saat mengirim aspirasi.";
    const status =
      message.includes("Format foto") ||
      message.includes("Ukuran foto") ||
      message.includes("File tidak dikenali")
        ? 400
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
