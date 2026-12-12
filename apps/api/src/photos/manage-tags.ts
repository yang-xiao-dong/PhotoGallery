import type { AppConfig } from "../config.js";
import { RequestError } from "../domain/request-error.js";
import { normalizeTags } from "../domain/tag.js";
import type { GalleryDatabase } from "../storage/database.js";
import { updatePhotoManifests } from "./manifest.js";

export type TagUpdateMode = "append" | "replace";

export async function updatePhotoTags(
  database: GalleryDatabase,
  config: AppConfig,
  photoIds: string[],
  rawTags: string[],
  mode: TagUpdateMode,
): Promise<string[]> {
  const tags = normalizeTags(rawTags);
  if (tags.length === 0) throw new RequestError("At least one tag is required.");
  if (mode !== "append" && mode !== "replace") throw new RequestError("Invalid tag update mode.");

  const insertTag = database.prepare("INSERT INTO tags (name) VALUES (?) ON CONFLICT(name) DO NOTHING");
  const clearTags = database.prepare("DELETE FROM photo_tags WHERE photo_id = ?");
  const linkTag = database.prepare(
    "INSERT INTO photo_tags (photo_id, tag_id) SELECT ?, id FROM tags WHERE name = ?",
  );

  updatePhotoManifests(database, config, photoIds, (manifest) => {
    manifest.tags = mode === "append" ? normalizeTags([...manifest.tags, ...tags]) : tags;
    clearTags.run(manifest.id);
    for (const tag of manifest.tags) {
      insertTag.run(tag);
      linkTag.run(manifest.id, tag);
    }
  });
  return tags;
}
