import fs from "node:fs/promises";
import path from "node:path";
import { createConfig } from "../config.js";
import { importBatch } from "../photos/import-batch.js";
import { publishPhotos } from "../photos/publish.js";
import { findPublishedPhotosByTag } from "../photos/query-public.js";
import { openDatabase } from "../storage/database.js";

const inputDirectory = path.resolve(process.cwd(), "../../validation-input");
const entries = await fs.readdir(inputDirectory, { withFileTypes: true });
const sourcePaths = entries
  .filter((entry) => entry.isFile() && !entry.name.endsWith(".md"))
  .map((entry) => path.join(inputDirectory, entry.name))
  .slice(0, 3);

if (sourcePaths.length !== 3) throw new Error(`Expected three photos in ${inputDirectory}.`);

const config = createConfig();
const database = openDatabase(config.databasePath);

try {
  if (findPublishedPhotosByTag(database, "样片").length === 0) {
    const imported = await importBatch(database, config, { sourcePaths, tags: ["样片", "2026"] });
    await publishPhotos(database, config, imported.photoIds);
    process.stdout.write(`Published ${imported.photoIds.length} local validation photos.\n`);
  } else {
    process.stdout.write("Validation photos are already published.\n");
  }
} finally {
  database.close();
}
