import {
  sanitizeResumeSlug,
  type ResumeData,
  type ResumeTemplateId,
} from "./resume-schema";

export interface SavedResumeRecord {
  id: string;
  user_id: string;
  slug: string;
  title: string;
  template_id: ResumeTemplateId;
  resume_json: string;
  is_public: number;
  view_count: number;
  updated_at: string;
  created_at: string;
}

export async function listUserResumes(
  db: D1Database,
  userId: string,
): Promise<SavedResumeRecord[]> {
  const res = await db
    .prepare(
      `SELECT * FROM resumes
       WHERE user_id = ?
       ORDER BY updated_at DESC`,
    )
    .bind(userId)
    .all<SavedResumeRecord>();

  return res.results ?? [];
}

export async function upsertUserResume(params: {
  db: D1Database;
  userId: string;
  id?: string | null;
  title: string;
  desiredSlug?: string;
  templateId: ResumeTemplateId;
  data: ResumeData;
  isPublic: boolean;
}): Promise<SavedResumeRecord> {
  const cleanTitle = params.title.trim() || params.data.fullName || "Untitled Resume";
  const baseSlug =
    sanitizeResumeSlug(params.desiredSlug || cleanTitle || "resume") || "resume";

  if (params.id) {
    const existing = await dbFirstOwned(params.db, params.id, params.userId);
    if (existing) {
      await params.db
        .prepare(
          `UPDATE resumes
           SET title = ?, template_id = ?, resume_json = ?, is_public = ?, updated_at = datetime('now')
           WHERE id = ? AND user_id = ?`,
        )
        .bind(
          cleanTitle,
          params.templateId,
          JSON.stringify(params.data),
          params.isPublic ? 1 : 0,
          params.id,
          params.userId,
        )
        .run();

      const updated = await dbFirstOwned(params.db, params.id, params.userId);
      if (updated) return updated;
    }
  }

  const id = crypto.randomUUID();
  const suffix = id.slice(0, 6);
  const slug = `${baseSlug}-${suffix}`;

  await params.db
    .prepare(
      `INSERT INTO resumes (id, user_id, slug, title, template_id, resume_json, is_public)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      params.userId,
      slug,
      cleanTitle,
      params.templateId,
      JSON.stringify(params.data),
      params.isPublic ? 1 : 0,
    )
    .run();

  const created = await dbFirstOwned(params.db, id, params.userId);
  if (!created) throw new Error("Failed to save resume.");
  return created;
}

async function dbFirstOwned(
  db: D1Database,
  id: string,
  userId: string,
): Promise<SavedResumeRecord | null> {
  return db
    .prepare("SELECT * FROM resumes WHERE id = ? AND user_id = ?")
    .bind(id, userId)
    .first<SavedResumeRecord>();
}

export async function findPublicResumeBySlug(
  db: D1Database,
  slug: string,
): Promise<SavedResumeRecord | null> {
  return db
    .prepare("SELECT * FROM resumes WHERE slug = ? AND is_public = 1")
    .bind(slug.trim().toLowerCase())
    .first<SavedResumeRecord>();
}

export async function incrementResumeView(db: D1Database, id: string) {
  await db
    .prepare("UPDATE resumes SET view_count = view_count + 1 WHERE id = ?")
    .bind(id)
    .run();
}

export async function deleteUserResume(
  db: D1Database,
  id: string,
  userId: string,
) {
  await db
    .prepare("DELETE FROM resumes WHERE id = ? AND user_id = ?")
    .bind(id, userId)
    .run();
}
