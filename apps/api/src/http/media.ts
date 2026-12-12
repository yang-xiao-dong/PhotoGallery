import fastifyStatic from "@fastify/static";
import type { Article, GalleryPhoto } from "@photo-gallery/contracts";
import type { FastifyInstance } from "fastify";
import type { AppConfig } from "../config.js";
import type { GalleryDatabase } from "../storage/database.js";

export function exposePhoto({ id, capturedAt, width, height, createdAt, tags }: GalleryPhoto): GalleryPhoto {
  return {
    id, capturedAt, width, height, createdAt, tags,
    variants: {
      thumb: `/media/${id}/thumb.webp`,
      medium: `/media/${id}/medium.webp`,
      large: `/media/${id}/large.webp`,
    },
  };
}

export function exposeArticle(article: Article): Article {
  return {
    ...article,
    blocks: article.blocks.map((block) => ({ ...block, photo: exposePhoto(block.photo) })),
  };
}

export function registerMedia(
  app: FastifyInstance,
  database: GalleryDatabase,
  config: AppConfig,
  audience: "public" | "admin",
) {
  // Only install sendFile; a static wildcard would also serve drafts and unregistered files.
  app.register(fastifyStatic, {
    root: config.derivativesDir,
    serve: false,
    cacheControl: audience === "public",
    immutable: true,
    maxAge: "1y",
  });
  const findMedia = database.prepare(
    `SELECT 1 FROM photo_variants v JOIN photos p ON v.photo_id = p.id
     WHERE p.id = ? AND v.kind = ? AND v.path = ? AND (? = 'admin' OR p.status = 'published')`,
  );
  app.get<{ Params: { id: string; filename: string } }>("/media/:id/:filename", async (request, reply) => {
    const { id, filename } = request.params;
    const kind = /^(thumb|medium|large)\.webp$/.exec(filename)?.[1];
    const relativePath = `${id}/${filename}`;
    if (!kind || !/^[a-zA-Z0-9_-]+$/.test(id) || !findMedia.get(id, kind, `derivatives/${relativePath}`, audience)) {
      return reply.code(404).send({ error: "Photo not found." });
    }
    if (audience === "admin") reply.header("Cache-Control", "private, no-store");
    return reply.sendFile(relativePath);
  });
}
