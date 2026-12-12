import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { Article, ArticlePhotoBlock, ArticleSummary, GalleryPhoto } from "@photo-gallery/contracts";
import type { AppConfig } from "../config.js";
import { RequestError } from "../domain/request-error.js";
import { normalizeTag } from "../domain/tag.js";
import { findPublishedPhotosById } from "../photos/query-public.js";
import type { GalleryDatabase } from "../storage/database.js";
import { replaceFileSync } from "../storage/replace-file.js";

export type ArticleInput = { title: string; introduction?: string; themeTag?: string | null };
export type ArticleBlockInput = Pick<ArticlePhotoBlock, "photoId" | "title" | "caption">;
type ArticleRow = Omit<Article, "blocks">;
type BlockRow = Omit<ArticlePhotoBlock, "photo"> & { articleId: string };

function articlePhoto({ id, capturedAt, width, height, createdAt, tags, variants }: GalleryPhoto): GalleryPhoto {
  return { id, capturedAt, width, height, createdAt, tags, variants };
}

function readArticles(database: GalleryDatabase, id?: string, publishedOnly = false): Article[] {
  const rows = database.prepare(
    `SELECT id, title, introduction, theme_tag AS themeTag, status, created_at AS createdAt, updated_at AS updatedAt
     FROM articles WHERE (NOT ? OR status = 'published') ${id === undefined ? "" : "AND id = ?"}
     ORDER BY updated_at DESC, id`,
  ).all(Number(publishedOnly), ...(id === undefined ? [] : [id])) as unknown as ArticleRow[];
  if (!rows.length) return [];

  const articles = new Map<string, Article>(rows.map((row) => [row.id, { ...row, blocks: [] }]));
  const blocks = database.prepare(
    `SELECT id, article_id AS articleId, photo_id AS photoId, position, title, caption
     FROM article_blocks WHERE article_id IN (SELECT value FROM json_each(?))
     ORDER BY article_id, position`,
  ).all(JSON.stringify([...articles.keys()])) as unknown as BlockRow[];
  const photos = findPublishedPhotosById(database, blocks.map((block) => block.photoId));
  for (const { articleId, ...block } of blocks) {
    const photo = photos.get(block.photoId);
    if (photo) articles.get(articleId)!.blocks.push({ ...block, photo: articlePhoto(photo) });
  }
  return [...articles.values()];
}

export function listArticles(database: GalleryDatabase): Article[] {
  return readArticles(database);
}

export function getArticle(database: GalleryDatabase, id: string, publishedOnly = false): Article | undefined {
  return readArticles(database, id, publishedOnly)[0];
}

export function listArticleSummaries(database: GalleryDatabase): ArticleSummary[] {
  const rows = database.prepare(
    `WITH visible AS (
       SELECT b.article_id, b.photo_id,
              row_number() OVER (PARTITION BY b.article_id ORDER BY b.position) AS ordinal,
              count(*) OVER (PARTITION BY b.article_id) AS total
       FROM article_blocks b
       JOIN photos p ON p.id = b.photo_id AND p.status = 'published'
       JOIN articles a ON a.id = b.article_id AND a.status = 'published'
     )
     SELECT a.id, a.title, a.introduction, a.theme_tag AS themeTag, a.updated_at AS updatedAt,
            coalesce(v.total, 0) AS photoCount, v.photo_id AS coverId
     FROM articles a LEFT JOIN visible v ON v.article_id = a.id AND v.ordinal = 1
     WHERE a.status = 'published' ORDER BY a.updated_at DESC, a.id`,
  ).all() as unknown as (Omit<ArticleSummary, "cover"> & { coverId: string | null })[];
  const covers = findPublishedPhotosById(database, rows.flatMap(({ coverId }) => coverId ? [coverId] : []));
  return rows.map(({ coverId, ...summary }) => {
    const photo = coverId ? covers.get(coverId) : undefined;
    return { ...summary, cover: photo ? articlePhoto(photo) : null };
  });
}

function saveArticle(database: GalleryDatabase, config: AppConfig, id: string, mutate: () => void): Article {
  database.exec("BEGIN IMMEDIATE");
  try {
    mutate();
    const article = getArticle(database, id);
    if (!article) throw new RequestError("Article not found.", 404);
    fs.mkdirSync(config.articlesDir, { recursive: true });
    const file = path.join(config.articlesDir, `${id}.json`);
    const previous = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
    replaceFileSync(file, `${JSON.stringify(article, null, 2)}\n`);
    try {
      database.exec("COMMIT");
    } catch (error) {
      if (previous === null) fs.rmSync(file);
      else replaceFileSync(file, previous);
      throw error;
    }
    return article;
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}

function normalizeArticle(input: ArticleInput) {
  const title = input.title.trim();
  if (!title) throw new RequestError("Article title is required.");
  return {
    title,
    introduction: input.introduction?.trim() ?? "",
    themeTag: input.themeTag?.trim() ? normalizeTag(input.themeTag) : null,
  };
}

export async function createArticle(database: GalleryDatabase, config: AppConfig, input: ArticleInput): Promise<Article> {
  const { title, introduction, themeTag } = normalizeArticle(input);
  const id = randomUUID();
  const now = new Date().toISOString();
  return saveArticle(database, config, id, () => {
    database.prepare(
      `INSERT INTO articles (id, title, introduction, theme_tag, manifest_path, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'draft', ?, ?)`,
    ).run(id, title, introduction, themeTag, `articles/${id}.json`, now, now);
  });
}

export async function updateArticle(
  database: GalleryDatabase,
  config: AppConfig,
  id: string,
  input: ArticleInput & { blocks: ArticleBlockInput[] },
): Promise<Article> {
  const { title, introduction, themeTag } = normalizeArticle(input);
  return saveArticle(database, config, id, () => {
    const row = database.prepare("SELECT status FROM articles WHERE id = ?").get(id);
    if (!row) throw new RequestError("Article not found.", 404);
    if (row.status === "published" && !input.blocks.length) {
      throw new RequestError("A published article needs at least one photo.");
    }
    const photoIds = [...new Set(input.blocks.map((block) => block.photoId))];
    const published = database.prepare(
      "SELECT count(*) AS total FROM photos WHERE status = 'published' AND id IN (SELECT value FROM json_each(?))",
    ).get(JSON.stringify(photoIds));
    if (published?.total !== photoIds.length) throw new RequestError("Articles can only reference published photos.");

    database.prepare("UPDATE articles SET title = ?, introduction = ?, theme_tag = ?, updated_at = ? WHERE id = ?")
      .run(title, introduction, themeTag, new Date().toISOString(), id);
    database.prepare("DELETE FROM article_blocks WHERE article_id = ?").run(id);
    const insert = database.prepare(
      "INSERT INTO article_blocks (id, article_id, position, photo_id, title, caption) VALUES (?, ?, ?, ?, ?, ?)",
    );
    input.blocks.forEach((block, index) => {
      insert.run(randomUUID(), id, (index + 1) * 100, block.photoId, block.title.trim(), block.caption.trim());
    });
  });
}

export async function publishArticle(database: GalleryDatabase, config: AppConfig, id: string): Promise<Article> {
  return saveArticle(database, config, id, () => {
    const counts = database.prepare(
      `SELECT count(b.id) AS total, count(p.id) AS published
       FROM articles a LEFT JOIN article_blocks b ON a.id = b.article_id
       LEFT JOIN photos p ON b.photo_id = p.id AND p.status = 'published'
       WHERE a.id = ? GROUP BY a.id`,
    ).get(id);
    if (!counts) throw new RequestError("Article not found.", 404);
    if (!counts.total || counts.total !== counts.published) {
      throw new RequestError("An article must reference at least one photo and all photos must be published.");
    }
    database.prepare("UPDATE articles SET status = 'published', updated_at = ? WHERE id = ?")
      .run(new Date().toISOString(), id);
  });
}
