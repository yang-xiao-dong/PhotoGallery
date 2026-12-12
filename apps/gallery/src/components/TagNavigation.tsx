"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { copy, tagLabel, tagPath, type Locale } from "@/lib/locale";

interface Props { tags: string[]; selected: string; lang: Locale }

export function TagNavigation({ tags, selected, lang }: Props) {
  const active = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const item = active.current;
    const rail = item?.parentElement;
    if (item && rail && rail.scrollWidth > rail.clientWidth) {
      rail.scrollLeft += item.getBoundingClientRect().left - rail.getBoundingClientRect().left
        - (rail.clientWidth - item.offsetWidth) / 2;
    }
  }, [selected]);

  return (
    <nav className="topics" aria-label={copy[lang].topics}>
      {tags.map(tag => (
        <Link key={tag} href={`/${lang}${tagPath(tag)}`} prefetch={false}
          ref={tag === selected ? active : undefined} aria-current={tag === selected ? "page" : undefined}>
          {tagLabel(tag)}
        </Link>
      ))}
    </nav>
  );
}
