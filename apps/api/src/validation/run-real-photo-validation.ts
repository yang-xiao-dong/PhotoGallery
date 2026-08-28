import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createConfig } from "../config.js";
import { importBatch } from "../photos/import-batch.js";
import { publishPhotos } from "../photos/publish.js";
import { findPublishedPhotosByTag } from "../photos/query-public.js";
import { openDatabase } from "../storage/database.js";

const supportedExtensions = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".tif", ".tiff"]);
const inputDirectory = path.resolve(process.argv[2] ?? path.join(process.cwd(), "../../validation-input"));
const entries = await fs.readdir(inputDirectory, { withFileTypes: true }).catch(() => []);
const sourcePaths = entries
  .filter((entry) => entry.isFile() && supportedExtensions.has(path.extname(entry.name).toLowerCase()))
  .map((entry) => path.join(inputDirectory, entry.name))
  .slice(0, 3);

if (sourcePaths.length !== 3) {
  throw new Error(`Place exactly three validation photos in ${inputDirectory} and run this command again.`);
}

const validationDataDir = await fs.mkdtemp(path.join(os.tmpdir(), "photo-gallery-validation-"));
const config = createConfig(validationDataDir);
const database = openDatabase(config.databasePath);

try {
  const imported = await importBatch(database, config, {
    sourcePaths,
    tags: ["最小验证", "批量导入"],
  });
  const drafts = database.prepare("SELECT COUNT(*) AS count FROM photos WHERE status = 'draft'").get() as unknown as { count: number };
  if (drafts.count !== 3) throw new Error(`Expected three drafts, received ${drafts.count}.`);

  await publishPhotos(database, config, imported.photoIds);
  const published = findPublishedPhotosByTag(database, "最小验证");

  if (published.length !== 3 || published.some((photo) => Object.keys(photo.variants).length !== 3)) {
    throw new Error("The published Tag query did not return three photos with three variants each.");
  }

  process.stdout.write(`Validation passed for three real photos in ${validationDataDir}\n`);
} finally {
  database.close();
}
