"use client";

import type { GalleryMode } from "./PhotoGrid";
import styles from "./PhotoGrid.module.css";

const modes: { id: GalleryMode; label: string; description: string }[] = [
  { id: "drift", label: "漫游", description: "一张接一张地观看" },
  { id: "gallery", label: "Gallery", description: "规整地观看一组作品" },
  { id: "masonry", label: "瀑布", description: "高密度浏览全部照片" },
];

export function GalleryModeSwitcher({ mode, onChange }: { mode: GalleryMode; onChange: (mode: GalleryMode) => void }) {
  return <nav className={styles.controls} aria-label="照片浏览方式">
    {modes.map((item) => <button key={item.id} type="button" className={mode === item.id ? styles.active : ""} aria-pressed={mode === item.id} title={item.description} onClick={() => onChange(item.id)}>
      <span className={`${styles.icon} ${styles[`${item.id}Icon`]}`} aria-hidden="true"><i /><i /><i /></span><span>{item.label}</span>
    </button>)}
  </nav>;
}
