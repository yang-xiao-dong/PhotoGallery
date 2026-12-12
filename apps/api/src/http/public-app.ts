import Fastify from "fastify";
import type { ArticleSummary, PublicArticle } from "@photo-gallery/contracts";
import { getArticle, listArticleSummaries } from "../articles/articles.js";
import type { AppConfig } from "../config.js";
import { findPublishedPhotosByTag, findPublishedTags } from "../photos/query-public.js";
import type { GalleryDatabase } from "../storage/database.js";
import { registerErrorHandler } from "./error-handler.js";
import { exposeArticle, exposePhoto, registerMedia } from "./media.js";

export function createPublicApp(database: GalleryDatabase, config: AppConfig) {
  const app = Fastify({ logger: process.env.NODE_ENV !== "test" });
  registerErrorHandler(app);
  registerMedia(app, database, config, "public");

  app.get("/health", async () => ({ status: "ok" }));
  app.get("/tags", async () => ({ tags: findPublishedTags(database) }));
  app.get("/articles", async () => ({
    articles: listArticleSummaries(database).map((summary): ArticleSummary => ({
      ...summary,
      cover: summary.cover ? exposePhoto(summary.cover) : null,
    })),
  }));
  app.get<{ Params: { id: string } }>("/articles/:id", async (request, reply) => {
    const article = getArticle(database, request.params.id, true);
    if (!article) return reply.code(404).send({ error: "Article not found." });
    const { status, ...detail } = exposeArticle(article);
    return { article: detail satisfies PublicArticle };
  });
  app.get<{ Querystring: { tag?: string } }>("/photos", async (request, reply) => {
    if (typeof request.query.tag !== "string" || !request.query.tag.trim()) {
      return reply.code(400).send({ error: "A single tag is required." });
    }
    return { photos: findPublishedPhotosByTag(database, request.query.tag).map(exposePhoto) };
  });

  return app;
}
