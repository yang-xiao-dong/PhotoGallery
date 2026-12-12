"use client";

import { useState } from "react";
import type { ArticlePhotoBlock as Block } from "@photo-gallery/contracts";
import type { Locale } from "@/lib/locale";
import { ArticlePhotoBlock } from "./ArticlePhotoBlock";
import { PhotoViewer } from "./PhotoViewer";

export function ArticlePhotos({ blocks, lang }: { blocks: Block[]; lang: Locale }) {
  const [viewing, setViewing] = useState<number | null>(null);
  return (
    <>
      {blocks.map((block, index) => (
        <ArticlePhotoBlock key={block.id} block={block} index={index} lang={lang} onOpen={() => setViewing(index)} />
      ))}
      {viewing !== null && (
        <PhotoViewer photos={blocks.map(block => block.photo)} initial={viewing}
          lang={lang} onClose={() => setViewing(null)} />
      )}
    </>
  );
}
