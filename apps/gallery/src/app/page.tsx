import { connection } from "next/server";
import { EmptyGallery } from "@/components/EmptyGallery";
import { GalleryHeader } from "@/components/GalleryHeader";
import { PhotoGrid } from "@/components/PhotoGrid";
import { TagNavigation } from "@/components/TagNavigation";
import { getPhotosByTag, getTags } from "@/lib/gallery-api";
import styles from "./page.module.css";

interface HomeProps { searchParams: Promise<{ tag?: string }> }

export default async function Home({ searchParams }: HomeProps) {
  await connection();
  const requestedTag = (await searchParams).tag;
  const tags = await getTags();
  const selectedTag = requestedTag && tags.includes(requestedTag) ? requestedTag : tags[0];
  const photos = selectedTag ? await getPhotosByTag(selectedTag) : [];
  return <main className={styles.page}>
    <GalleryHeader photoCount={photos.length} selectedTag={selectedTag} />
    <TagNavigation tags={tags} selectedTag={selectedTag} />
    {photos.length > 0 ? <PhotoGrid photos={photos} /> : <EmptyGallery />}
    <footer className={styles.footer}><span>PHOTO NOTES</span><span>照片会因新的 Tag 再次相遇。</span></footer>
  </main>;
}
