"use client";

import { Bookmark } from "lucide-react";
import { useEffect, useState } from "react";
import { useStudyState } from "@/hooks/useStudyState";
import { actions } from "@/lib/storage/store";
import { cn } from "@/lib/utils";

export interface TocItem {
  level: 2 | 3;
  text: string;
  id: string;
}

/** Right-rail table of contents with scroll-spy and per-section bookmarks. */
export function Toc({
  items,
  lessonId,
  tab,
  title = "Σε αυτή τη σελίδα",
}: {
  items: TocItem[];
  lessonId: string;
  tab: string;
  title?: string;
}) {
  const [active, setActive] = useState<string | null>(null);
  const bookmarks = useStudyState().bookmarks;

  useEffect(() => {
    const els = items
      .map((i) => document.getElementById(i.id))
      .filter((e): e is HTMLElement => !!e);
    if (els.length === 0) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-64px 0px -65% 0px" },
    );
    els.forEach((e) => obs.observe(e));
    return () => obs.disconnect();
  }, [items]);

  return (
    <nav aria-label="Περιεχόμενα μαθήματος">
      <div className="text-muted mb-2 text-[11.5px] font-semibold tracking-wide uppercase">
        {title}
      </div>
      <ul className="border-border grid gap-0.5 border-l">
        {items.map((it) => {
          const anchor = `${tab}/${it.id}`;
          const marked = bookmarks.some((b) => b.lessonId === lessonId && b.anchor === anchor);
          return (
            <li key={it.id} className="group flex items-center">
              <a
                href={`#${it.id}`}
                className={cn(
                  "-ml-px block flex-1 border-l-2 py-1 text-[13px] leading-snug transition-colors",
                  it.level === 3 ? "pl-6" : "pl-3",
                  active === it.id
                    ? "border-accent text-accent-text font-medium"
                    : "text-text-2 hover:text-text border-transparent",
                )}
              >
                {it.text}
              </a>
              <button
                onClick={() => actions.toggleBookmark(lessonId, anchor, it.text)}
                className={cn(
                  "text-muted hover:text-text p-1",
                  marked ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus:opacity-100",
                )}
                aria-label={
                  marked ? `Αφαίρεση σελιδοδείκτη: ${it.text}` : `Σελιδοδείκτης: ${it.text}`
                }
                aria-pressed={marked}
              >
                <Bookmark size={12} className={cn(marked && "text-accent fill-current")} />
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
