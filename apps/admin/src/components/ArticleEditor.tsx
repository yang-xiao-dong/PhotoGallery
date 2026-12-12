import { useEffect, useState } from 'react'
import type { Article, ManagedPhoto } from '@photo-gallery/contracts'
import { createArticle, errorMessage, listArticles, publishArticle, saveArticle } from '../api/admin-api'
import { ArticlePhotos } from './ArticlePhotos'

const publicUrl = (import.meta.env.VITE_GALLERY_APP_URL ?? 'http://localhost:3000').replace(/\/$/, '')
const emptyDraft = { title: '', introduction: '', themeTag: null }

interface ArticleEditorProps {
  photos: ManagedPhoto[]
  libraryError: string
  onRefresh: () => void
}

export function ArticleEditor({ photos, libraryError, onRefresh }: ArticleEditorProps) {
  const [articles, setArticles] = useState<Article[]>([])
  const [working, setWorking] = useState<Article | null>(null)
  const [draft, setDraft] = useState<Pick<Article, 'title' | 'introduction' | 'themeTag'>>(emptyDraft)
  const [operation, setOperation] = useState('正在加载文章…')
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const fields = working ?? draft
  const published = working?.status === 'published'
  const available = photos.filter((photo) => photo.status === 'published')
  const tags = [...new Set(available.flatMap((photo) => photo.tags))]
  if (fields.themeTag && !tags.includes(fields.themeTag)) tags.push(fields.themeTag)
  const dirty = working ? !articles.includes(working) : draft !== emptyDraft
  const canSave = fields.title.trim() && (!published || working?.blocks.length)

  useEffect(() => {
    if (!dirty) return
    const warnBeforeLeaving = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warnBeforeLeaving)
    return () => window.removeEventListener('beforeunload', warnBeforeLeaving)
  }, [dirty])

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    listArticles(signal)
      .then(({ articles }) => {
        if (signal.aborted) return
        setArticles(articles)
        setWorking(articles[0] ?? null)
      })
      .catch((error) => { if (!signal.aborted) setError(errorMessage(error)) })
      .finally(() => { if (!signal.aborted) setOperation('') })
    return () => controller.abort()
  }, [revision])

  function select(id: string) {
    if (dirty && !window.confirm('放弃当前文章未保存的修改？')) return
    setError('')
    setWorking(articles.find((item) => item.id === id) ?? null)
    setDraft(emptyDraft)
  }

  function update(patch: Partial<typeof draft>) {
    if (working) setWorking({ ...working, ...patch })
    else setDraft({ ...draft, ...patch })
  }

  function accept(saved: Article) {
    setArticles((current) => [saved, ...current.filter((item) => item.id !== saved.id)])
    setWorking(saved)
    setDraft(emptyDraft)
  }

  async function persist(publish = false) {
    setError('')
    setOperation('正在保存…')
    try {
      if (!working) return accept(await createArticle(draft))
      if (dirty) accept(await saveArticle(working))
      if (publish) {
        setOperation('正在发布…')
        accept(await publishArticle(working.id))
      }
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setOperation('')
    }
  }

  if (!articles.length && error && !dirty) return <p role="alert">{error} <button onClick={() => {
    setOperation('正在加载文章…')
    setError('')
    setRevision(revision + 1)
  }}>重新加载</button></p>

  return <fieldset className="article-editor" aria-label="文章编辑器" disabled={!!operation}>
    <div className="panel-heading">
      <h2>主题文章</h2>
      <select value={working?.id ?? ''} aria-label="切换文章" onChange={(event) => select(event.target.value)}>
        <option value="">新建文章</option>
        {articles.map((article) => <option key={article.id} value={article.id}>
          {article.status === 'published' ? '已发布' : '草稿'} · {article.title}
        </option>)}
      </select>
    </div>
    <div className="article-fields">
      <input value={fields.title} aria-label="文章标题" placeholder="文章标题" onChange={(e) => update({ title: e.target.value })} />
      <select aria-label="主题标签" value={fields.themeTag ?? ''} onChange={(e) => update({ themeTag: e.target.value || null })}>
        <option value="">主题标签（可选）</option>
        {tags.map((tag) => <option key={tag}>{tag}</option>)}
      </select>
      <textarea value={fields.introduction} placeholder="开场说明" aria-label="文章开场说明"
        onChange={(e) => update({ introduction: e.target.value })} />
    </div>
    <div className="article-actions">
      <span role="status">{operation || (dirty ? '未保存' : working && (published ? '已发布' : '草稿已保存'))}</span>
      <div className="actions">
        <button className="primary-action" disabled={!canSave || !dirty}
          onClick={() => persist()}>{!working ? '创建文章' : published ? '更新公开页' : '保存'}</button>
        {working && !published && <button disabled={!canSave || !working.blocks.length}
          onClick={() => persist(true)}>发布</button>}
        {working && published && <a href={`${publicUrl}/articles/${working.id}`} target="_blank" rel="noreferrer">查看公开页</a>}
      </div>
    </div>
    {error && <p role="alert">{error}</p>}
    {libraryError && <p role="alert">{libraryError} <button onClick={onRefresh}>重新加载照片</button></p>}
    {working && <ArticlePhotos key={working.id} photos={available} article={working}
      onChange={(blocks) => setWorking({ ...working, blocks })} />}
  </fieldset>
}
