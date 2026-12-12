import { notFound } from "next/navigation";
import { ArticlePreview } from "@/components/ArticlePreview";
import { EmptyGallery } from "@/components/EmptyGallery";
import { GalleryHeader } from "@/components/GalleryHeader";
import { getArticles } from "@/lib/gallery-api";
import { copy, isLocale } from "@/lib/locale";
import styles from "./articles.module.css";

export default async function Articles({ params }: PageProps<"/[lang]/articles">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const articles = await getArticles();
  return (
    <>
      <GalleryHeader lang={lang} path="/articles" />
      <main>
        {articles.length ? (
          <>
            <h1 className={styles.heading}>{copy[lang].articles}</h1>
            {articles.map((article, index) => (
              <ArticlePreview key={article.id} lang={lang} article={article} first={index === 0} />
            ))}
          </>
        ) : <EmptyGallery lang={lang} articles />}
      </main>
    </>
  );
}
