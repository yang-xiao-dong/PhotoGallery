import { createWriteStream } from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import Fastify from "fastify";
import fastifyCors from "@fastify/cors";
import fastifyMultipart from "@fastify/multipart";
import type { AppConfig } from "../config.js";
import { normalizeTags } from "../domain/tag.js";
import { createArticle, listArticles, publishArticle, updateArticle, type ArticleBlockInput } from "../articles/articles.js";
import { importBatch } from "../photos/import-batch.js";
import { updatePhotoTags, type TagUpdateMode } from "../photos/manage-tags.js";
import { publishPhotos } from "../photos/publish.js";
import { findManagedPhotos } from "../photos/query-public.js";
import type { GalleryDatabase } from "../storage/database.js";

const maximumFileSize = 30 * 1024 * 1024;

export function createAdminApp(database: GalleryDatabase, config: AppConfig) {
  const app = Fastify({ logger: true, bodyLimit: maximumFileSize });

  app.register(fastifyCors, {
    origin: process.env.PHOTO_GALLERY_ADMIN_ORIGIN ?? "http://localhost:5173",
    methods: ["GET", "POST", "PATCH"],
  });
  app.register(fastifyMultipart, {
    limits: { fileSize: maximumFileSize, files: 50, fields: 10 },
  });

  app.get("/health", async () => ({ status: "ok" }));
  app.get("/articles", async () => ({ articles: listArticles(database) }));
  app.post<{ Body: { title?: string; introduction?: string; themeTag?: string | null } }>("/articles", async (request, reply) => {
    const article = await createArticle(database, config, { title: request.body?.title ?? "", introduction: request.body?.introduction, themeTag: request.body?.themeTag });
    return reply.code(201).send({ article });
  });
  app.patch<{ Params: { id: string }; Body: { title?: string; introduction?: string; themeTag?: string | null; blocks?: ArticleBlockInput[] } }>("/articles/:id", async (request, reply) => {
    if (!request.body?.blocks) return reply.code(400).send({ error: "Article blocks are required." });
    const article = await updateArticle(database, config, request.params.id, { title: request.body.title ?? "", introduction: request.body.introduction, themeTag: request.body.themeTag, blocks: request.body.blocks });
    return { article };
  });
  app.post<{ Params: { id: string } }>("/articles/:id/publish", async (request) => ({ article: await publishArticle(database, config, request.params.id) }));
  app.get("/photos", async () => ({ photos: findManagedPhotos(database).map((photo) => ({
    id: photo.id,
    capturedAt: photo.capturedAt,
    width: photo.width,
    height: photo.height,
    createdAt: photo.createdAt,
    status: photo.status,
    tags: photo.tags,
    variants: photo.variants,
  })) }));
  app.post("/batches", async (request, reply) => {
    const temporaryDirectory = await fs.mkdtemp(path.join(os.tmpdir(), "photo-gallery-upload-"));
    const sourcePaths: string[] = [];
    const rawTags: string[] = [];
    let rotations: number[] = [];

    try {
      for await (const part of request.parts()) {
        if (part.type === "file") {
          const targetPath = path.join(temporaryDirectory, `${sourcePaths.length}.upload`);
          await pipeline(part.file, createWriteStream(targetPath, { flags: "wx" }));
          if (part.file.truncated) throw new Error(`File exceeds ${maximumFileSize} bytes.`);
          sourcePaths.push(targetPath);
        } else if (part.fieldname === "tags") {
          rawTags.push(String(part.value));
        } else if (part.fieldname === "rotations") {
          const parsed = JSON.parse(String(part.value));
          if (!Array.isArray(parsed) || parsed.some((value) => typeof value !== "number")) {
            return reply.code(400).send({ error: "Rotations must be a list of numbers." });
          }
          rotations = parsed;
        }
      }

      const tags = normalizeTags(rawTags.flatMap((value) => value.split(",")));
      if (sourcePaths.length === 0) return reply.code(400).send({ error: "At least one photo is required." });
      if (tags.length === 0) return reply.code(400).send({ error: "At least one tag is required." });

      if (rotations.length !== 0 && rotations.length !== sourcePaths.length) {
        return reply.code(400).send({ error: "Each uploaded photo needs exactly one rotation value." });
      }
      const result = await importBatch(database, config, { sourcePaths, tags, rotations });
      return reply.code(201).send({ ...result, tags, status: "draft" });
    } finally {
      await fs.rm(temporaryDirectory, { recursive: true, force: true });
    }
  });

  app.post<{ Body: { photoIds?: string[] } }>("/photos/publish", async (request, reply) => {
    const photoIds = request.body?.photoIds ?? [];
    if (photoIds.length === 0) return reply.code(400).send({ error: "At least one photo id is required." });
    await publishPhotos(database, config, photoIds);
    return { photoIds, status: "published" };
  });

  app.patch<{ Body: { photoIds?: string[]; tags?: string[]; mode?: TagUpdateMode } }>("/photos/tags", async (request, reply) => {
    const photoIds = request.body?.photoIds ?? [];
    const tags = request.body?.tags ?? [];
    const mode = request.body?.mode;
    if (mode !== "append" && mode !== "replace") return reply.code(400).send({ error: "Tag update mode must be append or replace." });
    const normalizedTags = await updatePhotoTags(database, config, photoIds, tags, mode);
    return { photoIds, tags: normalizedTags, mode };
  });

  return app;
}
