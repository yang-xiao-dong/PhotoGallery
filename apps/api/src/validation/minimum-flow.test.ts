import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterEach, describe, expect, it } from "vitest";
import { createConfig } from "../config.js";
import { importBatch } from "../photos/import-batch.js";
import { updatePhotoTags } from "../photos/manage-tags.js";
import { publishPhotos } from "../photos/publish.js";
import { findPublishedPhotosByTag } from "../photos/query-public.js";
import { openDatabase } from "../storage/database.js";

const temporaryDirectories: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryDirectories.splice(0).map((directory) => fs.rm(directory, { recursive: true, force: true })),
  );
});

describe("minimum photo flow", () => {
  it("imports three photos as drafts and exposes them only after publishing", async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), "photo-gallery-test-"));
    temporaryDirectories.push(root);
    const inputDirectory = path.join(root, "input");
    await fs.mkdir(inputDirectory);

    const sourcePaths = await Promise.all(
      [
        { name: "landscape.jpg", width: 1600, height: 900, color: "#9a6a45" },
        { name: "portrait.jpg", width: 900, height: 1600, color: "#35596d" },
        { name: "square.jpg", width: 1200, height: 1200, color: "#66725a" },
      ].map(async ({ name, width, height, color }) => {
        const target = path.join(inputDirectory, name);
        await sharp({ create: { width, height, channels: 3, background: color } }).jpeg().toFile(target);
        return target;
      }),
    );

    const config = createConfig(path.join(root, "data"));
    const database = openDatabase(config.databasePath);

    try {
      const imported = await importBatch(database, config, {
        sourcePaths,
        tags: [" 核心验证 ", "批量上传", "核心验证"],
        rotations: [0, 90, 270],
      });

      expect(imported.photoIds).toHaveLength(3);
      expect(findPublishedPhotosByTag(database, "核心验证")).toHaveLength(0);

      await publishPhotos(database, config, imported.photoIds);
      const photos = findPublishedPhotosByTag(database, "核心验证");

      expect(photos).toHaveLength(3);
      expect(photos.every((photo) => photo.tags.length === 2)).toBe(true);
      expect(photos.every((photo) => Object.keys(photo.variants).sort().join(",") === "large,medium,thumb")).toBe(true);

      const rotatedPortrait = database.prepare("SELECT width, height, rotation FROM photos WHERE id = ?").get(imported.photoIds[1]) as unknown as { width: number; height: number; rotation: number };
      expect(rotatedPortrait).toEqual({ width: 1280, height: 720, rotation: 90 });

      await updatePhotoTags(database, config, imported.photoIds.slice(0, 2), ["历史整理"], "append");
      expect(findPublishedPhotosByTag(database, "历史整理")).toHaveLength(2);
      await updatePhotoTags(database, config, [imported.photoIds[0]], ["单张替换"], "replace");
      expect(findPublishedPhotosByTag(database, "单张替换")).toHaveLength(1);
      expect(findPublishedPhotosByTag(database, "核心验证")).toHaveLength(2);

      for (const photo of photos) {
        await expect(fs.stat(path.join(config.dataDir, photo.manifestPath))).resolves.toBeDefined();
        for (const variantPath of Object.values(photo.variants)) {
          await expect(fs.stat(path.join(config.dataDir, variantPath))).resolves.toBeDefined();
        }
      }
    } finally {
      database.close();
    }
  });
});
