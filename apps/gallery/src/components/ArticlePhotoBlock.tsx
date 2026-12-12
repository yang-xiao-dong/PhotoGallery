import type { ArticlePhotoBlock as Block } from "@photo-gallery/contracts";
import { copy, type Locale } from "@/lib/locale";
import { Icon } from "./Icon";
import { PhotoImage } from "./PhotoImage";
import styles from "./ArticlePhotoBlock.module.css";

interface Props { block: Block; index: number; lang: Locale; onOpen: () => void }

export function ArticlePhotoBlock({ block, index, lang, onOpen }: Props) {
  const { photo, title, caption } = block;
  const alt = title || `${copy[lang].photo} ${index + 1}`;
  return (
    <figure className={styles.block}>
      <button className="frame" type="button" style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
        aria-label={`${copy[lang].open} · ${alt}`} onClick={onOpen}>
        <PhotoImage lang={lang} photo={photo} alt={alt} eager={index === 0} />
        <span className="expand"><Icon name="Expand" /></span>
      </button>
      <figcaption>
        <span>{String(index + 1).padStart(2, "0")}</span>
        <div>{title && <h2>{title}</h2>}{caption && <p>{caption}</p>}</div>
      </figcaption>
    </figure>
  );
}
