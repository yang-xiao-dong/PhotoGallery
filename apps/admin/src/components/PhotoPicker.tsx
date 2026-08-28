import type { PendingPhoto } from '../types/pending-photo'

interface PhotoPickerProps {
  photos: PendingPhoto[];
  onChange: (files: File[]) => void;
  onRotate: (id: string, direction: -1 | 1) => void;
  onRemove: (id: string) => void;
  disabled: boolean;
}

export function PhotoPicker({ photos, onChange, onRotate, onRemove, disabled }: PhotoPickerProps) {
  return (
    <section className="panel photo-picker">
      <div className="step-number">01</div>
      <div className="panel-heading"><h2>选择照片</h2><span>{photos.length} 张</span></div>
      <label className={`drop-zone ${disabled ? 'is-disabled' : ''}`}>
        <input type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/tiff" multiple disabled={disabled} onChange={(event) => onChange(Array.from(event.target.files ?? []))} />
        <strong>{photos.length ? '重新选择一批照片' : '点击选择一批照片'}</strong>
        <small>单张不超过 30 MB，最多 50 张</small>
      </label>
      {photos.length > 0 && <div className="preview-grid" aria-label="待上传照片预览">
        {photos.map((photo, index) => <article className="preview-card" key={photo.id}>
          <div className="preview-image"><img src={photo.previewUrl} alt={`待上传照片 ${index + 1}`} style={{ transform: `rotate(${photo.rotation}deg)` }} /></div>
          <div className="preview-info"><span title={photo.file.name}>{photo.file.name}</span><small>{photo.rotation === 0 ? '原始方向' : `已旋转 ${photo.rotation}°`}</small></div>
          <div className="preview-actions">
            <button type="button" onClick={() => onRotate(photo.id, -1)} disabled={disabled} aria-label={`照片 ${index + 1} 向左旋转 90 度`}>↶</button>
            <button type="button" onClick={() => onRotate(photo.id, 1)} disabled={disabled} aria-label={`照片 ${index + 1} 向右旋转 90 度`}>↷</button>
            <button type="button" onClick={() => onRemove(photo.id)} disabled={disabled} aria-label={`移除照片 ${index + 1}`}>×</button>
          </div>
        </article>)}
      </div>}
    </section>
  )
}
