interface UploadSummaryProps {
  fileCount: number
  tagCount: number
  draft: boolean
  published: boolean
  operation: string
  error: string
  onUpload: () => void
  onPublish: () => void
  onReset: () => void
}

export function UploadSummary({ fileCount, tagCount, draft, published, operation, error, onUpload, onPublish, onReset }: UploadSummaryProps) {
  const status = published ? '已发布' : draft ? '草稿已保存' : '待入库'
  return (
    <section className="summary-bar" aria-live="polite">
      <div>
        <strong>{operation || status}</strong>
        <small>{fileCount} 张照片 · {tagCount} 个标签</small>
        {error && <p role="alert">{error}</p>}
      </div>
      <div className="actions">
        {draft && <button disabled={!!operation} onClick={onReset}>{published ? '添加下一批' : '稍后发布'}</button>}
        {!published && <button className="primary-action" disabled={!!operation || !fileCount || !tagCount}
          onClick={draft ? onPublish : onUpload}>{draft ? '确认发布' : '保存为草稿'}</button>}
      </div>
    </section>
  )
}
