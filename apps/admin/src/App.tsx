import { useEffect, useState } from 'react'
import type { Article, ManagedPhoto, UploadBatchResponse } from '@photo-gallery/contracts'
import { createArticle, listArticles, listManagedPhotos, publishArticle, saveArticle, updatePhotoTags, uploadBatch, publishBatch } from './api/admin-api'
import { ArticleEditor } from './components/ArticleEditor'
import { PhotoLibrary } from './components/PhotoLibrary'
import { PhotoPicker } from './components/PhotoPicker'
import { TagEditor } from './components/TagEditor'
import { UploadSummary } from './components/UploadSummary'
import { createPendingPhotos, type PendingPhoto } from './types/pending-photo'
import './App.css'

type WorkflowState = 'idle' | 'uploading' | 'draft' | 'publishing' | 'published' | 'error'

function App() {
  const [photos, setPhotos] = useState<PendingPhoto[]>([])
  const [tags, setTags] = useState<string[]>([])
  const [batch, setBatch] = useState<UploadBatchResponse | null>(null)
  const [state, setState] = useState<WorkflowState>('idle')
  const [message, setMessage] = useState('选择照片并添加至少一个 Tag。')
  const [libraryPhotos, setLibraryPhotos] = useState<ManagedPhoto[]>([])
  const [libraryMessage, setLibraryMessage] = useState('正在读取历史照片…')
  const [articles, setArticles] = useState<Article[]>([])
  const galleryApiUrl = import.meta.env.VITE_GALLERY_API_URL ?? 'http://127.0.0.1:4100'
  const galleryAppUrl = import.meta.env.VITE_GALLERY_APP_URL ?? 'http://localhost:3000'
  const mediaUrl = (storedPath: string) => storedPath.startsWith('/')
    ? `${galleryApiUrl}${storedPath}`
    : `${galleryApiUrl}/media/${storedPath.replace(/^derivatives\//, '')}`

  async function refreshLibrary() {
    try {
      const result = await listManagedPhotos()
      setLibraryPhotos(result.photos)
      setLibraryMessage(result.photos.length ? '选择照片后可批量追加标签，也可在单张照片内完整替换标签。' : '尚无历史照片。')
    } catch (error) { setLibraryMessage(error instanceof Error ? error.message : '历史照片加载失败。') }
  }

  useEffect(() => { void refreshLibrary() }, [])
  useEffect(() => { void listArticles().then((result) => setArticles(result.articles)) }, [])

  async function refreshArticles() { const result = await listArticles(); setArticles(result.articles) }
  async function handleCreateArticle(title: string, introduction: string, themeTag: string) { const article = await createArticle({ title, introduction, themeTag: themeTag || null }); setArticles((current) => [article, ...current]) }
  async function handleSaveArticle(article: Article) { const saved = await saveArticle(article); setArticles((current) => current.map((item) => item.id === saved.id ? saved : item)) }
  async function handlePublishArticle(id: string) { await publishArticle(id); await refreshArticles() }

  async function handleUpload() {
    if (photos.length === 0 || tags.length === 0) return
    setState('uploading')
    setMessage('正在生成展示图片并保存为草稿…')
    try {
      const result = await uploadBatch(photos, tags)
      setBatch(result)
      setState('draft')
      setMessage(`${result.photoIds.length} 张照片已保存为草稿。`)
    } catch (error) {
      setState('error')
      setMessage(error instanceof Error ? error.message : '上传失败，请稍后重试。')
    }
  }

  async function handlePublish() {
    if (!batch) return
    setState('publishing')
    setMessage('正在发布到公开照片墙…')
    try {
      await publishBatch(batch.photoIds)
      setState('published')
      setMessage('发布完成，公开端现在可以按 Tag 找到这些照片。')
      await refreshLibrary()
    } catch (error) {
      setState('error')
      setMessage(error instanceof Error ? error.message : '发布失败，请稍后重试。')
    }
  }

  function resetBatch() {
    setPhotos([])
    setTags([])
    setBatch(null)
    setState('idle')
    setMessage('选择照片并添加至少一个 Tag。')
  }

  useEffect(() => () => photos.forEach((photo) => URL.revokeObjectURL(photo.previewUrl)), [photos])

  function selectPhotos(files: File[]) {
    setPhotos(createPendingPhotos(files))
  }

  function rotatePhoto(id: string, direction: -1 | 1) {
    setPhotos((current) => current.map((photo) => photo.id === id
      ? { ...photo, rotation: ((photo.rotation + direction * 90 + 360) % 360) as PendingPhoto['rotation'] }
      : photo))
  }

  function removePhoto(id: string) {
    setPhotos((current) => current.filter((photo) => photo.id !== id))
  }

  async function handleAppendTags(photoIds: string[], nextTags: string[]) {
    setLibraryMessage('正在追加标签…')
    try { await updatePhotoTags(photoIds, nextTags, 'append'); await refreshLibrary() }
    catch (error) { setLibraryMessage(error instanceof Error ? error.message : '标签更新失败。') }
  }

  async function handleReplaceTags(photoId: string, nextTags: string[]) {
    setLibraryMessage('正在保存标签…')
    try { await updatePhotoTags([photoId], nextTags, 'replace'); await refreshLibrary() }
    catch (error) { setLibraryMessage(error instanceof Error ? error.message : '标签更新失败。') }
  }

  const busy = state === 'uploading' || state === 'publishing'

  return (
    <main className="admin-shell">
      <header className="admin-header">
        <div><p className="eyebrow">PRIVATE STUDIO</p><h1>照片入库</h1></div>
        <span className="security-badge">仅私有网络</span>
      </header>
      <section className="workflow-grid" aria-label="照片批量入库">
        <PhotoPicker photos={photos} onChange={selectPhotos} onRotate={rotatePhoto} onRemove={removePhoto} disabled={busy || Boolean(batch)} />
        <TagEditor tags={tags} onChange={setTags} disabled={busy || Boolean(batch)} />
      </section>
      <UploadSummary fileCount={photos.length} tags={tags} state={state} message={message} onUpload={handleUpload} onPublish={handlePublish} onReset={resetBatch} />
      <PhotoLibrary photos={libraryPhotos} busy={busy} mediaUrl={mediaUrl} onAppendTags={handleAppendTags} onReplaceTags={handleReplaceTags} />
      <p className="library-message" aria-live="polite">{libraryMessage}</p>
      <ArticleEditor key={articles[0]?.id ?? 'new'} photos={libraryPhotos} article={articles[0] ?? null} onCreate={handleCreateArticle} onSave={handleSaveArticle} onPublish={handlePublishArticle} mediaUrl={mediaUrl} publicUrl={galleryAppUrl} />
    </main>
  )
}

export default App
