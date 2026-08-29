import type { Article, ManagedPhotoResponse, PublishResponse, UpdatePhotoTagsResponse, UploadBatchResponse } from '@photo-gallery/contracts'
import type { PendingPhoto } from '../types/pending-photo'

const adminApiUrl = import.meta.env.VITE_ADMIN_API_URL ?? 'http://127.0.0.1:4101'

async function readError(response: Response): Promise<string> {
  const body = await response.json().catch(() => null) as { error?: string } | null
  return body?.error ?? `请求失败（${response.status}）`
}

export async function uploadBatch(photos: PendingPhoto[], tags: string[]): Promise<UploadBatchResponse> {
  const body = new FormData()
  photos.forEach(({ file }) => body.append('photos', file, file.name))
  body.append('tags', tags.join(','))
  body.append('rotations', JSON.stringify(photos.map(({ rotation }) => rotation)))
  const response = await fetch(`${adminApiUrl}/batches`, { method: 'POST', body })
  if (!response.ok) throw new Error(await readError(response))
  return response.json() as Promise<UploadBatchResponse>
}

export async function publishBatch(photoIds: string[]): Promise<PublishResponse> {
  const response = await fetch(`${adminApiUrl}/photos/publish`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ photoIds }) })
  if (!response.ok) throw new Error(await readError(response))
  return response.json() as Promise<PublishResponse>
}

export async function listManagedPhotos(): Promise<ManagedPhotoResponse> {
  const response = await fetch(`${adminApiUrl}/photos`)
  if (!response.ok) throw new Error(await readError(response))
  return response.json() as Promise<ManagedPhotoResponse>
}

export async function updatePhotoTags(photoIds: string[], tags: string[], mode: 'append' | 'replace'): Promise<UpdatePhotoTagsResponse> {
  const response = await fetch(`${adminApiUrl}/photos/tags`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ photoIds, tags, mode }) })
  if (!response.ok) throw new Error(await readError(response))
  return response.json() as Promise<UpdatePhotoTagsResponse>
}

export async function listArticles(): Promise<{ articles: Article[] }> { const response = await fetch(`${adminApiUrl}/articles`); if (!response.ok) throw new Error(await readError(response)); return response.json() }
export async function createArticle(input: Pick<Article, 'title' | 'introduction' | 'themeTag'>): Promise<Article> { const response = await fetch(`${adminApiUrl}/articles`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input) }); if (!response.ok) throw new Error(await readError(response)); return (await response.json() as { article: Article }).article }
export async function saveArticle(article: Article): Promise<Article> { const blocks = article.blocks.map(({ photoId, title, caption }) => ({ photoId, title, caption })); const response = await fetch(`${adminApiUrl}/articles/${article.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: article.title, introduction: article.introduction, themeTag: article.themeTag, blocks }) }); if (!response.ok) throw new Error(await readError(response)); return (await response.json() as { article: Article }).article }
export async function publishArticle(id: string): Promise<Article> { const response = await fetch(`${adminApiUrl}/articles/${id}/publish`, { method: 'POST' }); if (!response.ok) throw new Error(await readError(response)); return (await response.json() as { article: Article }).article }
