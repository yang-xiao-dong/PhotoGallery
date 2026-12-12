import { useEffect, useRef } from 'react'
import type { PendingPhoto } from '../types/pending-photo'
import { ToolIcon } from './ToolIcon'

interface PhotoPickerProps {
  photos: PendingPhoto[]
  onChange: (files: File[]) => void
  onRotate: (id: string, direction: -1 | 1) => void
  onRemove: (id: string) => void
  disabled: boolean
}

function PreviewImage({ photo, index }: { photo: PendingPhoto; index: number }) {
  const image = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const url = URL.createObjectURL(photo.file)
    if (image.current) image.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [photo.file])

  return <img ref={image} alt={`待上传照片 ${index + 1}`} style={{ transform: `rotate(${photo.rotation}deg)` }} />
}

export function PhotoPicker({ photos, onChange, onRotate, onRemove, disabled }: PhotoPickerProps) {
  return (
    <section className="photo-picker">
      <div className="panel-heading"><h2>照片入库</h2><small>{photos.length} 张</small></div>
      <label className="drop-zone">
        <input type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/tiff"
          multiple disabled={disabled} onChange={(event) => {
            onChange(Array.from(event.target.files ?? []))
            event.target.value = ''
          }} />
        <strong>{photos.length ? '重新选择照片' : '选择或拖入照片'}</strong>
        <small>单张不超过 30 MB · 最多 50 张</small>
      </label>
      {photos.length > 0 && <div className="preview-grid" aria-label="待上传照片预览">
        {photos.map((photo, index) => <article className="preview-card" key={photo.id}>
          <PreviewImage photo={photo} index={index} />
          <small title={photo.file.name}>{photo.file.name}</small>
          <div className="actions">
            <button onClick={() => onRotate(photo.id, -1)} disabled={disabled} title="向左旋转"
              aria-label={`照片 ${index + 1} 向左旋转 90 度`}><ToolIcon name="RotateCcw" /></button>
            <button onClick={() => onRotate(photo.id, 1)} disabled={disabled} title="向右旋转"
              aria-label={`照片 ${index + 1} 向右旋转 90 度`}><ToolIcon name="RotateCw" /></button>
            <button onClick={() => onRemove(photo.id)} disabled={disabled} title="移除照片"
              aria-label={`移除照片 ${index + 1}`}><ToolIcon name="X" /></button>
          </div>
        </article>)}
      </div>}
    </section>
  )
}
