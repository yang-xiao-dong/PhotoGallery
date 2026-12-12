import { parseTags } from '../types/pending-photo'

interface TagEditorProps {
  tags: string[]
  value: string
  onChange: (tags: string[]) => void
  onInput: (value: string) => void
  disabled: boolean
}

export function TagEditor({ tags, value, onChange, onInput, disabled }: TagEditorProps) {
  function addTags() {
    onChange([...new Set([...tags, ...parseTags(value)])])
    onInput('')
  }

  return (
    <section className="tag-editor">
      <div className="panel-heading"><h2>批量标签</h2><small>{tags.length} 个</small></div>
      <div className="tag-entry">
        <input value={value} disabled={disabled} placeholder="夏日，海边" aria-label="新 Tag"
          onChange={(event) => onInput(event.target.value)} onKeyDown={(event) => {
            if (!event.nativeEvent.isComposing && ['Enter', ',', '，'].includes(event.key)) {
              event.preventDefault()
              addTags()
            }
          }} />
        <button type="button" onClick={addTags} disabled={disabled || !parseTags(value).length}>添加</button>
      </div>
      <div className="tag-list" aria-live="polite">
        {tags.map((tag) => <button className="tag-chip" key={tag} disabled={disabled}
          onClick={() => onChange(tags.filter((item) => item !== tag))} aria-label={`移除 Tag ${tag}`}>
          {tag} <span>×</span>
        </button>)}
      </div>
    </section>
  )
}
