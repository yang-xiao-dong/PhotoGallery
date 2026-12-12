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
  status: PublicPhoto["status"];
  created_at: string;
  tags: string;
  variants: string;
}

// Aggregate tags and variants separately so each photo produces a single row.
const photoQuery = `SELECT p.*,
  (SELECT json_group_array(t.name ORDER BY t.name)
   FROM photo_tags links JOIN tags t ON t.id = links.tag_id WHERE links.photo_id = p.id) AS tags,
  (SELECT json_group_object(kind, path) FROM photo_variants WHERE photo_id = p.id) AS variants
  FROM photos p`;

function readPhoto(row: PublicPhotoRow): PublicPhoto {
  return {
    id: row.id,
    originalPath: row.original_path,
    manifestPath: row.manifest_path,
    capturedAt: row.captured_at,
    width: row.width,
    height: row.height,
    rotation: row.rotation,
    status: row.status,
    createdAt: row.created_at,
    tags: JSON.parse(row.tags),
    variants: JSON.parse(row.variants),
  };
}

export function findPublishedPhotosByTag(database: GalleryDatabase, tagValue: string): PublicPhoto[] {
  const rows = database.prepare(
    `${photoQuery}
     JOIN photo_tags pt ON pt.photo_id = p.id
     JOIN tags t ON t.id = pt.tag_id
     WHERE p.status = 'published' AND t.name = ?
     ORDER BY COALESCE(p.captured_at, p.created_at) DESC, p.id`,
  ).all(normalizeTag(tagValue)) as unknown as PublicPhotoRow[];
  return rows.map(readPhoto);
}

export function findPublishedPhotosById(database: GalleryDatabase, ids: string[]): Map<string, PublicPhoto> {
  if (!ids.length) return new Map();
  const rows = database.prepare(
    `${photoQuery} WHERE p.id IN (SELECT value FROM json_each(?)) AND p.status = 'published'`,
  ).all(JSON.stringify([...new Set(ids)])) as unknown as PublicPhotoRow[];
  return new Map(rows.map((row) => [row.id, readPhoto(row)]));
}

export function findManagedPhotos(database: GalleryDatabase): PublicPhoto[] {
  const rows = database.prepare(`${photoQuery} ORDER BY p.created_at DESC, p.id`).all() as unknown as PublicPhotoRow[];
  return rows.map(readPhoto);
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
