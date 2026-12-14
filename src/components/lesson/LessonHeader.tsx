"use client";

import { Bookmark, CheckCircle2, ChevronLeft, ChevronRight, Circle, Star } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { LESSON_TABS, lessonHref } from "@/curriculum/curriculum";
import { useStudyState } from "@/hooks/useStudyState";
import { actions } from "@/lib/storage/store";
import { cn } from "@/lib/utils";

interface Props {
  lessonId: string;
  title: string;
  sectionTitle: string;
  sectionNo: number;
  lessonNo: number;
  lessonCount: number;
  prev?: { id: string; title: string };
  next?: { id: string; title: string };
}

const iconBtn =
  "inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-2 text-[12.5px] font-medium text-text-2 transition-colors hover:border-border-strong hover:text-text";

/** Compact lesson header: title, study-mode tabs and lesson actions on one line. */
export function LessonHeader({
  lessonId,
  title,
  sectionTitle,
  sectionNo,
  lessonNo,
  lessonCount,
  prev,
  next,
}: Props) {
  const pathname = usePathname();
  const s = useStudyState();
  useEffect(() => actions.visit(lessonId), [lessonId]);
  const fav = s.favorites.includes(lessonId);
  const marked = s.bookmarks.some((b) => b.lessonId === lessonId && b.anchor === "");
  const done = lessonId in s.completed;
  const current = pathname.replace(/\/$/, "").split("/")[3] ?? "";

  return (
    <header className="border-border bg-bg flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-3 py-2 sm:px-4 lg:h-[56px] lg:flex-nowrap lg:py-0">
      <div className="flex min-w-0 items-center gap-2.5 max-lg:flex-1">
        <span className="tabular hidden rounded-md bg-[var(--chip-bg)] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[var(--chip-text)] sm:inline">
          {String(sectionNo).padStart(2, "0")}
        </span>
        <div className="min-w-0">
          <h1 className="text-text truncate text-[17px] leading-tight font-bold tracking-tight max-sm:whitespace-normal">
            {title}
          </h1>
          <div className="text-muted truncate text-[11.5px]">
            {sectionTitle} · Μάθημα {lessonNo} από {lessonCount}
          </div>
        </div>
      </div>

      {/* below lg the tabs get their own row: beside a title they could shrink to nothing */}
      <nav
        aria-label="Τρόποι μελέτης"
        className="-mx-1 flex min-w-0 flex-1 scrollbar-thin overflow-x-auto px-1 max-lg:order-last max-lg:basis-full"
      >
        <ul className="bg-surface-2 flex gap-0.5 rounded-xl p-0.5 lg:mx-auto">
          {LESSON_TABS.map((t) => {
            const active = t.id === current;
            return (
              <li key={t.id || "visual"}>
                <Link
                  href={lessonHref(lessonId, t.id || undefined)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "block rounded-[10px] px-3 py-1.5 text-[13px] font-medium whitespace-nowrap transition-colors",
                    active
                      ? "bg-surface text-text ring-border shadow-sm ring-1"
                      : "text-muted hover:text-text",
                  )}
                  data-testid={`tab-${t.id || "visual"}`}
                >
                  <span className="xl:hidden">{t.short}</span>
                  <span className="hidden xl:inline">{t.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="ml-auto flex shrink-0 items-center gap-1.5">
        <button
          onClick={() => actions.toggleFavorite(lessonId)}
          aria-pressed={fav}
          className={iconBtn}
          data-testid="fav-toggle"
          aria-label={fav ? "Αφαίρεση από τα αγαπημένα" : "Προσθήκη στα αγαπημένα"}
          title="Αγαπημένο"
        >
          <Star size={14} className={cn(fav && "fill-current text-[var(--c-analogy)]")} />
        </button>
        <button
          onClick={() => actions.toggleBookmark(lessonId, "", title)}
          aria-pressed={marked}
          className={iconBtn}
          aria-label={marked ? "Αφαίρεση σελιδοδείκτη" : "Σελιδοδείκτης μαθήματος"}
          title="Σελιδοδείκτης"
        >
          <Bookmark size={14} className={cn(marked && "text-accent fill-current")} />
        </button>
        <button
          onClick={() => actions.toggleComplete(lessonId)}
          aria-pressed={done}
          className={cn(
            iconBtn,
            done && "text-text border-[color-mix(in_srgb,var(--viz-done)_45%,transparent)]",
          )}
          data-testid="complete-toggle"
        >
          {done ? (
            <CheckCircle2 size={14} className="text-[var(--viz-done)]" />
          ) : (
            <Circle size={14} />
          )}
          <span className="max-sm:hidden">{done ? "Ολοκληρώθηκε" : "Ολοκλήρωση"}</span>
        </button>
        <span className="bg-border mx-0.5 h-5 w-px" aria-hidden />
        {prev ? (
          <Link
            href={lessonHref(prev.id)}
            className={iconBtn}
            aria-label={`Προηγούμενο μάθημα: ${prev.title}`}
            title={`${prev.title} ( [ )`}
          >
            <ChevronLeft size={15} />
          </Link>
        ) : (
          <span className={cn(iconBtn, "opacity-35")} aria-hidden>
            <ChevronLeft size={15} />
          </span>
        )}
        {next ? (
          <Link
            href={lessonHref(next.id)}
            className={iconBtn}
            aria-label={`Επόμενο μάθημα: ${next.title}`}
            title={`${next.title} ( ] )`}
          >
            <ChevronRight size={15} />
          </Link>
        ) : (
          <span
            className={cn(iconBtn, "opacity-35")}
            title="Το επόμενο μάθημα ετοιμάζεται"
            aria-hidden
          >
            <ChevronRight size={15} />
          </span>
        )}
      </div>
    </header>
  );
}
