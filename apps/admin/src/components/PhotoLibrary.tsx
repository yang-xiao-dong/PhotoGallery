import { useState } from 'react'
import type { ManagedPhoto } from '@photo-gallery/contracts'
import { ManagedPhotoCard } from './ManagedPhotoCard'

interface PhotoLibraryProps {
  photos: ManagedPhoto[]
  busy: boolean
  mediaUrl: (path: string) => string
  onAppendTags: (photoIds: string[], tags: string[]) => Promise<void>
  onReplaceTags: (photoId: string, tags: string[]) => Promise<void>
}

export function PhotoLibrary({ photos, busy, mediaUrl, onAppendTags, onReplaceTags }: PhotoLibraryProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [value, setValue] = useState('')
  const selected = new Set(selectedIds)
  const tags = value.split(',').map((tag) => tag.trim()).filter(Boolean)
  const toggle = (photoId: string) => setSelectedIds((current) => current.includes(photoId) ? current.filter((id) => id !== photoId) : [...current, photoId])
  const appendTags = async () => {
    if (selectedIds.length === 0 || tags.length === 0) return
    await onAppendTags(selectedIds, tags)
    setSelectedIds([])
    setValue('')
  }
  return <section className="photo-library" aria-label="历史照片库">
    <div className="library-heading"><div><p className="eyebrow">PHOTO LIBRARY</p><h2>历史照片</h2></div><span>{photos.length} 张</span></div>
    <div className="library-toolbar"><input value={value} disabled={busy} placeholder="为已选照片追加 Tag，例如：夏日，海边" onChange={(event) => setValue(event.target.value)} /><button type="button" className="primary-action" disabled={busy || selectedIds.length === 0 || tags.length === 0} onClick={() => void appendTags()}>为已选 {selectedIds.length} 张追加标签</button></div>
    <div className="library-grid">{photos.map((photo) => <ManagedPhotoCard key={photo.id} photo={photo} selected={selected.has(photo.id)} mediaUrl={mediaUrl} onSelect={toggle} onReplaceTags={onReplaceTags} disabled={busy} />)}</div>
  </section>
}
