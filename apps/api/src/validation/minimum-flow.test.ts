import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it } from "vitest";
import { createConfig } from "../config.js";
import { createArticle, getArticle, publishArticle, updateArticle } from "../articles/articles.js";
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
  it("upgrades a legacy database once and records each migration", async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), "photo-gallery-legacy-"));
    temporaryDirectories.push(root);
    const databasePath = path.join(root, "legacy.sqlite");
    const legacy = new DatabaseSync(databasePath);
    legacy.exec(`CREATE TABLE photos (
      id TEXT PRIMARY KEY,
      upload_batch_id TEXT NOT NULL,
      original_path TEXT NOT NULL UNIQUE,
      manifest_path TEXT NOT NULL UNIQUE,
      captured_at TEXT,
      width INTEGER NOT NULL,
      height INTEGER NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('draft', 'published')),
      created_at TEXT NOT NULL
    )`);
    legacy.close();

    const database = openDatabase(databasePath);
    try {
      const columns = database.prepare("PRAGMA table_info(photos)").all() as unknown as { name: string }[];
      const migrations = database.prepare("SELECT id FROM schema_migrations ORDER BY id").all() as unknown as { id: string }[];
      expect(columns.some((column) => column.name === "rotation")).toBe(true);
      expect(migrations.map(({ id }) => id)).toEqual(["0001", "0002"]);
    } finally {
      database.close();
    }
  });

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

      const article = await createArticle(database, config, { title: "测试游记", introduction: "开场", themeTag: "核心验证" });
      const ordered = await updateArticle(database, config, article.id, {
        title: "测试游记",
        introduction: "开场",
        themeTag: "核心验证",
        blocks: [
          { photoId: imported.photoIds[2], title: "第三张先出现", caption: "文章内顺序独立于照片分类。" },
          { photoId: imported.photoIds[0], title: "第一张后来出现", caption: "同一照片被稳定引用。" },
        ],
      });
      expect(ordered.blocks.map((block) => block.photoId)).toEqual([imported.photoIds[2], imported.photoIds[0]]);
      await publishArticle(database, config, article.id);
      expect(getArticle(database, article.id, true)?.blocks).toHaveLength(2);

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
