import "server-only";
import { cache } from "react";
import type { ArticleSummary, GalleryPhoto, GalleryResponse, PublicArticle, TagResponse } from "@photo-gallery/contracts";

export const apiUrl = (process.env.GALLERY_API_URL ?? "http://127.0.0.1:4100").replace(/\/$/, "");
const mediaBase = (process.env.GALLERY_API_PUBLIC_URL ?? "").replace(/\/$/, "");

// Resolve the browser-facing prefix on the server, never in the client bundle.
function displayPhoto(photo: GalleryPhoto): GalleryPhoto {
  const { thumb, medium, large } = photo.variants;
  return { ...photo, variants: {
    thumb: mediaBase + thumb, medium: mediaBase + medium, large: mediaBase + large,
  } };
}

async function readJson<T>(path: string): Promise<T | null> {
  const response = await fetch(apiUrl + path, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Gallery API: ${response.status}`);
  return response.json() as Promise<T>;
}

export async function getGallery(requestedTag?: string) {
  const result = await readJson<TagResponse>("/tags");
  if (!result) throw new Error("Missing tag index");
  const { tags } = result;
  const selected = requestedTag && tags.includes(requestedTag) ? requestedTag : tags[0];
  if (!selected) return { tags, selected, photos: [] };
  const page = await readJson<GalleryResponse>(`/photos?tag=${encodeURIComponent(selected)}`);
  if (!page) throw new Error("Missing photo index");
  return { tags, selected, photos: page.photos.map(displayPhoto) };
}

export async function getArticles(): Promise<ArticleSummary[]> {
  const page = await readJson<{ articles: ArticleSummary[] }>("/articles");
  if (!page) throw new Error("Missing article index");
  return page.articles.map(article => ({
    ...article, cover: article.cover && displayPhoto(article.cover),
  }));
}

export const getArticle = cache(async (id: string): Promise<PublicArticle | null> => {
  const result = await readJson<{ article: PublicArticle }>(`/articles/${encodeURIComponent(id)}`);
  if (!result) return null;
  const { article } = result;
  return {
    ...article,
    blocks: article.blocks.map(block => ({ ...block, photo: displayPhoto(block.photo) })),
  };
});
