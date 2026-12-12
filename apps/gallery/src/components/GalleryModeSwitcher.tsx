import { copy, type Locale } from "@/lib/locale";
import { Icon } from "./Icon";
import styles from "./PhotoGrid.module.css";

const modes = [
  { id: "drift", icon: "Square" },
  { id: "gallery", icon: "Grid2x2" },
  { id: "masonry", icon: "Columns3" },
] as const;

export type GalleryMode = typeof modes[number]["id"];
interface Props { mode: GalleryMode; lang: Locale; onChange: (mode: GalleryMode) => void }

export function GalleryModeSwitcher({ mode, lang, onChange }: Props) {
  const t = copy[lang];
  return (
    <nav className={styles.controls} aria-label={t.mode}>
      {modes.map(({ id, icon }) => (
        <button key={id} type="button" aria-pressed={mode === id} title={t[id]}
          aria-label={t[id]} onClick={() => onChange(id)}>
          <Icon name={icon} size={17} /><span>{t[id]}</span>
        </button>
      ))}
    </nav>
  );
}
