import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createConfig } from "../config.js";
import { createAdminApp } from "../http/admin-app.js";
import { createPublicApp } from "../http/public-app.js";
import { importBatch } from "../photos/import-batch.js";
import { publishPhotos } from "../photos/publish.js";
import { openDatabase } from "../storage/database.js";

async function createFixture() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "gallery-http-"));
  const config = createConfig(path.join(root, "data"));
  const database = openDatabase(config.databasePath);
  const image = path.join(root, "photo.png");
  await sharp({ create: { width: 30, height: 20, channels: 3, background: "#00ad7c" } }).png().toFile(image);
  const { photoIds } = await importBatch(database, config, { sourcePaths: [image, image], tags: ["test"] });
  const admin = createAdminApp(database, config);
  const gallery = createPublicApp(database, config);
  return {
    config, database, admin, gallery, photoIds,
    async close() {
      await Promise.all([admin.close(), gallery.close()]);
      database.close();
      await fs.rm(root, { recursive: true, force: true });
    },
  };
}

describe("HTTP publication boundaries", () => {
  let fixture: Awaited<ReturnType<typeof createFixture>>;
  beforeEach(async () => { fixture = await createFixture(); });
  afterEach(async () => { await fixture.close(); });

  it("serves registered derivatives privately until publication", async () => {
    const { admin, gallery, config, database, photoIds: [id] } = fixture;
    const url = `/media/${id}/thumb.webp`;
    expect((await gallery.inject(url)).statusCode).toBe(404);
    expect((await gallery.inject({ method: "HEAD", url })).statusCode).toBe(404);
    const preview = await admin.inject(url);
    expect(preview.statusCode).toBe(200);
    expect(preview.headers["cache-control"]).toContain("no-store");
    expect((await admin.inject("/photos")).json().photos).toContainEqual(
      expect.objectContaining({ id, status: "draft", variants: expect.objectContaining({ thumb: url }) }),
    );

    await publishPhotos(database, config, [id]);
    const photo = (await gallery.inject("/photos?tag=test")).json().photos[0];
    expect(photo.variants.thumb).toBe(url);
    expect(photo).not.toHaveProperty("status");
    expect(photo).not.toHaveProperty("originalPath");
    for (const variant of Object.values<string>(photo.variants)) {
      const image = await gallery.inject(variant);
      expect(image.statusCode).toBe(200);
      expect(image.headers["content-type"]).toBe("image/webp");
    }
    await fs.writeFile(path.join(config.derivativesDir, id, "other.webp"), "private");
    database.prepare("DELETE FROM photo_variants WHERE photo_id = ? AND kind = 'thumb'").run(id);
    for (const app of [admin, gallery]) {
      expect((await app.inject(`/media/${id}/other.webp`)).statusCode).toBe(404);
      expect((await app.inject(url)).statusCode).toBe(404);
    }
  });

  it("publishes a compact article summary and ordered blocks with usable media URLs", async () => {
    const { admin, gallery, database, config, photoIds } = fixture;
    await publishPhotos(database, config, photoIds);
    const payload = { title: "Spring", introduction: "April", themeTag: "test" };
    const { article } = (await admin.inject({ method: "POST", url: "/articles", payload })).json();
    const url = `/articles/${article.id}`;
    const blocks = [photoIds[1], photoIds[0], photoIds[1]].map((photoId) => ({ photoId, title: "", caption: "" }));
    const saved = await admin.inject({ method: "PATCH", url, payload: { ...payload, blocks } });
    expect(saved.statusCode).toBe(200);
    expect((await gallery.inject(url)).statusCode).toBe(404);
    expect((await gallery.inject("/articles")).json().articles).toEqual([]);
    const published = await admin.inject({ method: "POST", url: `${url}/publish` });
    expect(published.json().article.status).toBe("published");

    const detail = (await gallery.inject(url)).json().article;
    expect(detail).not.toHaveProperty("status");
    expect(detail.blocks.map((block: { photoId: string }) => block.photoId)).toEqual(blocks.map(({ photoId }) => photoId));
    const cover = detail.blocks[0].photo;
    expect(cover.variants.large).toBe(`/media/${photoIds[1]}/large.webp`);
    expect((await gallery.inject(cover.variants.large)).statusCode).toBe(200);
    expect((await gallery.inject("/articles")).json()).toEqual({
      articles: [{ ...payload, id: article.id, updatedAt: detail.updatedAt, photoCount: 3, cover }],
    });
    expect((await admin.inject("/articles")).json().articles[0].blocks[0].photo).toEqual(cover);
    const manifest = JSON.parse(await fs.readFile(path.join(config.articlesDir, `${article.id}.json`), "utf8"));
    expect(manifest.blocks[0].photo.variants.large).toBe(`derivatives/${photoIds[1]}/large.webp`);

    database.prepare("UPDATE photos SET status = 'draft' WHERE id = ?").run(photoIds[1]);
    const summary = (await gallery.inject("/articles")).json().articles[0];
    expect(summary.photoCount).toBe(1);
    expect(summary.cover.id).toBe(photoIds[0]);
    expect((await gallery.inject(url)).json().article.blocks).toHaveLength(1);
  });

  it("rejects invalid JSON shapes, draft references and empty articles before publishing", async () => {
    const { admin, gallery, photoIds } = fixture;
    for (const url of ["/photos?tag=%20", "/photos?tag=a&tag=b"]) {
      expect((await gallery.inject(url)).statusCode).toBe(400);
    }
    for (const title of [" ", 12]) {
      expect((await admin.inject({ method: "POST", url: "/articles", payload: { title } })).statusCode).toBe(400);
    }
    const title = "Spring";
    const { article } = (await admin.inject({ method: "POST", url: "/articles", payload: { title } })).json();
    const url = `/articles/${article.id}`;
    for (const blocks of ["invalid", [null], [{ photoId: photoIds[0], title: "", caption: "" }]]) {
      expect((await admin.inject({ method: "PATCH", url, payload: { title, blocks } })).statusCode).toBe(400);
    }
    expect((await admin.inject({ method: "POST", url: `${url}/publish` })).statusCode).toBe(400);
    expect((await gallery.inject(url)).statusCode).toBe(404);
  });

  it("returns client errors for invalid batch inputs instead of attempting updates", async () => {
    const { admin, photoIds } = fixture;
    const publish = (ids: unknown) => admin.inject({ method: "POST", url: "/photos/publish", payload: { photoIds: ids } });
    expect((await publish(photoIds[0])).statusCode).toBe(400);
    expect((await publish([photoIds[0], "unknown"])).statusCode).toBe(404);
    const tags = await admin.inject({
      method: "PATCH", url: "/photos/tags", payload: { photoIds, tags: [null], mode: "replace" },
    });
    expect(tags.statusCode).toBe(400);
    const rotations = await admin.inject({
      method: "POST", url: "/batches",
      headers: { "content-type": "multipart/form-data; boundary=test" },
      payload: '--test\r\nContent-Disposition: form-data; name="rotations"\r\n\r\n[\r\n--test--\r\n',
    });
    expect(rotations.statusCode).toBe(400);
    for (const photo of (await admin.inject("/photos")).json().photos) {
      expect(photo.status).toBe("draft");
      expect(photo.tags).toEqual(["test"]);
    }
  });

  it("restores the article manifest if the transaction fails at commit", async () => {
    const { admin, database, config } = fixture;
    const { article } = (await admin.inject({ method: "POST", url: "/articles", payload: { title: "Original" } })).json();
    const file = path.join(config.articlesDir, `${article.id}.json`);
    const previous = await fs.readFile(file, "utf8");
    database.exec(`CREATE TRIGGER fail_edit AFTER UPDATE ON articles
      BEGIN INSERT INTO photo_tags (photo_id, tag_id) VALUES ('missing', -1); END;
      PRAGMA defer_foreign_keys = ON`);
    const failed = await admin.inject({
      method: "PATCH", url: `/articles/${article.id}`, payload: { title: "Changed", blocks: [] },
    });
    expect(failed.statusCode).toBe(500);
    expect(failed.body).not.toContain("FOREIGN KEY");
    expect((await admin.inject("/articles")).json().articles[0].title).toBe("Original");
    expect(await fs.readFile(file, "utf8")).toBe(previous);
  });
});
