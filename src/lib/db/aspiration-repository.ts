import fs from "node:fs";
import path from "node:path";
import {
  ASPIRATION_STATUSES,
  ASPIRATION_TYPES,
  PUBLIC_VISIBLE_STATUSES,
} from "@/config/campus";
import { sqliteStore } from "@/lib/db/sqlite-store";
import {
  generateAspirationCode,
  normalizeAspirationCode,
} from "@/lib/security/code-generator";
import { sanitizeEvidenceImage } from "@/lib/security/image-sanitizer";
import { getSupabaseConfig, isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import type {
  AdminAspiration,
  AdminReportSummary,
  AspirationStats,
  AspirationStatus,
  AspirationStatusHistoryItem,
  AspirationType,
  FacilityCategory,
  PublicAspiration,
  TrackedAspiration,
} from "@/types/aspiration";

const PUBLIC_PAGE_SIZE = 12;

export function getDatabaseMode(): "supabase" | "local" {
  return isSupabaseConfigured() ? "supabase" : "local";
}

function toPublicAspiration(
  row: AdminAspiration,
  useEvidenceProxy = true
): PublicAspiration | null {
  if (
    !row.is_published ||
    !PUBLIC_VISIBLE_STATUSES.includes(row.status)
  ) {
    return null;
  }

  return {
    id: row.id,
    study_program: row.study_program,
    generation: row.generation,
    category: row.category,
    location: row.location,
    aspiration_type: row.aspiration_type,
    title: row.title,
    description: row.description,
    image_url:
      row.image_url && row.is_image_approved
        ? useEvidenceProxy
          ? `/api/evidence/${row.id}`
          : row.image_url
        : null,
    status: row.status as PublicAspiration["status"],
    admin_response: row.admin_response,
    created_at: row.created_at,
    updated_at: row.updated_at,
    sender_label: "ANONIM",
  };
}

export const aspirationRepository = {
  async listCategories(includeInactive = false): Promise<FacilityCategory[]> {
    if (!isSupabaseConfigured()) {
      return sqliteStore.listCategories(includeInactive);
    }

    const supabase = createSupabaseAdminClient();
    let query = supabase
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });

    if (!includeInactive) {
      query = query.eq("is_active", true);
    }

    const { data, error } = await query;
    if (error) throw new Error(`Gagal memuat kategori: ${error.message}`);
    return (data || []) as FacilityCategory[];
  },

  async upsertCategory(input: {
    id?: string;
    slug: string;
    name: string;
    description: string;
    items: string[];
    icon: string;
    sort_order: number;
    is_active: boolean;
  }): Promise<FacilityCategory> {
    if (!isSupabaseConfigured()) {
      return sqliteStore.upsertCategory(input);
    }

    const supabase = createSupabaseAdminClient();
    const payload = {
      ...(input.id ? { id: input.id } : {}),
      slug: input.slug,
      name: input.name,
      description: input.description,
      items: input.items,
      icon: input.icon,
      sort_order: input.sort_order,
      is_active: input.is_active,
    };

    const { data, error } = await supabase
      .from("categories")
      .upsert(payload, { onConflict: "slug" })
      .select("*")
      .single();

    if (error) throw new Error(`Gagal menyimpan kategori: ${error.message}`);
    return data as FacilityCategory;
  },

  async deleteCategory(id: string): Promise<boolean> {
    if (!isSupabaseConfigured()) {
      return sqliteStore.deleteCategory(id);
    }
    const supabase = createSupabaseAdminClient();
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) throw new Error(`Gagal menghapus kategori: ${error.message}`);
    return true;
  },

  async createAspiration(
    input: {
      study_program: string | null;
      generation: string | null;
      category: string;
      location: string;
      aspiration_type: AspirationType;
      title: string;
      description: string;
    },
    evidenceFile?: File | null
  ): Promise<{ aspiration_code: string; created_at: string }> {
    let storedImageKey: string | null = null;

    if (evidenceFile && evidenceFile.size > 0) {
      const clean = await sanitizeEvidenceImage(evidenceFile);
      if (!isSupabaseConfigured()) {
        const filePath = path.join(sqliteStore.getUploadDir(), clean.filename);
        fs.writeFileSync(filePath, clean.buffer);
        storedImageKey = clean.filename;
      } else {
        const supabase = createSupabaseAdminClient();
        const { bucket } = getSupabaseConfig();
        const objectPath = `evidence/${clean.filename}`;
        const { error: uploadError } = await supabase.storage
          .from(bucket)
          .upload(objectPath, clean.buffer, {
            contentType: clean.mimeType,
            upsert: false,
          });
        if (uploadError) {
          throw new Error(`Gagal mengunggah foto bukti: ${uploadError.message}`);
        }
        storedImageKey = objectPath;
      }
    }

    // Generate kode unik kriptografis dengan percobaan ulang bila terjadi tabrakan langka
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = generateAspirationCode();

      if (!isSupabaseConfigured()) {
        const existing = sqliteStore.findByCode(code);
        if (existing) continue;
        const created = sqliteStore.insertAspiration({
          ...input,
          aspiration_code: code,
          image_url: storedImageKey,
        });
        return {
          aspiration_code: created.aspiration_code,
          created_at: created.created_at,
        };
      }

      const supabase = createSupabaseAdminClient();
      const { data: inserted, error: insertError } = await supabase
        .from("aspirations")
        .insert({
          aspiration_code: code,
          study_program: input.study_program,
          generation: input.generation,
          category: input.category,
          location: input.location,
          aspiration_type: input.aspiration_type,
          title: input.title,
          description: input.description,
          image_url: storedImageKey,
          is_image_approved: false,
          status: "Menunggu Verifikasi",
          is_published: false,
        })
        .select("id, aspiration_code, created_at")
        .single();

      if (insertError) {
        if (insertError.code === "23505") continue; // unique violation, retry code
        throw new Error(`Gagal menyimpan aspirasi: ${insertError.message}`);
      }

      await supabase.from("aspiration_status_history").insert({
        aspiration_id: inserted.id,
        status: "Menunggu Verifikasi",
        note: "Aspirasi diterima secara anonim dan menunggu proses verifikasi moderasi.",
      });

      return {
        aspiration_code: inserted.aspiration_code,
        created_at: inserted.created_at,
      };
    }

    throw new Error("Gagal membuat kode unik aspirasi. Silakan coba lagi.");
  },

  async trackAspirationByCode(rawCode: string): Promise<TrackedAspiration | null> {
    const code = normalizeAspirationCode(rawCode);

    if (!isSupabaseConfigured()) {
      const found = sqliteStore.findByCode(code);
      if (!found) return null;
      return {
        aspiration_code: found.aspiration_code,
        title: found.title,
        category: found.category,
        location: found.location,
        aspiration_type: found.aspiration_type,
        status: found.status,
        admin_response: found.admin_response,
        created_at: found.created_at,
        updated_at: found.updated_at,
        history: found.history,
      };
    }

    const supabase = createSupabaseAdminClient();
    const { data: row, error } = await supabase
      .from("aspirations")
      .select(
        "id, aspiration_code, title, category, location, aspiration_type, status, admin_response, created_at, updated_at"
      )
      .eq("aspiration_code", code)
      .maybeSingle();

    if (error) throw new Error(`Gagal melacak aspirasi: ${error.message}`);
    if (!row) return null;

    const { data: history } = await supabase
      .from("aspiration_status_history")
      .select("id, aspiration_id, status, note, created_at")
      .eq("aspiration_id", row.id)
      .order("created_at", { ascending: true });

    return {
      aspiration_code: row.aspiration_code,
      title: row.title,
      category: row.category,
      location: row.location,
      aspiration_type: row.aspiration_type as AspirationType,
      status: row.status as AspirationStatus,
      admin_response: row.admin_response,
      created_at: row.created_at,
      updated_at: row.updated_at,
      history: (history || []) as AspirationStatusHistoryItem[],
    };
  },

  async getPublicStats(): Promise<AspirationStats> {
    let rows: Pick<AdminAspiration, "status" | "is_published">[] = [];

    if (!isSupabaseConfigured()) {
      rows = sqliteStore.listAllAspirations();
    } else {
      const supabase = createSupabaseAdminClient();
      const { data, error } = await supabase
        .from("aspirations")
        .select("status, is_published");
      if (error) throw new Error(`Gagal memuat statistik: ${error.message}`);
      rows = (data || []) as Pick<AdminAspiration, "status" | "is_published">[];
    }

    return {
      total: rows.length,
      pending: rows.filter((r) => r.status === "Menunggu Verifikasi").length,
      verified: rows.filter((r) => r.status === "Terverifikasi").length,
      inProgress: rows.filter((r) => r.status === "Sedang Ditindaklanjuti").length,
      resolved: rows.filter((r) => r.status === "Selesai").length,
      rejected: rows.filter((r) => r.status === "Ditolak").length,
      published: rows.filter(
        (r) => r.is_published && PUBLIC_VISIBLE_STATUSES.includes(r.status)
      ).length,
    };
  },

  async listPublicAspirations(filters?: {
    search?: string;
    category?: string;
    status?: string;
    sort?: "newest" | "oldest";
    page?: number;
    pageSize?: number;
  }): Promise<{
    items: PublicAspiration[];
    total: number;
    page: number;
    pageSize: number;
    hasMore: boolean;
  }> {
    let all: AdminAspiration[] = [];

    if (!isSupabaseConfigured()) {
      all = sqliteStore.listAllAspirations();
    } else {
      const supabase = createSupabaseAdminClient();
      const { data, error } = await supabase
        .from("aspirations")
        .select(
          "id, study_program, generation, category, location, aspiration_type, title, description, image_url, is_image_approved, status, admin_response, is_published, created_at, updated_at"
        )
        .eq("is_published", true)
        .in("status", PUBLIC_VISIBLE_STATUSES)
        .order("created_at", { ascending: filters?.sort === "oldest" });
      if (error) throw new Error(`Gagal memuat daftar aspirasi: ${error.message}`);
      all = ((data || []) as Omit<AdminAspiration, "aspiration_code">[]).map(
        (item) => ({ ...item, aspiration_code: "" })
      );
    }

    let publicItems = all
      .map((item) => toPublicAspiration(item, true))
      .filter((item): item is PublicAspiration => item !== null);

    if (filters?.category && filters.category !== "all") {
      publicItems = publicItems.filter((item) => item.category === filters.category);
    }

    if (filters?.status && filters.status !== "all") {
      publicItems = publicItems.filter((item) => item.status === filters.status);
    }

    if (filters?.search?.trim()) {
      const q = filters.search.trim().toLowerCase();
      publicItems = publicItems.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.location.toLowerCase().includes(q)
      );
    }

    publicItems.sort((a, b) => {
      const diff =
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      return filters?.sort === "oldest" ? -diff : diff;
    });

    const pageSize = Math.min(Math.max(filters?.pageSize ?? PUBLIC_PAGE_SIZE, 1), 50);
    const page = Math.max(filters?.page ?? 1, 1);
    const total = publicItems.length;
    const start = (page - 1) * pageSize;

    return {
      items: publicItems.slice(start, start + pageSize),
      total,
      page,
      pageSize,
      hasMore: start + pageSize < total,
    };
  },

  async getPublicAspirationDetail(id: string): Promise<{
    aspiration: PublicAspiration;
    history: AspirationStatusHistoryItem[];
  } | null> {
    if (!isSupabaseConfigured()) {
      const found = sqliteStore.findById(id);
      if (!found) return null;
      const pub = toPublicAspiration(found, true);
      if (!pub) return null;
      return { aspiration: pub, history: found.history };
    }

    const supabase = createSupabaseAdminClient();
    const { data: row, error } = await supabase
      .from("aspirations")
      .select(
        "id, study_program, generation, category, location, aspiration_type, title, description, image_url, is_image_approved, status, admin_response, is_published, created_at, updated_at"
      )
      .eq("id", id)
      .maybeSingle();

    if (error) throw new Error(`Gagal memuat detail aspirasi: ${error.message}`);
    if (!row) return null;

    const pub = toPublicAspiration(
      { ...(row as Omit<AdminAspiration, "aspiration_code">), aspiration_code: "" },
      true
    );
    if (!pub) return null;

    const { data: history } = await supabase
      .from("aspiration_status_history")
      .select("id, aspiration_id, status, note, created_at")
      .eq("aspiration_id", id)
      .order("created_at", { ascending: true });

    return {
      aspiration: pub,
      history: (history || []) as AspirationStatusHistoryItem[],
    };
  },

  async listAdminAspirations(filters?: {
    search?: string;
    category?: string;
    status?: string;
  }): Promise<AdminAspiration[]> {
    let rows: AdminAspiration[] = [];

    if (!isSupabaseConfigured()) {
      rows = sqliteStore.listAllAspirations();
    } else {
      const supabase = createSupabaseAdminClient();
      const { data, error } = await supabase
        .from("aspirations")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw new Error(`Gagal memuat data admin: ${error.message}`);
      rows = (data || []) as AdminAspiration[];
    }

    let filtered = rows.map((row) => ({
      ...row,
      image_url: row.image_url ? `/api/evidence/${row.id}` : null,
    }));

    if (filters?.category && filters.category !== "all") {
      filtered = filtered.filter((r) => r.category === filters.category);
    }

    if (filters?.status && filters.status !== "all") {
      filtered = filtered.filter((r) => r.status === filters.status);
    }

    if (filters?.search?.trim()) {
      const q = filters.search.trim().toLowerCase();
      filtered = filtered.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.aspiration_code.toLowerCase().includes(q) ||
          r.location.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q)
      );
    }

    return filtered;
  },

  async getAdminAspirationDetail(id: string): Promise<AdminAspiration | null> {
    if (!isSupabaseConfigured()) {
      const found = sqliteStore.findById(id);
      if (!found) return null;
      return {
        ...found,
        image_url: found.image_url ? `/api/evidence/${found.id}` : null,
      };
    }

    const supabase = createSupabaseAdminClient();
    const { data: row, error } = await supabase
      .from("aspirations")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) throw new Error(`Gagal memuat detail: ${error.message}`);
    if (!row) return null;

    const { data: history } = await supabase
      .from("aspiration_status_history")
      .select("*")
      .eq("aspiration_id", id)
      .order("created_at", { ascending: true });

    return {
      ...(row as AdminAspiration),
      image_url: row.image_url ? `/api/evidence/${row.id}` : null,
      history: (history || []) as AspirationStatusHistoryItem[],
    };
  },

  async updateAdminAspiration(
    id: string,
    patch: {
      status: AspirationStatus;
      admin_response: string | null;
      is_published?: boolean;
      is_image_approved?: boolean;
      history_note?: string | null;
    }
  ): Promise<AdminAspiration | null> {
    if (!isSupabaseConfigured()) {
      const updated = sqliteStore.updateAspiration(id, patch);
      if (!updated) return null;
      return {
        ...updated,
        image_url: updated.image_url ? `/api/evidence/${updated.id}` : null,
      };
    }

    const supabase = createSupabaseAdminClient();
    const { data: existing, error: fetchError } = await supabase
      .from("aspirations")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (fetchError) throw new Error(fetchError.message);
    if (!existing) return null;

    const nextPublished =
      typeof patch.is_published === "boolean"
        ? patch.is_published
        : patch.status === "Menunggu Verifikasi" || patch.status === "Ditolak"
          ? false
          : Boolean(existing.is_published);

    const nextImageApproved =
      typeof patch.is_image_approved === "boolean"
        ? patch.is_image_approved
        : Boolean(existing.is_image_approved);

    const { data: updated, error: updateError } = await supabase
      .from("aspirations")
      .update({
        status: patch.status,
        admin_response: patch.admin_response,
        is_published: nextPublished,
        is_image_approved: nextImageApproved,
      })
      .eq("id", id)
      .select("*")
      .single();

    if (updateError) throw new Error(`Gagal memperbarui aspirasi: ${updateError.message}`);

    const shouldRecordHistory =
      existing.status !== patch.status ||
      Boolean(patch.history_note) ||
      (patch.admin_response && patch.admin_response !== existing.admin_response);

    if (shouldRecordHistory) {
      await supabase.from("aspiration_status_history").insert({
        aspiration_id: id,
        status: patch.status,
        note:
          patch.history_note ||
          patch.admin_response ||
          `Status diperbarui menjadi ${patch.status}.`,
      });
    }

    return {
      ...(updated as AdminAspiration),
      image_url: updated.image_url ? `/api/evidence/${updated.id}` : null,
    };
  },

  async deleteAdminAspiration(id: string): Promise<boolean> {
    if (!isSupabaseConfigured()) {
      const res = sqliteStore.deleteAspiration(id);
      if (res.imagePath) {
        const target = path.join(sqliteStore.getUploadDir(), res.imagePath);
        if (fs.existsSync(target)) {
          fs.unlinkSync(target);
        }
      }
      return res.deleted;
    }

    const supabase = createSupabaseAdminClient();
    const { data: existing } = await supabase
      .from("aspirations")
      .select("image_url")
      .eq("id", id)
      .maybeSingle();

    if (!existing) return false;

    if (existing.image_url) {
      const { bucket } = getSupabaseConfig();
      await supabase.storage.from(bucket).remove([existing.image_url]);
    }

    const { error } = await supabase.from("aspirations").delete().eq("id", id);
    if (error) throw new Error(`Gagal menghapus aspirasi: ${error.message}`);
    return true;
  },

  async getAdminReportSummary(): Promise<AdminReportSummary> {
    const [categories, rows] = await Promise.all([
      this.listCategories(true),
      this.listAdminAspirations(),
    ]);

    const categoryMap = new Map(categories.map((c) => [c.slug, c.name]));

    const stats: AspirationStats = {
      total: rows.length,
      pending: rows.filter((r) => r.status === "Menunggu Verifikasi").length,
      verified: rows.filter((r) => r.status === "Terverifikasi").length,
      inProgress: rows.filter((r) => r.status === "Sedang Ditindaklanjuti").length,
      resolved: rows.filter((r) => r.status === "Selesai").length,
      rejected: rows.filter((r) => r.status === "Ditolak").length,
      published: rows.filter(
        (r) => r.is_published && PUBLIC_VISIBLE_STATUSES.includes(r.status)
      ).length,
    };

    const byCategoryCounts = new Map<string, number>();
    for (const cat of categories) {
      byCategoryCounts.set(cat.slug, 0);
    }
    for (const row of rows) {
      byCategoryCounts.set(
        row.category,
        (byCategoryCounts.get(row.category) || 0) + 1
      );
    }
    const byCategory = Array.from(byCategoryCounts.entries())
      .map(([category, count]) => ({
        category,
        categoryName: categoryMap.get(category) || category,
        count,
      }))
      .sort((a, b) => b.count - a.count);

    const byStatus = ASPIRATION_STATUSES.map((status) => ({
      status,
      count: rows.filter((r) => r.status === status).length,
    }));

    const byType = ASPIRATION_TYPES.map((type) => ({
      type,
      count: rows.filter((r) => r.aspiration_type === type).length,
    }));

    // Tren bulanan berdasarkan tanggal masuk (YYYY-MM)
    const trendMap = new Map<string, number>();
    for (const row of rows) {
      const date = new Date(row.created_at);
      if (Number.isNaN(date.getTime())) continue;
      const period = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
        2,
        "0"
      )}`;
      trendMap.set(period, (trendMap.get(period) || 0) + 1);
    }
    const trends = Array.from(trendMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([period, count]) => ({ period, count }));

    // Lokasi fasilitas yang paling sering dilaporkan
    const locationMap = new Map<
      string,
      { location: string; categoryName: string; count: number }
    >();
    for (const row of rows) {
      if (row.status === "Ditolak") continue;
      const key = `${row.location.toLowerCase()}::${row.category}`;
      const existing = locationMap.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        locationMap.set(key, {
          location: row.location,
          categoryName: categoryMap.get(row.category) || row.category,
          count: 1,
        });
      }
    }
    const topReportedLocations = Array.from(locationMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    // Rekomendasi perbaikan otomatis berbasis data masuk
    const recommendations = byCategory
      .filter((c) => c.count > 0)
      .map((c) => {
        const related = rows.filter(
          (r) => r.category === c.category && r.status !== "Ditolak"
        );
        const unresolvedCount = related.filter((r) => r.status !== "Selesai").length;
        let recommendation =
          "Pertahankan pemantauan berkala dan dokumentasikan hasil tindak lanjut.";
        if (unresolvedCount >= 5) {
          recommendation = `Prioritas tinggi: terdapat ${unresolvedCount} aspirasi aktif pada kategori ${c.categoryName}. Disarankan audit sarana langsung dan penjadwalan perbaikan segera.`;
        } else if (unresolvedCount >= 2) {
          recommendation = `Perlu perhatian: ${unresolvedCount} laporan belum selesai pada ${c.categoryName}. Koordinasikan dengan unit sarana prasarana fakultas.`;
        } else if (related.length > 0 && unresolvedCount === 0) {
          recommendation = `Seluruh laporan pada kategori ${c.categoryName} telah terselesaikan. Lakukan evaluasi berkala untuk menjaga mutu fasilitas.`;
        }
        return {
          categoryName: c.categoryName,
          totalReports: related.length,
          unresolvedCount,
          recommendation,
        };
      })
      .filter((r) => r.totalReports > 0);

    return {
      stats,
      byCategory,
      byStatus,
      byType,
      trends,
      topReportedLocations,
      recommendations,
    };
  },

  async getEvidenceImageBytes(
    aspirationId: string,
    isAdmin: boolean
  ): Promise<{ buffer: Buffer; mimeType: string } | null> {
    let record: AdminAspiration | null = null;

    if (!isSupabaseConfigured()) {
      record = sqliteStore.findById(aspirationId);
    } else {
      const supabase = createSupabaseAdminClient();
      const { data } = await supabase
        .from("aspirations")
        .select("*")
        .eq("id", aspirationId)
        .maybeSingle();
      record = (data as AdminAspiration | null) || null;
    }

    if (!record || !record.image_url) return null;

    const publicAllowed =
      record.is_published &&
      record.is_image_approved &&
      PUBLIC_VISIBLE_STATUSES.includes(record.status);

    if (!isAdmin && !publicAllowed) {
      return null;
    }

    const ext = path.extname(record.image_url).toLowerCase();
    const mimeType = ext === ".png" ? "image/png" : "image/jpeg";

    if (!isSupabaseConfigured()) {
      const safeName = path.basename(record.image_url);
      const filePath = path.join(sqliteStore.getUploadDir(), safeName);
      if (!fs.existsSync(filePath)) return null;
      return {
        buffer: fs.readFileSync(filePath),
        mimeType,
      };
    }

    const supabase = createSupabaseAdminClient();
    const { bucket } = getSupabaseConfig();
    const { data, error } = await supabase.storage
      .from(bucket)
      .download(record.image_url);
    if (error || !data) return null;
    return {
      buffer: Buffer.from(await data.arrayBuffer()),
      mimeType,
    };
  },
};
