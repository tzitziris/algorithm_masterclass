"use client";

import { Check, ChevronRight, Star } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LESSONS, lessonHref, SECTIONS } from "@/curriculum/curriculum";
import { useStudyState } from "@/hooks/useStudyState";
import { progressOf } from "@/lib/storage/schema";
import { cn } from "@/lib/utils";

export function currentLessonId(pathname: string): string | null {
  const m = pathname.match(/^\/learn\/([^/]+)/);
  return m ? m[1] : null;
}

function ProgressBar({ percent, className }: { percent: number; className?: string }) {
  return (
    <div className={cn("h-1 overflow-hidden rounded-full bg-surface-3", className)} aria-hidden>
      <div className="h-full rounded-full bg-[var(--viz-done)] transition-[width]" style={{ width: `${percent}%` }} />
    </div>
  );
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const current = currentLessonId(pathname);
  const state = useStudyState();
  const currentSection = LESSONS.find((l) => l.id === current)?.section.id;
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const isOpen = (id: string) => open[id] ?? id === currentSection;

  const readyIds = LESSONS.filter((l) => l.status === "ready").map((l) => l.id);
  const overall = progressOf(state, readyIds);

  return (
    <nav aria-label="Ύλη" className="flex h-full flex-col">
      <div className="border-b border-border px-4 py-3">
        <div className="flex items-baseline justify-between text-[12px] text-muted">
          <span className="font-semibold tracking-wide uppercase">Συνολική πρόοδος</span>
          <span className="tabular" data-testid="overall-progress">
            {overall.done}/{overall.total}
          </span>
        </div>
        <ProgressBar percent={overall.percent} className="mt-1.5" />
        <p className="mt-1.5 text-[11.5px] text-muted">
          {LESSONS.length} μαθήματα στην ύλη · {readyIds.length} διαθέσιμα
        </p>
      </div>
      <div className="flex-1 overflow-y-auto px-2 py-2">
        {SECTIONS.map((section, si) => {
          const ids = section.lessons.filter((l) => l.status === "ready").map((l) => l.id);
          const p = progressOf(state, ids);
          const expanded = isOpen(section.id);
          return (
            <div key={section.id} className="mb-0.5">
              <button
                onClick={() => setOpen((o) => ({ ...o, [section.id]: !expanded }))}
                aria-expanded={expanded}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-surface-2"
              >
                <ChevronRight size={14} className={cn("shrink-0 text-muted transition-transform", expanded && "rotate-90")} aria-hidden />
                <span className="tabular w-5 shrink-0 text-[11px] text-muted">{String(si + 1).padStart(2, "0")}</span>
                <span className="flex-1 truncate text-[13.5px] font-semibold text-text">{section.title}</span>
                {ids.length > 0 && (
                  <span className="tabular text-[11px] text-muted" aria-label={`${p.done} από ${p.total} ολοκληρωμένα`}>
                    {p.done}/{p.total}
                  </span>
                )}
              </button>
              {expanded && (
                <ul className="mt-0.5 mb-1.5 ml-[30px] border-l border-border">
                  {section.lessons.map((lesson) => {
                    const done = lesson.id in state.completed;
                    const fav = state.favorites.includes(lesson.id);
                    const isCur = lesson.id === current;
                    if (lesson.status !== "ready") {
                      return (
                        <li key={lesson.id} className="flex items-center gap-2 py-1 pr-2 pl-3 text-[13px] text-muted/70" title="Σε προετοιμασία">
                          <span className="truncate">{lesson.title}</span>
                          <span className="ml-auto shrink-0 text-[10.5px] tracking-wide uppercase">σύντομα</span>
                        </li>
                      );
                    }
                    return (
                      <li key={lesson.id}>
                        <Link
                          href={lessonHref(lesson.id)}
                          onClick={onNavigate}
                          aria-current={isCur ? "page" : undefined}
                          className={cn(
                            "-ml-px flex items-center gap-2 border-l-2 py-1 pr-2 pl-3 text-[13px] transition-colors",
                            isCur
                              ? "border-accent bg-accent-soft/60 font-medium text-accent-text"
                              : "border-transparent text-text-2 hover:border-border-strong hover:text-text",
                          )}
                        >
                          <span className="truncate">{lesson.title}</span>
                          <span className="ml-auto flex shrink-0 items-center gap-1">
                            {fav && <Star size={12} className="fill-current text-[var(--c-analogy)]" aria-label="Αγαπημένο" />}
                            {done && <Check size={14} className="text-[var(--viz-done)]" aria-label="Ολοκληρώθηκε" />}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );
}
