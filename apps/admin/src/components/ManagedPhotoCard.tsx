import type { ManagedPhoto } from '@photo-gallery/contracts'
import { useState } from 'react'
import { mediaUrl } from '../api/admin-api'
import { parseTags } from '../types/pending-photo'

interface ManagedPhotoCardProps {
  photo: ManagedPhoto
  selected: boolean
  onSelect: (id: string) => void
  onReplaceTags: (tags: string[]) => Promise<boolean>
  disabled: boolean
}

export function ManagedPhotoCard({ photo, selected, onSelect, onReplaceTags, disabled }: ManagedPhotoCardProps) {
  const [input, setInput] = useState<string | null>(null)
  const value = input ?? photo.tags.join(', ')
  const tags = parseTags(value)

  return <article className="library-card">
    <label>
      <img loading="lazy" src={mediaUrl(photo.variants.thumb)} alt={photo.tags.join('、')} />
      <span>
        <input type="checkbox" checked={selected} disabled={disabled} onChange={() => onSelect(photo.id)} />
        {photo.status === 'published' ? '已发布' : '草稿'}
      </span>
    </label>
    <form className="inline-tag-editor" onSubmit={async (event) => {
      event.preventDefault()
      if (await onReplaceTags(tags)) setInput(null)
    }}>
      <input value={value} disabled={disabled} aria-label="照片标签，以逗号分隔"
        onChange={(event) => setInput(event.target.value)} />
      <button disabled={disabled || !tags.length || value === photo.tags.join(', ')}>保存</button>
    </form>
  </article>
}
