import Image from "next/image";
import type { ArticlePhotoBlock as Block } from "@photo-gallery/contracts";
import { getMediaUrl } from "@/lib/gallery-api";
import styles from "./ArticlePhotoBlock.module.css";

export function ArticlePhotoBlock({ block, index }: { block: Block; index: number }) {
  return <figure className={styles.block}>
    <div className={styles.frame} style={{ aspectRatio: `${block.photo.width} / ${block.photo.height}` }}><Image src={getMediaUrl(block.photo.variants.large)} alt={block.title || `作品 ${index + 1}`} fill sizes="(max-width: 760px) 100vw, 900px" priority={index === 0} /></div>
    <figcaption><span>{String(index + 1).padStart(2, "0")}</span><div>{block.title && <h2>{block.title}</h2>}{block.caption && <p>{block.caption}</p>}</div></figcaption>
  </figure>;
}
