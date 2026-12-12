import type { AppConfig } from "../config.js";
import type { GalleryDatabase } from "../storage/database.js";
import { updatePhotoManifests } from "./manifest.js";

export async function publishPhotos(
  database: GalleryDatabase,
  config: AppConfig,
  photoIds: string[],
): Promise<void> {
  const update = database.prepare("UPDATE photos SET status = 'published' WHERE id = ? AND status = 'draft'");

  updatePhotoManifests(database, config, photoIds, (manifest) => {
    update.run(manifest.id);
    manifest.status = "published";
  });
}
