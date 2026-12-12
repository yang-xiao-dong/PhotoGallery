import Link from "next/link";
import { copy, type Locale } from "@/lib/locale";
import { Icon } from "./Icon";

export function EmptyGallery({ lang, articles = false }: { lang: Locale; articles?: boolean }) {
  const t = copy[lang];
  return (
    <section className="notice">
      <Icon name={articles ? "BookOpen" : "Images"} size={34} />
      <h1>{articles ? t.noArticles : t.empty}</h1>
      <Link href={articles ? `/${lang}` : `/${lang}/articles`}>
        {articles ? t.photos : t.articles}<Icon name="ArrowUpRight" />
      </Link>
    </section>
  );
}
