import Image from "next/image";
import type { GalleryPhoto } from "@photo-gallery/contracts";
import { getMediaUrl } from "@/lib/gallery-api";
interface PhotoCardProps { photo: GalleryPhoto; index: number }
export function PhotoCard({ photo, index }: PhotoCardProps) {
  return <article className="photo-card"><div className="photo-frame" style={{ aspectRatio: `${photo.width} / ${photo.height}` }}><Image src={getMediaUrl(photo.variants.medium)} alt={`照片 ${index + 1}`} fill sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw" priority={index < 2} /></div><div className="photo-meta"><span>{String(index + 1).padStart(2, "0")}</span><div>{photo.tags.map((tag) => <span key={tag}>#{tag}</span>)}</div></div></article>;
}
