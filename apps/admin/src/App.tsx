import { useEffect, useState } from 'react'
import type { UploadBatchResponse } from '@photo-gallery/contracts'
import { uploadBatch, publishBatch } from './api/admin-api'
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
    </main>
  )
}

export default App
