import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import type { Article, ArticlePhotoBlock, GalleryPhoto } from "@photo-gallery/contracts";
import type { AppConfig } from "../config.js";
import { normalizeTag } from "../domain/tag.js";
import type { GalleryDatabase } from "../storage/database.js";
import { findManagedPhotos } from "../photos/query-public.js";

type ArticleRow = { id: string; title: string; introduction: string; theme_tag: string | null; status: "draft" | "published"; created_at: string; updated_at: string; manifest_path: string };
type BlockRow = { id: string; photo_id: string; position: number; title: string; caption: string };
export type ArticleBlockInput = Pick<ArticlePhotoBlock, "photoId" | "title" | "caption">;

function exposePhoto(photo: ReturnType<typeof findManagedPhotos>[number]): GalleryPhoto {
  return { id: photo.id, capturedAt: photo.capturedAt, width: photo.width, height: photo.height, createdAt: photo.createdAt, tags: photo.tags, variants: photo.variants };
}

function readArticle(database: GalleryDatabase, id: string): Article | undefined {
  const row = database.prepare("SELECT * FROM articles WHERE id = ?").get(id) as unknown as ArticleRow | undefined;
  if (!row) return undefined;
  const photos = new Map(findManagedPhotos(database).map((photo) => [photo.id, photo]));
  const blocks = database.prepare("SELECT * FROM article_blocks WHERE article_id = ? ORDER BY position").all(id) as unknown as BlockRow[];
  return {
    id: row.id, title: row.title, introduction: row.introduction, themeTag: row.theme_tag, status: row.status, createdAt: row.created_at, updatedAt: row.updated_at,
    blocks: blocks.flatMap((block) => {
      const photo = photos.get(block.photo_id);
      return photo ? [{ id: block.id, photoId: block.photo_id, position: block.position, title: block.title, caption: block.caption, photo: exposePhoto(photo) }] : [];
    }),
  };
}

async function writeArticleManifest(config: AppConfig, article: Article): Promise<void> {
  await fs.mkdir(config.articlesDir, { recursive: true });
  await fs.writeFile(path.join(config.articlesDir, `${article.id}.json`), `${JSON.stringify(article, null, 2)}\n`, "utf8");
}

export async function createArticle(database: GalleryDatabase, config: AppConfig, input: { title: string; introduction?: string; themeTag?: string | null }): Promise<Article> {
  const title = input.title.trim();
  if (!title) throw new Error("Article title is required.");
  const id = randomUUID();
  const now = new Date().toISOString();
  const themeTag = input.themeTag?.trim() ? normalizeTag(input.themeTag) : null;
  const manifestPath = `articles/${id}.json`;
  database.prepare("INSERT INTO articles (id, title, introduction, theme_tag, manifest_path, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'draft', ?, ?)").run(id, title, input.introduction?.trim() ?? "", themeTag, manifestPath, now, now);
  const article = readArticle(database, id)!;
  await writeArticleManifest(config, article);
  return article;
}

export async function updateArticle(database: GalleryDatabase, config: AppConfig, id: string, input: { title: string; introduction?: string; themeTag?: string | null; blocks: ArticleBlockInput[] }): Promise<Article> {
  if (!readArticle(database, id)) throw new Error(`Unknown article: ${id}`);
  const title = input.title.trim();
  if (!title) throw new Error("Article title is required.");
  const photoIds = input.blocks.map((block) => block.photoId);
  const publishedIds = new Set((findManagedPhotos(database).filter((photo) => photo.status === "published")).map((photo) => photo.id));
  if (photoIds.some((photoId) => !publishedIds.has(photoId))) throw new Error("Articles can only reference published photos.");
  const now = new Date().toISOString();
  const themeTag = input.themeTag?.trim() ? normalizeTag(input.themeTag) : null;
  database.exec("BEGIN IMMEDIATE");
  try {
    database.prepare("UPDATE articles SET title = ?, introduction = ?, theme_tag = ?, updated_at = ? WHERE id = ?").run(title, input.introduction?.trim() ?? "", themeTag, now, id);
    database.prepare("DELETE FROM article_blocks WHERE article_id = ?").run(id);
    const insert = database.prepare("INSERT INTO article_blocks (id, article_id, position, photo_id, title, caption) VALUES (?, ?, ?, ?, ?, ?)");
    input.blocks.forEach((block, index) => insert.run(randomUUID(), id, (index + 1) * 100, block.photoId, block.title.trim(), block.caption.trim()));
    database.exec("COMMIT");
  } catch (error) { database.exec("ROLLBACK"); throw error; }
  const article = readArticle(database, id)!;
  await writeArticleManifest(config, article);
  return article;
}

export async function publishArticle(database: GalleryDatabase, config: AppConfig, id: string): Promise<Article> {
  if (!readArticle(database, id)) throw new Error(`Unknown article: ${id}`);
  database.prepare("UPDATE articles SET status = 'published', updated_at = ? WHERE id = ?").run(new Date().toISOString(), id);
  const article = readArticle(database, id)!;
  await writeArticleManifest(config, article);
  return article;
}

export function listArticles(database: GalleryDatabase, publishedOnly = false): Article[] {
  const rows = database.prepare(publishedOnly ? "SELECT id FROM articles WHERE status = 'published' ORDER BY updated_at DESC" : "SELECT id FROM articles ORDER BY updated_at DESC").all() as unknown as { id: string }[];
  return rows.flatMap(({ id }) => { const article = readArticle(database, id); return article ? [article] : []; });
}

export function getArticle(database: GalleryDatabase, id: string, publishedOnly = false): Article | undefined {
  const article = readArticle(database, id);
  return article && (!publishedOnly || article.status === "published") ? article : undefined;
}
