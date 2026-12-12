export const locales = { zh: "中文", en: "EN", de: "DE" };
export type Locale = keyof typeof locales;

export function isLocale(value: string): value is Locale {
  return Object.hasOwn(locales, value);
}

export const copy = {
  zh: {
    site: "光落下的地方", photos: "照片", articles: "主题文章", language: "语言",
    topics: "主题", mode: "浏览方式", drift: "漫游", gallery: "画廊", masonry: "瀑布",
    photo: "照片", open: "放大查看", close: "关闭", previous: "上一张", next: "下一张",
    empty: "暂无已发布的照片", noArticles: "暂无已发布的文章", retry: "重试",
    unavailable: "内容暂时无法加载", noImage: "图片暂时无法加载",
  },
  en: {
    site: "Where Light Falls", photos: "Photos", articles: "Essays", language: "Language",
    topics: "Topics", mode: "View", drift: "Drift", gallery: "Gallery", masonry: "Masonry",
    photo: "Photo", open: "Enlarge", close: "Close", previous: "Previous photo", next: "Next photo",
    empty: "No photos published yet", noArticles: "No essays published yet", retry: "Try again",
    unavailable: "Content is temporarily unavailable", noImage: "Image unavailable",
  },
  de: {
    site: "Wo Licht fällt", photos: "Fotos", articles: "Fotoessays", language: "Sprache",
    topics: "Themen", mode: "Ansicht", drift: "Einzeln", gallery: "Galerie", masonry: "Mosaik",
    photo: "Foto", open: "Vergrößern", close: "Schließen", previous: "Vorheriges Foto", next: "Nächstes Foto",
    empty: "Noch keine Fotos veröffentlicht", noArticles: "Noch keine Fotoessays veröffentlicht", retry: "Erneut versuchen",
    unavailable: "Inhalte sind vorübergehend nicht verfügbar", noImage: "Bild nicht verfügbar",
  },
};

export function countPhotos(lang: Locale, count: number) {
  if (lang === "zh") return `${count} 张照片`;
  return `${count} ${count === 1 ? copy[lang].photo : copy[lang].photos}`;
}

export function tagLabel(tag: string) {
  return tag.startsWith("#") ? tag : `#${tag}`;
}

export function tagPath(tag?: string) {
  return tag ? `?tag=${encodeURIComponent(tag)}` : "";
}
