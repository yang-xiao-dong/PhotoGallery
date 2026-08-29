import type { PublicPhoto } from "../domain/photo.js";
import type { GalleryDatabase } from "../storage/database.js";
import { normalizeTag } from "../domain/tag.js";

interface PublicPhotoRow {
  id: string;
  original_path: string;
  manifest_path: string;
  captured_at: string | null;
  width: number;
  height: number;
  rotation: number;
  status: "published";
  created_at: string;
}

export function findPublishedPhotosByTag(database: GalleryDatabase, tagValue: string): PublicPhoto[] {
  const tag = normalizeTag(tagValue);
  const rows = database.prepare(
    `SELECT p.*
     FROM photos p
     JOIN photo_tags pt ON pt.photo_id = p.id
     JOIN tags t ON t.id = pt.tag_id
     WHERE p.status = 'published' AND t.name = ?
     ORDER BY COALESCE(p.captured_at, p.created_at) DESC`,
  ).all(tag) as unknown as PublicPhotoRow[];

  const getTags = database.prepare(
    `SELECT t.name
     FROM tags t
     JOIN photo_tags pt ON pt.tag_id = t.id
     WHERE pt.photo_id = ?
     ORDER BY t.name`,
  );
  const getVariants = database.prepare(
    "SELECT kind, path FROM photo_variants WHERE photo_id = ?",
  );

  return rows.map((row) => ({
    id: row.id,
    originalPath: row.original_path,
    manifestPath: row.manifest_path,
    capturedAt: row.captured_at,
    width: row.width,
    height: row.height,
    rotation: row.rotation,
    status: row.status,
    createdAt: row.created_at,
    tags: (getTags.all(row.id) as unknown as { name: string }[]).map(({ name }) => name),
    variants: Object.fromEntries(
      (getVariants.all(row.id) as unknown as { kind: string; path: string }[]).map(({ kind, path }) => [kind, path]),
    ) as PublicPhoto["variants"],
  }));
}

export function findManagedPhotos(database: GalleryDatabase): PublicPhoto[] {
  const rows = database.prepare("SELECT * FROM photos ORDER BY created_at DESC").all() as unknown as PublicPhotoRow[];
  const getTags = database.prepare(
    `SELECT t.name FROM tags t JOIN photo_tags pt ON pt.tag_id = t.id WHERE pt.photo_id = ? ORDER BY t.name`,
  );
  const getVariants = database.prepare("SELECT kind, path FROM photo_variants WHERE photo_id = ?");

  return rows.map((row) => ({
    id: row.id,
    originalPath: row.original_path,
    manifestPath: row.manifest_path,
    capturedAt: row.captured_at,
    width: row.width,
    height: row.height,
    rotation: row.rotation,
    status: row.status,
    createdAt: row.created_at,
    tags: (getTags.all(row.id) as unknown as { name: string }[]).map(({ name }) => name),
    variants: Object.fromEntries(
      (getVariants.all(row.id) as unknown as { kind: string; path: string }[]).map(({ kind, path }) => [kind, path]),
    ) as PublicPhoto["variants"],
  }));
}

export function findPublishedTags(database: GalleryDatabase): string[] {
  const rows = database.prepare(
    `SELECT t.name
     FROM tags t
     JOIN photo_tags pt ON pt.tag_id = t.id
     JOIN photos p ON p.id = pt.photo_id
     WHERE p.status = 'published'
     GROUP BY t.id, t.name
     ORDER BY t.name`,
  ).all() as unknown as { name: string }[];

  return rows.map(({ name }) => name);
}
