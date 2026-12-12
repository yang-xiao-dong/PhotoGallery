import Link from "next/link";
import { copy, locales, type Locale } from "@/lib/locale";
import { Icon } from "./Icon";

export function GalleryHeader({ lang, path = "" }: { lang: Locale; path?: string }) {
  const t = copy[lang];
  const articles = path.startsWith("/articles");
  return (
    <header className="masthead">
      <Link href={`/${lang}`} className="wordmark"><Icon name="Aperture" size={32} />{t.site}</Link>
      <nav className="sections">
        <Link href={`/${lang}`} aria-current={!articles ? "page" : undefined}>{t.photos}</Link>
        <Link href={`/${lang}/articles`} aria-current={articles ? "page" : undefined}>{t.articles}</Link>
      </nav>
      <nav className="languages" aria-label={t.language}>
        {Object.entries(locales).map(([code, label]) => (
          <Link key={code} href={`/${code}${path}`} lang={code} hrefLang={code}
            prefetch={false} aria-current={code === lang ? "true" : undefined}>
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
