import { notFound } from "next/navigation";
import { EmptyGallery } from "@/components/EmptyGallery";
import { GalleryHeader } from "@/components/GalleryHeader";
import { PhotoGrid } from "@/components/PhotoGrid";
import { TagNavigation } from "@/components/TagNavigation";
import { getGallery } from "@/lib/gallery-api";
import { isLocale, tagPath } from "@/lib/locale";

export default async function Home({ params, searchParams }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const { tag } = await searchParams;
  const { tags, selected, photos } = await getGallery(typeof tag === "string" ? tag : undefined);

  return (
    <>
      <GalleryHeader lang={lang} path={tagPath(selected)} />
      <main>
        {selected && <TagNavigation tags={tags} selected={selected} lang={lang} />}
        {photos.length > 0
          ? <PhotoGrid key={selected} photos={photos} lang={lang} selected={selected} />
          : <EmptyGallery lang={lang} />}
      </main>
    </>
  );
}
