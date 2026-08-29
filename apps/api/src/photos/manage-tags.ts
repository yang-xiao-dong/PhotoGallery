import fs from "node:fs/promises";
import path from "node:path";
import type { AppConfig } from "../config.js";
import { normalizeTags } from "../domain/tag.js";
import type { GalleryDatabase } from "../storage/database.js";
import { updateManifest, type PhotoManifest } from "./manifest.js";

export type TagUpdateMode = "append" | "replace";

export async function updatePhotoTags(
  database: GalleryDatabase,
  config: AppConfig,
  photoIds: string[],
  rawTags: string[],
  mode: TagUpdateMode,
): Promise<string[]> {
  const tags = normalizeTags(rawTags);
  if (photoIds.length === 0) throw new Error("At least one photo id is required.");
  if (tags.length === 0) throw new Error("At least one tag is required.");

  const getPhoto = database.prepare("SELECT id, manifest_path FROM photos WHERE id = ?");
  const getTags = database.prepare(
    `SELECT t.name FROM tags t JOIN photo_tags pt ON pt.tag_id = t.id WHERE pt.photo_id = ? ORDER BY t.name`,
  );
  const records = photoIds.map((id) => {
    const row = getPhoto.get(id) as unknown as { id: string; manifest_path: string } | undefined;
    if (!row) throw new Error(`Unknown photo: ${id}`);
    const existingTags = (getTags.all(id) as unknown as { name: string }[]).map(({ name }) => name);
    return { ...row, tags: mode === "append" ? normalizeTags([...existingTags, ...tags]) : tags };
  });

  database.exec("BEGIN IMMEDIATE");
  try {
    const insertTag = database.prepare("INSERT INTO tags (name) VALUES (?) ON CONFLICT(name) DO NOTHING");
    const clearTags = database.prepare("DELETE FROM photo_tags WHERE photo_id = ?");
    const linkTag = database.prepare(
      "INSERT INTO photo_tags (photo_id, tag_id) SELECT ?, id FROM tags WHERE name = ?",
    );

    for (const record of records) {
      clearTags.run(record.id);
      for (const tag of record.tags) {
        insertTag.run(tag);
        linkTag.run(record.id, tag);
      }
    }
    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }

  for (const record of records) {
    const manifestPath = path.join(config.dataDir, record.manifest_path);
    const manifest = JSON.parse(await fs.readFile(manifestPath, "utf8")) as PhotoManifest;
    manifest.tags = record.tags;
    await updateManifest(manifestPath, manifest);
  }

  return tags;
}
