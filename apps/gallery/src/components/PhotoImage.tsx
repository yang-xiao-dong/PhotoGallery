"use client";

import { useState } from "react";
import Image from "next/image";
import type { GalleryPhoto } from "@photo-gallery/contracts";
import { copy, type Locale } from "@/lib/locale";
import { Icon } from "./Icon";

interface Props {
  photo: GalleryPhoto;
  alt: string;
  lang: Locale;
  variant?: keyof GalleryPhoto["variants"];
  eager?: boolean;
}

export function PhotoImage({ photo, alt, lang, variant = "medium", eager = false }: Props) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return <span className="image-failure"><Icon name="ImageOff" />{copy[lang].noImage}</span>;
  }

  return (
    <Image fill src={photo.variants[variant]} alt={alt} loading={eager ? "eager" : "lazy"}
      onError={() => setFailed(true)} />
  );
}
