import { useEffect, useState } from 'react'
import type { ManagedPhoto, UploadBatchResponse } from '@photo-gallery/contracts'
import { errorMessage, listManagedPhotos, publishBatch, uploadBatch } from './api/admin-api'
import { ArticleEditor } from './components/ArticleEditor'
import { PhotoLibrary } from './components/PhotoLibrary'
import { PhotoPicker } from './components/PhotoPicker'
import { TagEditor } from './components/TagEditor'
import { UploadSummary } from './components/UploadSummary'
import { createPendingPhotos, parseTags, type PendingPhoto } from './types/pending-photo'
import './App.css'

function App() {
  const [editingArticles, setEditingArticles] = useState(false)
  const [photos, setPhotos] = useState<PendingPhoto[]>([])
  const [tags, setTags] = useState<string[]>([])
  const [input, setInput] = useState('')
  const [batch, setBatch] = useState<UploadBatchResponse | null>(null)
  const [published, setPublished] = useState(false)
  const [operation, setOperation] = useState('')
  const [error, setError] = useState('')
  const [libraryPhotos, setLibraryPhotos] = useState<ManagedPhoto[]>([])
  const [libraryError, setLibraryError] = useState('')
  const [loading, setLoading] = useState(true)
  const [revision, setRevision] = useState(0)
  const allTags = [...new Set([...tags, ...parseTags(input)])]
  const locked = Boolean(operation || batch)

  function refreshLibrary() {
    setLoading(true)
    setLibraryError('')
    setRevision((current) => current + 1)
  }

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    listManagedPhotos(signal)
      .then(({ photos }) => { if (!signal.aborted) setLibraryPhotos(photos) })
      .catch((error) => { if (!signal.aborted) setLibraryError(errorMessage(error)) })
      .finally(() => { if (!signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [revision])

  async function handleUpload() {
    if (locked || !photos.length || !allTags.length) return
    setError('')
    setOperation('正在生成展示图…')
    try {
      const result = await uploadBatch(photos, allTags)
      setBatch(result)
      setTags(result.tags)
      setInput('')
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setOperation('')
    }
  }

  async function handlePublish() {
    if (!batch || operation || published) return
    setOperation('正在发布…')
    setError('')
    try {
      await publishBatch(batch.photoIds)
      setPublished(true)
      refreshLibrary()
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setOperation('')
    }
  }

  function resetBatch() {
    if (!published) refreshLibrary()
    setPhotos([])
    setTags([])
    setInput('')
    setBatch(null)
    setPublished(false)
    setError('')
  }

  function selectPhotos(files: File[]) {
    if (!files.length) return
    if (files.length > 50) return setError('每批最多选择 50 张照片。')
    if (files.some((file) => file.size > 30 * 1024 * 1024)) return setError('单张照片不能超过 30 MB。')
    setError('')
    setPhotos(createPendingPhotos(files))
  }

  function rotatePhoto(id: string, direction: -1 | 1) {
    setPhotos((current) => current.map((photo) => photo.id === id
      ? { ...photo, rotation: ((photo.rotation + direction * 90 + 360) % 360) as PendingPhoto['rotation'] }
      : photo))
  }

  return (
    <main className="admin-shell">
      <header className="admin-header">
        <h1>PhotoGallery</h1>
        <span className="security-badge">私有后台</span>
        <nav aria-label="管理视图">
          <button aria-pressed={!editingArticles} onClick={() => setEditingArticles(false)}>照片管理</button>
          <button aria-pressed={editingArticles} onClick={() => setEditingArticles(true)}>主题文章</button>
        </nav>
      </header>
      <div hidden={editingArticles}>
        <section className="workflow-grid" aria-label="照片批量入库">
          <PhotoPicker photos={photos} onChange={selectPhotos} onRotate={rotatePhoto}
            onRemove={(id) => setPhotos(photos.filter((photo) => photo.id !== id))} disabled={locked} />
          <TagEditor tags={tags} onChange={setTags} value={input} onInput={setInput} disabled={locked} />
        </section>
        <UploadSummary fileCount={photos.length} tagCount={allTags.length} error={error}
          operation={operation} draft={Boolean(batch)} published={published}
          onUpload={handleUpload} onPublish={handlePublish} onReset={resetBatch} />
        <PhotoLibrary photos={libraryPhotos} loading={loading} loadError={libraryError} onRefresh={refreshLibrary} />
      </div>
      <div hidden={!editingArticles}>
        <ArticleEditor photos={libraryPhotos} libraryError={libraryError} onRefresh={refreshLibrary} />
      </div>
    </main>
  )
}

export default App
