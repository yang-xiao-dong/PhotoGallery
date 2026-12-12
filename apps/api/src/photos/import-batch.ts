import { randomUUID } from "node:crypto";
import { constants } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import type { AppConfig } from "../config.js";
import { RequestError } from "../domain/request-error.js";
import { normalizeTags } from "../domain/tag.js";
import type { GalleryDatabase } from "../storage/database.js";
import { toPortableRelativePath } from "../storage/paths.js";
import { createImageVariants, detectImageExtension, type ImageVariant } from "./image-variants.js";
import { writeManifest, type PhotoManifest } from "./manifest.js";

export interface ImportBatchInput {
  sourcePaths: string[];
  tags: string[];
  rotations?: number[];
}

export interface ImportBatchResult {
  batchId: string;
  photoIds: string[];
}

interface PreparedPhoto {
  manifest: PhotoManifest;
  manifestPath: string;
  width: number;
  height: number;
  variants: ImageVariant[];
}

export async function importBatch(
  database: GalleryDatabase,
  config: AppConfig,
  input: ImportBatchInput,
): Promise<ImportBatchResult> {
  if (!input.sourcePaths.length) throw new RequestError("At least one photo is required.");
  const tags = normalizeTags(input.tags);
  if (!tags.length) throw new RequestError("At least one tag is required.");
  const rotations = input.rotations?.map(normalizeRotation) ?? [];
  if (rotations.length && rotations.length !== input.sourcePaths.length) {
    throw new RequestError("Each photo needs exactly one rotation.");
  }

  const batchId = randomUUID();
  const createdAt = new Date().toISOString();
  const photos: PreparedPhoto[] = [];
  const createdDirectories: string[] = [];
  await fs.mkdir(config.originalsDir, { recursive: true });
  await fs.mkdir(config.derivativesDir, { recursive: true });

  try {
    for (const [index, sourcePath] of input.sourcePaths.entries()) {
      const id = randomUUID();
      const rotation = rotations[index] ?? 0;
      const extension = await detectImageExtension(sourcePath);
      const photoDirectory = path.join(config.originalsDir, id);
      const derivativeDirectory = path.join(config.derivativesDir, id);
      const originalPath = path.join(photoDirectory, `original${extension}`);
      const manifestPath = path.join(photoDirectory, "manifest.json");

      for (const directory of [photoDirectory, derivativeDirectory]) {
        await fs.mkdir(directory);
        createdDirectories.push(directory);
      }
      await fs.copyFile(sourcePath, originalPath, constants.COPYFILE_EXCL);
      const image = await createImageVariants(originalPath, derivativeDirectory, rotation);
      const manifest: PhotoManifest = {
        version: 1,
        id,
        original: toPortableRelativePath(config.dataDir, originalPath),
        variants: Object.fromEntries(
          image.variants.map((variant) => [variant.kind, toPortableRelativePath(config.dataDir, variant.path)]),
        ) as PhotoManifest["variants"],
        tags,
        rotation,
        status: "draft",
        capturedAt: null,
      };

      await writeManifest(manifestPath, manifest);
      photos.push({ ...image, manifest, manifestPath: toPortableRelativePath(config.dataDir, manifestPath) });
    }

    indexBatch(database, batchId, createdAt, photos);
  } catch (error) {
    await Promise.all(createdDirectories.map((dir) => fs.rm(dir, { recursive: true, force: true })));
    throw error;
  }
  return { batchId, photoIds: photos.map(({ manifest }) => manifest.id) };
}

function indexBatch(database: GalleryDatabase, batchId: string, createdAt: string, photos: PreparedPhoto[]): void {
  const insertPhoto = database.prepare(
    `INSERT INTO photos
     (id, upload_batch_id, original_path, manifest_path, captured_at, width, height, rotation, status, created_at)
     VALUES (?, ?, ?, ?, NULL, ?, ?, ?, 'draft', ?)`,
  );
  const insertVariant = database.prepare(
    "INSERT INTO photo_variants (photo_id, kind, path, width, height) VALUES (?, ?, ?, ?, ?)",
  );
  const insertTag = database.prepare("INSERT INTO tags (name) VALUES (?) ON CONFLICT(name) DO NOTHING");
  const linkTag = database.prepare(
    "INSERT INTO photo_tags (photo_id, tag_id) SELECT ?, id FROM tags WHERE name = ?",
  );

  database.exec("BEGIN IMMEDIATE");
  try {
    database.prepare("INSERT INTO upload_batches (id, created_at, completed_at) VALUES (?, ?, ?)").run(
      batchId, createdAt, new Date().toISOString(),
    );
    for (const { manifest, manifestPath, width, height, variants } of photos) {
      const { id, original, rotation, tags } = manifest;
      insertPhoto.run(id, batchId, original, manifestPath, width, height, rotation, createdAt);
      for (const variant of variants) {
        insertVariant.run(id, variant.kind, manifest.variants[variant.kind], variant.width, variant.height);
      }
      for (const tag of tags) {
        insertTag.run(tag);
        linkTag.run(id, tag);
      }
    }
    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}

function normalizeRotation(value: number): 0 | 90 | 180 | 270 {
  const normalized = ((value % 360) + 360) % 360;
  if (Number.isSafeInteger(value) && (normalized === 0 || normalized === 90 || normalized === 180 || normalized === 270)) {
    return normalized;
  }
  throw new RequestError("Rotation must be a multiple of 90 degrees.");
}
