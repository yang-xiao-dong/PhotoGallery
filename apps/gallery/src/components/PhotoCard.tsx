import Link from "next/link";
import type { GalleryPhoto } from "@photo-gallery/contracts";
import { copy, tagLabel, tagPath, type Locale } from "@/lib/locale";
import { Icon } from "./Icon";
import { PhotoImage } from "./PhotoImage";
import styles from "./PhotoGrid.module.css";

interface Props { photo: GalleryPhoto; index: number; lang: Locale; onOpen: () => void }

export function PhotoCard({ photo, index, lang, onOpen }: Props) {
  const t = copy[lang];
  return (
    <figure className={styles.card}>
      <button className="frame" type="button" style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
        aria-label={`${t.open} · ${t.photo} ${index + 1}`} onClick={onOpen}>
        <PhotoImage photo={photo} alt={photo.tags.join(", ")} lang={lang} eager={index < 3} />
        <span className="expand"><Icon name="Expand" /></span>
      </button>
      <figcaption className={styles.meta}>
        <span>{String(index + 1).padStart(2, "0")}</span>
        {photo.tags.map(tag => (
          <Link key={tag} href={`/${lang}${tagPath(tag)}`} prefetch={false}>{tagLabel(tag)}</Link>
        ))}
      </figcaption>
    </figure>
  );
}
