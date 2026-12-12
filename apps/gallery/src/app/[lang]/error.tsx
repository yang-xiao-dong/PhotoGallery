"use client";

import { useParams } from "next/navigation";
import { copy, isLocale } from "@/lib/locale";
import { GalleryHeader } from "@/components/GalleryHeader";
import { Icon } from "@/components/Icon";

export default function Unavailable() {
  const { lang } = useParams<{ lang: string }>();
  const locale = isLocale(lang) ? lang : "zh";
  const t = copy[locale];
  return (
    <>
      <GalleryHeader lang={locale} />
      <main className="notice" role="alert">
        <Icon name="ImageOff" size={34} />
        <h1>{t.unavailable}</h1>
        <button type="button" onClick={() => window.location.reload()}><Icon name="RefreshCw" />{t.retry}</button>
      </main>
    </>
  );
}
