import type {
  Article, ManagedPhotoResponse, PublishResponse, UpdatePhotoTagsResponse, UploadBatchResponse,
} from '@photo-gallery/contracts'
import type { PendingPhoto } from '../types/pending-photo'

const adminApiUrl = (import.meta.env.VITE_ADMIN_API_URL ?? 'http://127.0.0.1:4101').replace(/\/$/, '')

export const mediaUrl = (path: string) => adminApiUrl + path

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(adminApiUrl + path, init)
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new Error(body?.error || `请求失败（${response.status}）`)
  }
  return response.json()
}

function json(method: 'POST' | 'PATCH', body: object): RequestInit {
  return { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }
}

export function errorMessage(error: unknown) {
  if (error instanceof TypeError) return '无法连接管理接口，请检查网络后重试。'
  return error instanceof Error ? error.message : '请求失败，请稍后重试。'
}

export function uploadBatch(photos: PendingPhoto[], tags: string[]) {
  const body = new FormData()
  photos.forEach(({ file }) => body.append('photos', file, file.name))
  body.append('tags', tags.join(','))
  body.append('rotations', JSON.stringify(photos.map(({ rotation }) => rotation)))
  return request<UploadBatchResponse>('/batches', { method: 'POST', body })
}

export function publishBatch(photoIds: string[]) {
  return request<PublishResponse>('/photos/publish', json('POST', { photoIds }))
}

export function listManagedPhotos(signal: AbortSignal) {
  return request<ManagedPhotoResponse>('/photos', { signal })
}

export function updatePhotoTags(photoIds: string[], tags: string[], mode: 'append' | 'replace') {
  return request<UpdatePhotoTagsResponse>('/photos/tags', json('PATCH', { photoIds, tags, mode }))
}

export function listArticles(signal: AbortSignal) {
  return request<{ articles: Article[] }>('/articles', { signal })
}

export async function createArticle(input: Pick<Article, 'title' | 'introduction' | 'themeTag'>) {
  return (await request<{ article: Article }>('/articles', json('POST', input))).article
}

export async function saveArticle({ id, title, introduction, themeTag, blocks }: Article) {
  const input = {
    title, introduction, themeTag,
    blocks: blocks.map(({ photoId, title, caption }) => ({ photoId, title, caption })),
  }
  return (await request<{ article: Article }>(`/articles/${id}`, json('PATCH', input))).article
}

export async function publishArticle(id: string) {
  return (await request<{ article: Article }>(`/articles/${id}/publish`, { method: 'POST' })).article
}
