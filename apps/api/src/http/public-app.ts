import path from "node:path";
import Fastify from "fastify";
import fastifyStatic from "@fastify/static";
import type { GalleryPhoto } from "@photo-gallery/contracts";
import type { AppConfig } from "../config.js";
import type { PublicPhoto } from "../domain/photo.js";
import { findPublishedPhotosByTag, findPublishedTags } from "../photos/query-public.js";
import type { GalleryDatabase } from "../storage/database.js";

function exposePhoto(photo: PublicPhoto): GalleryPhoto {
  return {
    id: photo.id,
    capturedAt: photo.capturedAt,
    width: photo.width,
    height: photo.height,
    createdAt: photo.createdAt,
    tags: photo.tags,
    variants: Object.fromEntries(
      Object.entries(photo.variants).map(([kind, storedPath]) => [
        kind,
        `/media/${storedPath.replace(/^derivatives\//, "")}`,
      ]),
    ) as GalleryPhoto["variants"],
  };
}

export function createPublicApp(database: GalleryDatabase, config: AppConfig) {
  const app = Fastify({ logger: true });

  app.register(fastifyStatic, {
    root: path.resolve(config.derivativesDir),
    prefix: "/media/",
    immutable: true,
    maxAge: "1y",
  });

  app.get("/health", async () => ({ status: "ok" }));
  app.get("/tags", async () => ({ tags: findPublishedTags(database) }));
  app.get<{ Querystring: { tag?: string } }>("/photos", async (request, reply) => {
    if (!request.query.tag) {
      return reply.code(400).send({ error: "A single tag is required." });
    }

    return { photos: findPublishedPhotosByTag(database, request.query.tag).map(exposePhoto) };
  });

  return app;
}
