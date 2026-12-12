import { useState } from 'react'
import type { Article, ArticlePhotoBlock, ManagedPhoto } from '@photo-gallery/contracts'
import { mediaUrl } from '../api/admin-api'
import { createLocalId } from '../types/pending-photo'
import { ToolIcon } from './ToolIcon'

interface ArticlePhotosProps {
  photos: ManagedPhoto[]
  article: Article
  onChange: (blocks: ArticlePhotoBlock[]) => void
}

export function ArticlePhotos({ photos, article, onChange }: ArticlePhotosProps) {
  const [tag, setTag] = useState('')
  const tags = [...new Set(photos.flatMap((photo) => photo.tags))]
  const activeTag = tags.includes(tag) ? tag : ''
  const candidates = photos.filter((photo) => !activeTag || photo.tags.includes(activeTag))
  const { blocks } = article

  function insert(photo: ManagedPhoto) {
    onChange([...blocks, {
      id: createLocalId(), photoId: photo.id, position: (blocks.length + 1) * 100,
      title: '', caption: '', photo,
    }])
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction
    const next = [...blocks]
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange(next)
  }

  function edit(index: number, patch: Partial<ArticlePhotoBlock>) {
    onChange(blocks.map((item, i) => i === index ? { ...item, ...patch } : item))
  }

  return <div className="article-photos">
    <section>
      <div className="panel-heading">
        <h3>选取照片</h3>
        <select value={activeTag} aria-label="按标签筛选照片" onChange={(event) => setTag(event.target.value)}>
          <option value="">所有已发布照片</option>
          {tags.map((item) => <option key={item}>{item}</option>)}
        </select>
      </div>
      {!candidates.length && <p className="empty">暂无已发布照片</p>}
      <div className="article-picker">
        {candidates.map((photo, index) => <button key={photo.id} onClick={() => insert(photo)}
          aria-label={`插入照片 ${index + 1}：${photo.tags.join('、')}`}>
          <img loading="lazy" src={mediaUrl(photo.variants.thumb)} alt="" />
          <small>{photo.tags.map((tag) => tag.startsWith('#') ? tag : '#' + tag).join(' ')}</small>
        </button>)}
      </div>
    </section>
    <section>
      <div className="panel-heading"><h3>文章照片</h3><small>{blocks.length} 张</small></div>
      {!blocks.length && <p className="empty">暂无照片</p>}
      {blocks.map((block, index) => <article key={block.id} className="article-block">
        <img src={mediaUrl(block.photo.variants.thumb)} alt={`第 ${index + 1} 张照片`} />
        <div>
          <input value={block.title} placeholder="作品标题" aria-label={`作品 ${index + 1} 标题`}
            onChange={(e) => edit(index, { title: e.target.value })} />
          <textarea value={block.caption} placeholder="照片说明" aria-label={`作品 ${index + 1} 说明`}
            onChange={(e) => edit(index, { caption: e.target.value })} />
        </div>
        <div className="actions">
          <button onClick={() => move(index, -1)} disabled={index === 0} title="上移"><ToolIcon name="ArrowUp" /></button>
          <button onClick={() => move(index, 1)} disabled={index === blocks.length - 1} title="下移"><ToolIcon name="ArrowDown" /></button>
          <button onClick={() => onChange(blocks.filter((item) => item.id !== block.id))}
            disabled={article.status === 'published' && blocks.length === 1} title="移除引用"><ToolIcon name="X" /></button>
        </div>
      </article>)}
    </section>
  </div>
}
