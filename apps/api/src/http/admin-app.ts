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
import { createArticle, listArticles, publishArticle, updateArticle, type ArticleBlockInput, type ArticleInput } from "../articles/articles.js";
import { importBatch } from "../photos/import-batch.js";
import { updatePhotoTags, type TagUpdateMode } from "../photos/manage-tags.js";
import { publishPhotos } from "../photos/publish.js";
import { findManagedPhotos } from "../photos/query-public.js";
import type { GalleryDatabase } from "../storage/database.js";
import { registerErrorHandler } from "./error-handler.js";
import { exposeArticle, exposePhoto, registerMedia } from "./media.js";

const maximumFileSize = 30 * 1024 * 1024;
const articleFields = {
  title: { type: "string" },
  introduction: { type: "string" },
  themeTag: { type: "string", nullable: true },
};
const blocks = {
  type: "array",
  items: {
    type: "object",
    required: ["photoId", "title", "caption"],
    properties: {
      photoId: { type: "string", minLength: 1 },
      title: { type: "string" },
      caption: { type: "string" },
    },
  },
};
const stringList = { type: "array", minItems: 1, items: { type: "string", minLength: 1 } };

export function createAdminApp(database: GalleryDatabase, config: AppConfig) {
  const app = Fastify({
    logger: process.env.NODE_ENV !== "test",
    bodyLimit: maximumFileSize,
    ajv: { customOptions: { coerceTypes: false } },
  });
  registerErrorHandler(app);

  app.register(fastifyCors, {
    origin: process.env.PHOTO_GALLERY_ADMIN_ORIGIN ?? "http://localhost:5173",
    methods: ["GET", "POST", "PATCH"],
  });
  app.register(fastifyMultipart, {
    limits: { fileSize: maximumFileSize, files: 50, fields: 10 },
  });
  registerMedia(app, database, config, "admin");

  app.get("/health", async () => ({ status: "ok" }));
  app.get("/articles", async () => ({ articles: listArticles(database).map(exposeArticle) }));
  app.post<{ Body: ArticleInput }>("/articles", {
    schema: { body: { type: "object", required: ["title"], properties: articleFields } },
  }, async (request, reply) => {
    const article = await createArticle(database, config, request.body);
    return reply.code(201).send({ article: exposeArticle(article) });
  });
  app.patch<{ Params: { id: string }; Body: ArticleInput & { blocks: ArticleBlockInput[] } }>("/articles/:id", {
    schema: { body: { type: "object", required: ["title", "blocks"], properties: { ...articleFields, blocks } } },
  }, async (request) => {
    const article = await updateArticle(database, config, request.params.id, request.body);
    return { article: exposeArticle(article) };
  });
  app.post<{ Params: { id: string } }>("/articles/:id/publish", async (request) => ({
    article: exposeArticle(await publishArticle(database, config, request.params.id)),
  }));
  app.get("/photos", async () => ({
    photos: findManagedPhotos(database).map((photo) => ({ ...exposePhoto(photo), status: photo.status })),
  }));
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
          if (part.file.truncated) return reply.code(413).send({ error: "File exceeds 30 MB." });
          sourcePaths.push(targetPath);
        } else if (part.fieldname === "tags") {
          rawTags.push(String(part.value));
        } else if (part.fieldname === "rotations") {
          let parsed: unknown;
          try {
            parsed = JSON.parse(String(part.value));
          } catch {
            return reply.code(400).send({ error: "Rotations must be valid JSON." });
          }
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

  app.post<{ Body: { photoIds: string[] } }>("/photos/publish", {
    schema: { body: { type: "object", required: ["photoIds"], properties: { photoIds: stringList } } },
  }, async (request) => {
    const { photoIds } = request.body;
    await publishPhotos(database, config, photoIds);
    return { photoIds, status: "published" };
  });

  app.patch<{ Body: { photoIds: string[]; tags: string[]; mode: TagUpdateMode } }>("/photos/tags", {
    schema: {
      body: {
        type: "object", required: ["photoIds", "tags", "mode"],
        properties: { photoIds: stringList, tags: stringList, mode: { enum: ["append", "replace"] } },
      },
    },
  }, async (request) => {
    const { photoIds, tags, mode } = request.body;
    const normalizedTags = await updatePhotoTags(database, config, photoIds, tags, mode);
    return { photoIds, tags: normalizedTags, mode };
  });

  return app;
}
