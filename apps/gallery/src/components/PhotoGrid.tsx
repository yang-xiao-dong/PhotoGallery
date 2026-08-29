"use client";

import { useSyncExternalStore } from "react";
import type { GalleryPhoto } from "@photo-gallery/contracts";
import { GalleryModeSwitcher } from "./GalleryModeSwitcher";
import styles from "./PhotoGrid.module.css";
import { PhotoCard } from "./PhotoCard";

export type GalleryMode = "drift" | "gallery" | "masonry";
const preferenceKey = "photo-gallery-view-mode";
const preferenceEvent = "photo-gallery-view-mode-change";

function getSavedMode(): GalleryMode {
  const savedMode = window.localStorage.getItem(preferenceKey);
  return savedMode === "gallery" || savedMode === "masonry" ? savedMode : "drift";
}

function subscribeToMode(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(preferenceEvent, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(preferenceEvent, callback);
  };
}

export function PhotoGrid({ photos }: { photos: GalleryPhoto[] }) {
  const mode = useSyncExternalStore<GalleryMode>(subscribeToMode, getSavedMode, () => "drift");

  function selectMode(nextMode: GalleryMode) {
    window.localStorage.setItem(preferenceKey, nextMode);
    window.dispatchEvent(new Event(preferenceEvent));
  }

  return <><GalleryModeSwitcher mode={mode} onChange={selectMode} /><section className={`photo-grid ${styles.grid} ${styles[mode]}`} aria-label="照片列表">{photos.map((photo, index) => <PhotoCard key={photo.id} photo={photo} index={index} />)}</section></>;
}
