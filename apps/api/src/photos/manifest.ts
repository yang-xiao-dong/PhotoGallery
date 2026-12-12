import { readFileSync } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import type { AppConfig } from "../config.js";
import { RequestError } from "../domain/request-error.js";
import type { GalleryDatabase } from "../storage/database.js";
import { replaceFileSync } from "../storage/replace-file.js";

export interface PhotoManifest {
  version: 1;
  id: string;
  original: string;
  variants: Record<"thumb" | "medium" | "large", string>;
  tags: string[];
  rotation: number;
  status: "draft" | "published";
  capturedAt: string | null;
}

export async function writeManifest(path: string, manifest: PhotoManifest): Promise<void> {
  await fs.writeFile(path, `${JSON.stringify(manifest, null, 2)}\n`, {
    encoding: "utf8",
    flag: "wx",
  });
}

export function updatePhotoManifests(
  database: GalleryDatabase,
  config: AppConfig,
  photoIds: string[],
  update: (manifest: PhotoManifest) => void,
): void {
  if (!photoIds.length) throw new RequestError("At least one photo id is required.");
  const lookup = database.prepare("SELECT manifest_path FROM photos WHERE id = ?");
  const replaced: { file: string; original: string }[] = [];

  // The API shares one SQLite connection. Never yield between BEGIN and COMMIT.
  database.exec("BEGIN IMMEDIATE");
  try {
    const records = [...new Set(photoIds)].map((id) => {
      const row = lookup.get(id);
      if (!row) throw new RequestError("Photo not found.", 404);
      if (row.manifest_path !== `originals/${id}/manifest.json`) throw new Error("Unexpected manifest path.");
      const file = path.join(config.dataDir, row.manifest_path);
      const original = readFileSync(file, "utf8");
      const manifest = JSON.parse(original) as PhotoManifest;
      if (manifest.version !== 1 || manifest.id !== id || !Array.isArray(manifest.tags)) {
        throw new Error("Invalid photo manifest.");
      }
      return { file, original, manifest };
    });

    for (const record of records) update(record.manifest);
    for (const record of records) {
      replaceFileSync(record.file, `${JSON.stringify(record.manifest, null, 2)}\n`);
      replaced.push(record);
    }
    database.exec("COMMIT");
  } catch (error) {
    try {
      for (const record of replaced) replaceFileSync(record.file, record.original);
    } finally {
      database.exec("ROLLBACK");
    }
    throw error;
  }
}
