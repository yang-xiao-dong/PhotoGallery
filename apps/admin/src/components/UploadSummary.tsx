interface UploadSummaryProps { fileCount: number; tags: string[]; state: 'idle' | 'uploading' | 'draft' | 'publishing' | 'published' | 'error'; message: string; onUpload: () => void; onPublish: () => void; onReset: () => void }

export function UploadSummary({ fileCount, tags, state, message, onUpload, onPublish, onReset }: UploadSummaryProps) {
  return (
    <section className="summary-bar" aria-live="polite">
      <div><span className={`status-dot status-${state}`} /><strong>{message}</strong><small>{fileCount} 张照片 · {tags.length} 个 Tag · 默认草稿</small></div>
      <div className="summary-actions">
        {state === 'draft' && <button className="primary-action" onClick={onPublish}>确认发布</button>}
        {state === 'published' && <button className="secondary-action" onClick={onReset}>添加下一批</button>}
        {(state === 'idle' || state === 'error') && <button className="primary-action" onClick={onUpload} disabled={fileCount === 0 || tags.length === 0}>保存为草稿</button>}
      </div>
    </section>
  )
}
