import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createConfig, type AppConfig } from "../config.js";
import { importBatch } from "../photos/import-batch.js";
import { updatePhotoTags } from "../photos/manage-tags.js";
import { publishPhotos } from "../photos/publish.js";
import { openDatabase, type GalleryDatabase } from "../storage/database.js";

describe("photo batch consistency", () => {
  let root: string;
  let config: AppConfig;
  let database: GalleryDatabase;
  let source: string;

  beforeEach(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), "photo-gallery-batch-"));
    config = createConfig(path.join(root, "data"));
    database = openDatabase(config.databasePath);
    source = path.join(root, "test.jpg");
    await sharp({ create: { width: 32, height: 24, channels: 3, background: "#353e44" } }).jpeg().toFile(source);
  });

  afterEach(async () => {
    database.close();
    await fs.rm(root, { recursive: true, force: true });
  });

  function manifestPath(id: string) {
    return path.join(config.originalsDir, id, "manifest.json");
  }

  it("discards only the failed import when a later image cannot be decoded", async () => {
    const { photoIds } = await importBatch(database, config, { sourcePaths: [source], tags: ["saved"] });
    const invalid = path.join(root, "invalid.jpg");
    await fs.writeFile(invalid, "not a photo");
    await expect(importBatch(database, config, { sourcePaths: [source, invalid], tags: ["new"] })).rejects.toThrow();
    expect(database.prepare("SELECT id FROM upload_batches").all()).toHaveLength(1);
    expect(database.prepare("SELECT id FROM photos").all()).toEqual([{ id: photoIds[0] }]);
    expect(database.prepare("SELECT name FROM tags").all()).toEqual([{ name: "saved" }]);
    expect(await fs.readdir(config.originalsDir)).toEqual(photoIds);
    expect(await fs.readdir(config.derivativesDir)).toEqual(photoIds);
  });

  it("rolls back the index and prepared files if a later insert fails", async () => {
    database.exec(`CREATE TRIGGER fail_second BEFORE INSERT ON photos
      WHEN (SELECT COUNT(*) FROM photos) = 1
      BEGIN SELECT RAISE(ABORT, 'second insert failed'); END`);
    await expect(importBatch(database, config, { sourcePaths: [source, source], tags: ["new"] }))
      .rejects.toThrow("second insert failed");
    expect(database.prepare("SELECT id FROM upload_batches").all()).toEqual([]);
    expect(database.prepare("SELECT id FROM photos").all()).toEqual([]);
    expect(await fs.readdir(config.originalsDir)).toEqual([]);
    expect(await fs.readdir(config.derivativesDir)).toEqual([]);
  });

  it("rejects fractional rotation before importing any photos", async () => {
    await expect(importBatch(database, config, { sourcePaths: [source], tags: ["new"], rotations: [90.5] }))
      .rejects.toMatchObject({ statusCode: 400 });
    expect(database.prepare("SELECT id FROM upload_batches").all()).toEqual([]);
  });

  it("does not publish earlier photos if the batch contains an unknown id", async () => {
    const { photoIds: [id] } = await importBatch(database, config, { sourcePaths: [source], tags: ["first"] });
    const original = await fs.readFile(manifestPath(id), "utf8");
    await expect(publishPhotos(database, config, [id, "unknown"])).rejects.toThrow();
    expect(database.prepare("SELECT status FROM photos").get()).toEqual({ status: "draft" });
    expect(await fs.readFile(manifestPath(id), "utf8")).toBe(original);
  });

  it("keeps status and tags unchanged if a later manifest is missing", async () => {
    const { photoIds } = await importBatch(database, config, { sourcePaths: [source, source], tags: ["initial"] });
    const first = manifestPath(photoIds[0]);
    const original = await fs.readFile(first, "utf8");
    await fs.unlink(manifestPath(photoIds[1]));
    await expect(updatePhotoTags(database, config, photoIds, ["changed"], "replace")).rejects.toThrow();
    await expect(publishPhotos(database, config, photoIds)).rejects.toThrow();
    expect(database.prepare("SELECT name FROM tags").all()).toEqual([{ name: "initial" }]);
    expect(database.prepare("SELECT DISTINCT status FROM photos").all()).toEqual([{ status: "draft" }]);
    expect(await fs.readFile(first, "utf8")).toBe(original);
  });

  it("restores replaced manifests when a deferred constraint fails at commit", async () => {
    const { photoIds } = await importBatch(database, config, { sourcePaths: [source, source], tags: ["initial"] });
    const readManifests = () => Promise.all(photoIds.map((id) => fs.readFile(manifestPath(id), "utf8")));
    const originals = await readManifests();
    database.exec(`CREATE TRIGGER fail_commit AFTER UPDATE OF status ON photos
      BEGIN INSERT INTO photo_tags (photo_id, tag_id) VALUES (new.id, -1); END;
      PRAGMA defer_foreign_keys = ON`);
    await expect(publishPhotos(database, config, photoIds)).rejects.toThrow("FOREIGN KEY");
    expect(await readManifests()).toEqual(originals);
    expect(database.prepare("SELECT DISTINCT status FROM photos").all()).toEqual([{ status: "draft" }]);
  });
});
