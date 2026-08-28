import type { GalleryPhoto, GalleryResponse, TagResponse } from "@photo-gallery/contracts";
const apiUrl = process.env.GALLERY_API_URL ?? "http://127.0.0.1:4100";
async function readJson<T>(path: string): Promise<T | null> { try { const response = await fetch(`${apiUrl}${path}`, { cache: "no-store" }); if (!response.ok) return null; return response.json() as Promise<T>; } catch { return null; } }
export async function getTags(): Promise<string[]> { return (await readJson<TagResponse>("/tags"))?.tags ?? []; }
export async function getPhotosByTag(tag: string): Promise<GalleryPhoto[]> { return (await readJson<GalleryResponse>(`/photos?tag=${encodeURIComponent(tag)}`))?.photos ?? []; }
export function getMediaUrl(path: string): string { return new URL(path, apiUrl).toString(); }
