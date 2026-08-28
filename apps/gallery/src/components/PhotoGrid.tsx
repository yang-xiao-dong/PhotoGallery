import type { GalleryPhoto } from "@photo-gallery/contracts";
import { PhotoCard } from "./PhotoCard";
export function PhotoGrid({ photos }: { photos: GalleryPhoto[] }) {
  return <section className="photo-grid" aria-label="照片列表">{photos.map((photo, index) => <PhotoCard key={photo.id} photo={photo} index={index} />)}</section>;
}
