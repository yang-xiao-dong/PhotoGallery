"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { GalleryPhoto } from "@photo-gallery/contracts";
import { copy, type Locale } from "@/lib/locale";
import { Icon } from "./Icon";
import { PhotoImage } from "./PhotoImage";
import styles from "./PhotoViewer.module.css";

interface Props {
  photos: GalleryPhoto[];
  initial: number;
  lang: Locale;
  onClose: () => void;
}

export function PhotoViewer({ photos, initial, lang, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [index, setIndex] = useState(initial);
  const t = copy[lang];
  const photo = photos[index];

  useLayoutEffect(() => {
    const element = dialog.current!;
    const trigger = document.activeElement;
    element.showModal();
    return () => {
      element.close();
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true });
    };
  }, []);

  function move(delta: number) {
    setIndex(current => (current + delta + photos.length) % photos.length);
  }

  return (
    <dialog ref={dialog} className={styles.viewer} aria-label={t.photos}
      onCancel={onClose}
      onKeyDown={event => {
        if (event.key === "ArrowLeft") move(-1);
        if (event.key === "ArrowRight") move(1);
      }}>
      <button type="button" className={styles.close} title={t.close} aria-label={t.close} onClick={onClose}>
        <Icon name="X" size={24} />
      </button>
      <div className={styles.stage}
        onTouchStart={({ touches }) => {
          touch.current = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null;
        }}
        onTouchEnd={({ changedTouches }) => {
          if (!touch.current) return;
          const dx = changedTouches[0].clientX - touch.current.x;
          const dy = changedTouches[0].clientY - touch.current.y;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1);
          touch.current = null;
        }}>
        <PhotoImage key={photo.id} photo={photo} variant="large" eager lang={lang} alt={`${t.photo} ${index + 1}`} />
      </div>
      <span className={styles.count} aria-live="polite">{index + 1} / {photos.length}</span>
      {photos.length > 1 && <>
        <button type="button" className={styles.previous} title={t.previous} aria-label={t.previous} onClick={() => move(-1)}>
          <Icon name="ChevronLeft" size={28} />
        </button>
        <button type="button" className={styles.next} title={t.next} aria-label={t.next} onClick={() => move(1)}>
          <Icon name="ChevronRight" size={28} />
        </button>
      </>}
    </dialog>
  );
}
