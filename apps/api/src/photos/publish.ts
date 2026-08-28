import fs from "node:fs/promises";
import path from "node:path";
import type { AppConfig } from "../config.js";
import type { GalleryDatabase } from "../storage/database.js";
import type { PhotoManifest } from "./manifest.js";

export async function publishPhotos(
  database: GalleryDatabase,
  config: AppConfig,
  photoIds: string[],
): Promise<void> {
  const update = database.prepare("UPDATE photos SET status = 'published' WHERE id = ? AND status = 'draft'");

  for (const photoId of photoIds) {
    const row = database.prepare("SELECT manifest_path FROM photos WHERE id = ?").get(photoId) as unknown as
      | { manifest_path: string }
      | undefined;

    if (!row) throw new Error(`Unknown photo: ${photoId}`);
    update.run(photoId);

    const manifestPath = path.join(config.dataDir, row.manifest_path);
    const manifest = JSON.parse(await fs.readFile(manifestPath, "utf8")) as PhotoManifest;
    manifest.status = "published";
    await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  }
}
