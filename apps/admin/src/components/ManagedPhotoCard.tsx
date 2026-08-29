import type { ManagedPhoto } from '@photo-gallery/contracts'

interface ManagedPhotoCardProps {
  photo: ManagedPhoto
  selected: boolean
  mediaUrl: (path: string) => string
  onSelect: (id: string) => void
  onReplaceTags: (id: string, tags: string[]) => Promise<void>
  disabled: boolean
}

export function ManagedPhotoCard({ photo, selected, mediaUrl, onSelect, onReplaceTags, disabled }: ManagedPhotoCardProps) {
  return <article className="library-card">
    <label className="library-select"><input type="checkbox" checked={selected} disabled={disabled} onChange={() => onSelect(photo.id)} /> 选择</label>
    <img src={mediaUrl(photo.variants.thumb)} alt="历史照片" />
    <div className="library-card-body">
      <small>{photo.status === 'published' ? '已发布' : '草稿'}</small>
      <p>{photo.tags.map((tag) => <span key={tag}>#{tag}</span>)}</p>
      <label className="inline-tag-editor"><span>标签</span><input defaultValue={photo.tags.join(', ')} disabled={disabled} aria-label="照片标签，以逗号分隔" /><button type="button" disabled={disabled} onClick={(event) => {
        const input = event.currentTarget.previousElementSibling as HTMLInputElement
        void onReplaceTags(photo.id, input.value.split(','))
      }}>保存</button></label>
    </div>
  </article>
}
