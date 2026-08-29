import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArticlePhotoBlock } from "@/components/ArticlePhotoBlock";
import { getArticle } from "@/lib/gallery-api";
import styles from "./page.module.css";

export default async function ArticlePage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const article = await getArticle((await params).id);
  if (!article) notFound();
  return <main className={styles.page}><Link href="/" className={styles.back}>← PHOTO NOTES</Link><header><p>{article.themeTag ? `#${article.themeTag}` : "PHOTO ESSAY"}</p><h1>{article.title}</h1>{article.introduction && <div>{article.introduction}</div>}</header><section>{article.blocks.map((block, index) => <ArticlePhotoBlock key={block.id} block={block} index={index} />)}</section></main>;
}
