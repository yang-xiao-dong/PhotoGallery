import Link from "next/link";
interface TagNavigationProps { tags: string[]; selectedTag?: string }
export function TagNavigation({ tags, selectedTag }: TagNavigationProps) {
  return <nav className="tag-navigation" aria-label="照片主题">{tags.map((tag) => <Link key={tag} href={`/?tag=${encodeURIComponent(tag)}`} className={tag === selectedTag ? "active" : undefined} aria-current={tag === selectedTag ? "page" : undefined}>#{tag}</Link>)}</nav>;
}
