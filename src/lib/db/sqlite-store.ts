import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DEFAULT_CATEGORIES } from "@/config/campus";
import type {
  AdminAspiration,
  AspirationStatus,
  AspirationStatusHistoryItem,
  AspirationType,
  FacilityCategory,
} from "@/types/aspiration";

const DATA_DIR = path.join(process.cwd(), "data");
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const DB_PATH = path.join(DATA_DIR, "suara-saintek.db");

type SQLiteDatabase = {
  exec: (sql: string) => void;
  prepare: (sql: string) => {
    run: (...params: unknown[]) => { changes: number };
    get: (...params: unknown[]) => Record<string, unknown> | undefined;
    all: (...params: unknown[]) => Record<string, unknown>[];
  };
};

const globalForSqlite = globalThis as unknown as {
  __suaraSaintekDb?: SQLiteDatabase;
};

function openDatabase(): SQLiteDatabase {
  if (globalForSqlite.__suaraSaintekDb) {
    return globalForSqlite.__suaraSaintekDb;
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });

  const sqliteModule = (
    process as unknown as {
      getBuiltinModule?: (id: string) => {
        DatabaseSync: new (filename: string) => SQLiteDatabase;
      };
    }
  ).getBuiltinModule?.("node:sqlite");

  if (!sqliteModule?.DatabaseSync) {
    throw new Error("Node.js v22+ node:sqlite tidak tersedia.");
  }

  const db = new sqliteModule.DatabaseSync(DB_PATH);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      items_json TEXT NOT NULL DEFAULT '[]',
      icon TEXT NOT NULL DEFAULT 'layers',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS aspirations (
      id TEXT PRIMARY KEY,
      aspiration_code TEXT NOT NULL UNIQUE,
      study_program TEXT NULL,
      generation TEXT NULL,
      category TEXT NOT NULL,
      location TEXT NOT NULL,
      aspiration_type TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      image_url TEXT NULL,
      is_image_approved INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Menunggu Verifikasi',
      admin_response TEXT NULL,
      is_published INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_local_asp_code ON aspirations(aspiration_code);
    CREATE INDEX IF NOT EXISTS idx_local_asp_status ON aspirations(status);
    CREATE INDEX IF NOT EXISTS idx_local_asp_published ON aspirations(is_published, created_at);

    CREATE TABLE IF NOT EXISTS rate_limits (
      key TEXT PRIMARY KEY,
      count INTEGER NOT NULL,
      reset_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS aspiration_status_history (
      id TEXT PRIMARY KEY,
      aspiration_id TEXT NOT NULL,
      status TEXT NOT NULL,
      note TEXT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (aspiration_id) REFERENCES aspirations(id) ON DELETE CASCADE
    );
  `);

  // Seed kategori fasilitas standar jika tabel masih kosong
  const countRow = db.prepare("SELECT COUNT(*) as total FROM categories").get();
  if (Number(countRow?.total ?? 0) === 0) {
    const now = new Date().toISOString();
    const insert = db.prepare(`
      INSERT INTO categories (id, slug, name, description, items_json, icon, sort_order, is_active, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `);
    for (const cat of DEFAULT_CATEGORIES) {
      insert.run(
        crypto.randomUUID(),
        cat.slug,
        cat.name,
        cat.description,
        JSON.stringify(cat.items),
        cat.icon,
        cat.sort_order,
        now,
        now
      );
    }
  }

  globalForSqlite.__suaraSaintekDb = db;
  return db;
}

function mapCategoryRow(row: Record<string, unknown>): FacilityCategory {
  let items: string[] = [];
  try {
    items = JSON.parse(String(row.items_json || "[]"));
  } catch {
    items = [];
  }
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    description: String(row.description || ""),
    items,
    icon: String(row.icon || "layers"),
    sort_order: Number(row.sort_order || 0),
    is_active: Boolean(row.is_active),
  };
}

function mapAspirationRow(row: Record<string, unknown>): AdminAspiration {
  return {
    id: String(row.id),
    aspiration_code: String(row.aspiration_code),
    study_program: row.study_program ? String(row.study_program) : null,
    generation: row.generation ? String(row.generation) : null,
    category: String(row.category),
    location: String(row.location),
    aspiration_type: String(row.aspiration_type) as AspirationType,
    title: String(row.title),
    description: String(row.description),
    image_url: row.image_url ? String(row.image_url) : null,
    is_image_approved: Boolean(row.is_image_approved),
    status: String(row.status) as AspirationStatus,
    admin_response: row.admin_response ? String(row.admin_response) : null,
    is_published: Boolean(row.is_published),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function mapHistoryRow(row: Record<string, unknown>): AspirationStatusHistoryItem {
  return {
    id: String(row.id),
    aspiration_id: String(row.aspiration_id),
    status: String(row.status) as AspirationStatus,
    note: row.note ? String(row.note) : null,
    created_at: String(row.created_at),
  };
}

export const sqliteStore = {
  /**
   * Hitung satu percobaan pada kunci rate limit (kunci berupa hash, bukan IP).
   * Tersimpan di database sehingga tidak hilang saat server restart.
   */
  hitRateLimit(
    key: string,
    limit: number,
    windowMs: number
  ): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
    const db = openDatabase();
    const now = Date.now();

    db.prepare("DELETE FROM rate_limits WHERE reset_at < ?").run(now);

    const row = db
      .prepare("SELECT count, reset_at FROM rate_limits WHERE key = ?")
      .get(key);

    if (!row || Number(row.reset_at) <= now) {
      db.prepare(
        "INSERT OR REPLACE INTO rate_limits (key, count, reset_at) VALUES (?, 1, ?)"
      ).run(key, now + windowMs);
      return {
        allowed: true,
        remaining: Math.max(0, limit - 1),
        retryAfterSeconds: Math.ceil(windowMs / 1000),
      };
    }

    const resetAt = Number(row.reset_at);
    const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - now) / 1000));
    const nextCount = Number(row.count) + 1;
    db.prepare("UPDATE rate_limits SET count = ? WHERE key = ?").run(nextCount, key);

    return {
      allowed: nextCount <= limit,
      remaining: Math.max(0, limit - nextCount),
      retryAfterSeconds,
    };
  },

  getUploadDir() {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    return UPLOAD_DIR;
  },

  listCategories(includeInactive = false): FacilityCategory[] {
    const db = openDatabase();
    const rows = includeInactive
      ? db.prepare("SELECT * FROM categories ORDER BY sort_order ASC, name ASC").all()
      : db
          .prepare(
            "SELECT * FROM categories WHERE is_active = 1 ORDER BY sort_order ASC, name ASC"
          )
          .all();
    return rows.map(mapCategoryRow);
  },

  upsertCategory(input: {
    id?: string;
    slug: string;
    name: string;
    description: string;
    items: string[];
    icon: string;
    sort_order: number;
    is_active: boolean;
  }): FacilityCategory {
    const db = openDatabase();
    const now = new Date().toISOString();
    const id = input.id || crypto.randomUUID();
    const existing = db.prepare("SELECT id FROM categories WHERE id = ? OR slug = ?").get(id, input.slug);

    if (existing) {
      db.prepare(`
        UPDATE categories
        SET slug = ?, name = ?, description = ?, items_json = ?, icon = ?, sort_order = ?, is_active = ?, updated_at = ?
        WHERE id = ?
      `).run(
        input.slug,
        input.name,
        input.description,
        JSON.stringify(input.items),
        input.icon,
        input.sort_order,
        input.is_active ? 1 : 0,
        now,
        String(existing.id)
      );
      const updated = db.prepare("SELECT * FROM categories WHERE id = ?").get(String(existing.id))!;
      return mapCategoryRow(updated);
    }

    db.prepare(`
      INSERT INTO categories (id, slug, name, description, items_json, icon, sort_order, is_active, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      input.slug,
      input.name,
      input.description,
      JSON.stringify(input.items),
      input.icon,
      input.sort_order,
      input.is_active ? 1 : 0,
      now,
      now
    );
    const created = db.prepare("SELECT * FROM categories WHERE id = ?").get(id)!;
    return mapCategoryRow(created);
  },

  deleteCategory(id: string): boolean {
    const db = openDatabase();
    const res = db.prepare("DELETE FROM categories WHERE id = ?").run(id);
    return res.changes > 0;
  },

  insertAspiration(input: {
    aspiration_code: string;
    study_program: string | null;
    generation: string | null;
    category: string;
    location: string;
    aspiration_type: AspirationType;
    title: string;
    description: string;
    image_url: string | null;
  }): AdminAspiration {
    const db = openDatabase();
    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO aspirations (
        id, aspiration_code, study_program, generation, category, location,
        aspiration_type, title, description, image_url, is_image_approved,
        status, admin_response, is_published, created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'Menunggu Verifikasi', NULL, 0, ?, ?)
    `).run(
      id,
      input.aspiration_code,
      input.study_program,
      input.generation,
      input.category,
      input.location,
      input.aspiration_type,
      input.title,
      input.description,
      input.image_url,
      now,
      now
    );

    db.prepare(`
      INSERT INTO aspiration_status_history (id, aspiration_id, status, note, created_at)
      VALUES (?, ?, 'Menunggu Verifikasi', ?, ?)
    `).run(
      crypto.randomUUID(),
      id,
      "Aspirasi diterima secara anonim dan menunggu proses verifikasi moderasi.",
      now
    );

    const row = db.prepare("SELECT * FROM aspirations WHERE id = ?").get(id)!;
    return mapAspirationRow(row);
  },

  findByCode(code: string): (AdminAspiration & { history: AspirationStatusHistoryItem[] }) | null {
    const db = openDatabase();
    const row = db
      .prepare("SELECT * FROM aspirations WHERE aspiration_code = ?")
      .get(code);
    if (!row) return null;
    const mapped = mapAspirationRow(row);
    const historyRows = db
      .prepare(
        "SELECT * FROM aspiration_status_history WHERE aspiration_id = ? ORDER BY created_at ASC"
      )
      .all(mapped.id);
    return {
      ...mapped,
      history: historyRows.map(mapHistoryRow),
    };
  },

  findById(id: string): (AdminAspiration & { history: AspirationStatusHistoryItem[] }) | null {
    const db = openDatabase();
    const row = db.prepare("SELECT * FROM aspirations WHERE id = ?").get(id);
    if (!row) return null;
    const mapped = mapAspirationRow(row);
    const historyRows = db
      .prepare(
        "SELECT * FROM aspiration_status_history WHERE aspiration_id = ? ORDER BY created_at ASC"
      )
      .all(mapped.id);
    return {
      ...mapped,
      history: historyRows.map(mapHistoryRow),
    };
  },

  listAllAspirations(): AdminAspiration[] {
    const db = openDatabase();
    const rows = db
      .prepare("SELECT * FROM aspirations ORDER BY created_at DESC")
      .all();
    return rows.map(mapAspirationRow);
  },

  updateAspiration(
    id: string,
    patch: {
      status: AspirationStatus;
      admin_response: string | null;
      is_published?: boolean;
      is_image_approved?: boolean;
      history_note?: string | null;
    }
  ): AdminAspiration | null {
    const db = openDatabase();
    const existingRow = db.prepare("SELECT * FROM aspirations WHERE id = ?").get(id);
    if (!existingRow) return null;
    const existing = mapAspirationRow(existingRow);

    const now = new Date().toISOString();
    const nextPublished =
      typeof patch.is_published === "boolean"
        ? patch.is_published
        : patch.status === "Menunggu Verifikasi" || patch.status === "Ditolak"
          ? false
          : existing.is_published;

    const nextImageApproved =
      typeof patch.is_image_approved === "boolean"
        ? patch.is_image_approved
        : existing.is_image_approved;

    db.prepare(`
      UPDATE aspirations
      SET status = ?, admin_response = ?, is_published = ?, is_image_approved = ?, updated_at = ?
      WHERE id = ?
    `).run(
      patch.status,
      patch.admin_response,
      nextPublished ? 1 : 0,
      nextImageApproved ? 1 : 0,
      now,
      id
    );

    const shouldRecordHistory =
      existing.status !== patch.status ||
      Boolean(patch.history_note) ||
      (patch.admin_response && patch.admin_response !== existing.admin_response);

    if (shouldRecordHistory) {
      db.prepare(`
        INSERT INTO aspiration_status_history (id, aspiration_id, status, note, created_at)
        VALUES (?, ?, ?, ?, ?)
      `).run(
        crypto.randomUUID(),
        id,
        patch.status,
        patch.history_note || patch.admin_response || `Status diperbarui menjadi ${patch.status}.`,
        now
      );
    }

    const updated = db.prepare("SELECT * FROM aspirations WHERE id = ?").get(id)!;
    return mapAspirationRow(updated);
  },

  deleteAspiration(id: string): { deleted: boolean; imagePath: string | null } {
    const db = openDatabase();
    const existing = db.prepare("SELECT image_url FROM aspirations WHERE id = ?").get(id);
    if (!existing) return { deleted: false, imagePath: null };
    const imagePath = existing.image_url ? String(existing.image_url) : null;
    const res = db.prepare("DELETE FROM aspirations WHERE id = ?").run(id);
    return { deleted: res.changes > 0, imagePath };
  },
};
