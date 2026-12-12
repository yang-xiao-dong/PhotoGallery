import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticlePhotos } from "@/components/ArticlePhotos";
import { GalleryHeader } from "@/components/GalleryHeader";
import { Icon } from "@/components/Icon";
import { getArticle } from "@/lib/gallery-api";
import { copy, countPhotos, isLocale, tagLabel, tagPath } from "@/lib/locale";
import styles from "../articles.module.css";

type Props = PageProps<"/[lang]/articles/[id]">;

export async function generateMetadata({ params }: Props) {
  const { id, lang } = await params;
  if (!isLocale(lang)) notFound();
  const article = await getArticle(id);
  return article ? { title: article.title, description: article.introduction } : {};
}

export default async function ArticlePage({ params }: Props) {
  const { id, lang } = await params;
  if (!isLocale(lang)) notFound();
  const article = await getArticle(id);
  if (!article) notFound();

  return (
    <>
      <GalleryHeader lang={lang} path={`/articles/${article.id}`} />
      <main className={styles.detail}>
        <Link href={`/${lang}/articles`} className={styles.back}><Icon name="ArrowLeft" />{copy[lang].articles}</Link>
        <header>
          <div className={styles.byline}>
            {article.themeTag && (
              <Link href={`/${lang}${tagPath(article.themeTag)}`}>{tagLabel(article.themeTag)}</Link>
            )}
            {countPhotos(lang, article.blocks.length)}
          </div>
          <h1>{article.title}</h1>
          {article.introduction && <p>{article.introduction}</p>}
        </header>
        <ArticlePhotos lang={lang} blocks={article.blocks} />
      </main>
    </>
  );
}
