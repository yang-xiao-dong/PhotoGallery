import { useState } from 'react'
import type { ManagedPhoto } from '@photo-gallery/contracts'
import { errorMessage, publishBatch, updatePhotoTags } from '../api/admin-api'
import { parseTags } from '../types/pending-photo'
import { ManagedPhotoCard } from './ManagedPhotoCard'

interface PhotoLibraryProps {
  photos: ManagedPhoto[]
  loading: boolean
  loadError: string
  onRefresh: () => void
}

export function PhotoLibrary({ photos, loading, loadError, onRefresh }: PhotoLibraryProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [value, setValue] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const disabled = busy || loading || !!loadError
  const selected = new Set(selectedIds)
  const tags = parseTags(value)
  const visible = photos.filter((photo) => !status || status === photo.status)
  const drafts = visible.filter((photo) => photo.status === 'draft' && selected.has(photo.id))
  const toggle = (id: string) => setSelectedIds((current) => current.includes(id)
    ? current.filter((item) => item !== id) : [...current, id])

  async function run(action: () => Promise<unknown>) {
    setBusy(true)
    setError('')
    try {
      await action()
      onRefresh()
      return true
    } catch (error) {
      setError(errorMessage(error))
      return false
    } finally {
      setBusy(false)
    }
  }

  async function appendTags() {
    if (await run(() => updatePhotoTags(selectedIds, tags, 'append'))) {
      setSelectedIds([])
      setValue('')
    }
  }

  async function publishDrafts() {
    if (!window.confirm(`确认将选中的 ${drafts.length} 张草稿发布至公开照片墙？`)) return
    if (await run(() => publishBatch(drafts.map((photo) => photo.id)))) setSelectedIds([])
  }

  return <section className="photo-library" aria-label="历史照片库">
    <div className="panel-heading">
      <h2>历史照片 <small>{visible.length} 张</small></h2>
      <select aria-label="发布状态" value={status} disabled={disabled} onChange={(event) => {
        setStatus(event.target.value)
        setSelectedIds([])
      }}>
        <option value="">全部状态</option><option value="draft">草稿</option><option value="published">已发布</option>
      </select>
    </div>
    {!!visible.length && <div className="library-toolbar">
      <input value={value} disabled={disabled} aria-label="批量追加标签" placeholder="追加标签，例如：夏日，海边"
        onChange={(event) => setValue(event.target.value)} />
      <button disabled={disabled || !selected.size || !tags.length}
        onClick={appendTags}>追加标签 ({selected.size})</button>
      <button className="primary-action" disabled={disabled || !drafts.length}
        onClick={publishDrafts}>发布草稿 ({drafts.length})</button>
    </div>}
    {loading && <p role="status">正在读取历史照片…</p>}
    {(loadError || error) && <p role="alert">{loadError || error} {loadError && <button onClick={onRefresh}>重新加载</button>}</p>}
    {!loading && !loadError && !visible.length && <p className="empty">暂无照片</p>}
    <div className="library-grid">{visible.map((photo) =>
      <ManagedPhotoCard key={photo.id} photo={photo} selected={selected.has(photo.id)}
        onSelect={toggle} disabled={disabled} onReplaceTags={(tags) => run(() => updatePhotoTags([photo.id], tags, 'replace'))} />
    )}</div>
  </section>
}
