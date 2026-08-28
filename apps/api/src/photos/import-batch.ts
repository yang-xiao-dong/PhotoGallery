import { randomUUID } from "node:crypto";
import { constants } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import type { AppConfig } from "../config.js";
import { normalizeTags } from "../domain/tag.js";
import type { GalleryDatabase } from "../storage/database.js";
import { toPortableRelativePath } from "../storage/paths.js";
import { createImageVariants, detectImageExtension } from "./image-variants.js";
import { writeManifest } from "./manifest.js";

export interface ImportBatchInput {
  sourcePaths: string[];
  tags: string[];
  rotations?: number[];
}

export interface ImportBatchResult {
  batchId: string;
  photoIds: string[];
}

export async function importBatch(
  database: GalleryDatabase,
  config: AppConfig,
  input: ImportBatchInput,
): Promise<ImportBatchResult> {
  if (input.sourcePaths.length === 0) {
    throw new Error("At least one photo is required.");
  }

  const tags = normalizeTags(input.tags);
  const batchId = randomUUID();
  const createdAt = new Date().toISOString();
  const photoIds: string[] = [];

  await fs.mkdir(config.originalsDir, { recursive: true });
  await fs.mkdir(config.derivativesDir, { recursive: true });
  database.prepare("INSERT INTO upload_batches (id, created_at) VALUES (?, ?)").run(batchId, createdAt);

  for (const [index, sourcePath] of input.sourcePaths.entries()) {
    const photoId = randomUUID();
    const rotation = normalizeRotation(input.rotations?.[index] ?? 0);
    const extension = await detectImageExtension(sourcePath);
    const photoDirectory = path.join(config.originalsDir, photoId);
    const derivativeDirectory = path.join(config.derivativesDir, photoId);
    const originalPath = path.join(photoDirectory, `original${extension}`);
    const manifestPath = path.join(photoDirectory, "manifest.json");

    await fs.mkdir(photoDirectory, { recursive: false });
    await fs.copyFile(sourcePath, originalPath, constants.COPYFILE_EXCL);

    try {
      const image = await createImageVariants(originalPath, derivativeDirectory, rotation);
      const portableOriginalPath = toPortableRelativePath(config.dataDir, originalPath);
      const portableManifestPath = toPortableRelativePath(config.dataDir, manifestPath);
      const portableVariants = Object.fromEntries(
        image.variants.map((variant) => [variant.kind, toPortableRelativePath(config.dataDir, variant.path)]),
      ) as Record<"thumb" | "medium" | "large", string>;

      await writeManifest(manifestPath, {
        version: 1,
        id: photoId,
        original: portableOriginalPath,
        variants: portableVariants,
        tags,
        rotation,
        status: "draft",
        capturedAt: null,
      });

      database.exec("BEGIN IMMEDIATE");

      try {
        database.prepare(
          `INSERT INTO photos
           (id, upload_batch_id, original_path, manifest_path, captured_at, width, height, rotation, status, created_at)
           VALUES (?, ?, ?, ?, NULL, ?, ?, ?, 'draft', ?)`,
        ).run(photoId, batchId, portableOriginalPath, portableManifestPath, image.width, image.height, rotation, createdAt);

        for (const variant of image.variants) {
          database.prepare(
            `INSERT INTO photo_variants (photo_id, kind, path, width, height)
             VALUES (?, ?, ?, ?, ?)`,
          ).run(
            photoId,
            variant.kind,
            toPortableRelativePath(config.dataDir, variant.path),
            variant.width,
            variant.height,
          );
        }

        for (const tag of tags) {
          database.prepare("INSERT INTO tags (name) VALUES (?) ON CONFLICT(name) DO NOTHING").run(tag);
          database.prepare(
            `INSERT INTO photo_tags (photo_id, tag_id)
             SELECT ?, id FROM tags WHERE name = ?`,
          ).run(photoId, tag);
        }
        database.exec("COMMIT");
      } catch (error) {
        database.exec("ROLLBACK");
        throw error;
      }

      photoIds.push(photoId);
    } catch (error) {
      await fs.rm(photoDirectory, { recursive: true, force: true });
      await fs.rm(derivativeDirectory, { recursive: true, force: true });
      throw error;
    }
  }

  database.prepare("UPDATE upload_batches SET completed_at = ? WHERE id = ?").run(new Date().toISOString(), batchId);
  return { batchId, photoIds };
}

function normalizeRotation(value: number): 0 | 90 | 180 | 270 {
  const normalized = ((Math.trunc(value) % 360) + 360) % 360;
  if (normalized === 0 || normalized === 90 || normalized === 180 || normalized === 270) return normalized;
  throw new Error("Rotation must be a multiple of 90 degrees.");
}
