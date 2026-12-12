import Link from "next/link";
import type { ArticleSummary } from "@photo-gallery/contracts";
import { countPhotos, tagLabel, type Locale } from "@/lib/locale";
import { Icon } from "./Icon";
import { PhotoImage } from "./PhotoImage";
import styles from "@/app/[lang]/articles/articles.module.css";

interface Props { article: ArticleSummary; lang: Locale; first: boolean }

export function ArticlePreview({ article, lang, first }: Props) {
  return (
    <Link href={`/${lang}/articles/${article.id}`} className={styles.preview}>
      {article.cover && (
        <div className={styles.cover}>
          <PhotoImage photo={article.cover} alt="" lang={lang} eager={first} />
        </div>
      )}
      <div>
        <div className={styles.byline}>
          {article.themeTag && <span>{tagLabel(article.themeTag)}</span>}
          {countPhotos(lang, article.photoCount)}
        </div>
        <h2>{article.title} <Icon name="ArrowUpRight" size={22} /></h2>
        {article.introduction && <p>{article.introduction}</p>}
      </div>
    </Link>
  );
}
