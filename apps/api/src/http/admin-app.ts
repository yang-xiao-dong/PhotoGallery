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
import { importBatch } from "../photos/import-batch.js";
import { publishPhotos } from "../photos/publish.js";
import type { GalleryDatabase } from "../storage/database.js";

const maximumFileSize = 30 * 1024 * 1024;

export function createAdminApp(database: GalleryDatabase, config: AppConfig) {
  const app = Fastify({ logger: true, bodyLimit: maximumFileSize });

  app.register(fastifyCors, {
    origin: process.env.PHOTO_GALLERY_ADMIN_ORIGIN ?? "http://localhost:5173",
    methods: ["GET", "POST"],
  });
  app.register(fastifyMultipart, {
    limits: { fileSize: maximumFileSize, files: 50, fields: 10 },
  });

  app.get("/health", async () => ({ status: "ok" }));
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

  return app;
}
