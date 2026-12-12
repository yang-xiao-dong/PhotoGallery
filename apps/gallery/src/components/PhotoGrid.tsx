"use client";

import { useState, useSyncExternalStore } from "react";
import type { GalleryPhoto } from "@photo-gallery/contracts";
import { countPhotos, tagLabel, type Locale } from "@/lib/locale";
import { GalleryModeSwitcher, type GalleryMode } from "./GalleryModeSwitcher";
import { PhotoCard } from "./PhotoCard";
import { PhotoViewer } from "./PhotoViewer";
import styles from "./PhotoGrid.module.css";

const preferenceKey = "photo-gallery-view-mode";
const preferenceEvent = "photo-gallery-view-mode-change";
let temporaryMode: GalleryMode | undefined;

function getSavedMode(): GalleryMode {
  if (temporaryMode) return temporaryMode;
  try {
    const saved = window.localStorage.getItem(preferenceKey);
    if (saved === "gallery" || saved === "drift") return saved;
  } catch { /* Storage may be disabled. */ }
  return "masonry";
}

function selectMode(mode: GalleryMode) {
  try {
    window.localStorage.setItem(preferenceKey, mode);
    temporaryMode = undefined;
  } catch {
    temporaryMode = mode;
  }
  window.dispatchEvent(new Event(preferenceEvent));
}

function subscribeToMode(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(preferenceEvent, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(preferenceEvent, callback);
  };
}

interface Props { photos: GalleryPhoto[]; lang: Locale; selected: string }

export function PhotoGrid({ photos, lang, selected }: Props) {
  const [viewing, setViewing] = useState<number | null>(null);
  const mode = useSyncExternalStore<GalleryMode>(subscribeToMode, getSavedMode, () => "masonry");

  return (
    <>
      <div className={styles.toolbar}>
        <div><h1>{tagLabel(selected)}</h1><span>{countPhotos(lang, photos.length)}</span></div>
        <GalleryModeSwitcher mode={mode} lang={lang} onChange={selectMode} />
      </div>
      <section className={styles[mode]} aria-label={selected}>
        {photos.map((photo, index) => (
          <PhotoCard key={photo.id} photo={photo} index={index} lang={lang} onOpen={() => setViewing(index)} />
        ))}
      </section>
      {viewing !== null && <PhotoViewer photos={photos} initial={viewing} lang={lang} onClose={() => setViewing(null)} />}
    </>
  );
}
