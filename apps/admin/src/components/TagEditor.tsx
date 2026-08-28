import { useState } from 'react'

interface TagEditorProps { tags: string[]; onChange: (tags: string[]) => void; disabled: boolean }

export function TagEditor({ tags, onChange, disabled }: TagEditorProps) {
  const [value, setValue] = useState('')
  function addTag() {
    const normalized = value.trim().replace(/\s+/g, ' ')
    if (normalized && !tags.includes(normalized)) onChange([...tags, normalized])
    setValue('')
  }
  return (
    <section className="panel tag-editor">
      <div className="step-number">02</div>
      <div className="panel-heading"><h2>批量 Tag</h2><span>{tags.length} 个</span></div>
      <div className="tag-entry">
        <input value={value} disabled={disabled} placeholder="例如：海边" aria-label="新 Tag" onChange={(event) => setValue(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ',') { event.preventDefault(); addTag() } }} />
        <button type="button" onClick={addTag} disabled={disabled || !value.trim()}>添加</button>
      </div>
      <div className="tag-list" aria-live="polite">
        {tags.map((tag) => <button type="button" className="tag-chip" key={tag} disabled={disabled} onClick={() => onChange(tags.filter((item) => item !== tag))} aria-label={`移除 Tag ${tag}`}>{tag}<span>×</span></button>)}
        {tags.length === 0 && <p>按回车或逗号添加 Tag。</p>}
      </div>
    </section>
  )
}
