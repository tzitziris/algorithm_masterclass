"use client";

import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef } from "react";
import { Kbd } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export interface TimelineItem {
  title: string;
}

interface Props {
  items: TimelineItem[];
  index: number;
  onSelect(i: number): void;
}

/**
 * LessonTimeline: horizontal, scrollable step navigator under the stage.
 * Numbered nodes joined by a track; past / current / upcoming steps look
 * different (fill, check mark, label weight — not colour alone).
 */
export function LessonTimeline({ items, index, onSelect }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const total = items.length;

  // Keep the current node centred in view.
  useEffect(() => {
    const sc = scroller.current;
    const li = sc?.querySelector<HTMLElement>(`[data-node="${index}"]`);
    if (!sc || !li) return;
    const left = li.offsetLeft - (sc.clientWidth - li.offsetWidth) / 2;
    sc.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }, [index]);

  return (
    <nav
      aria-label="Βήματα μαθήματος"
      className="border-border bg-surface rounded-2xl border px-3 pt-2.5 pb-2"
      data-testid="timeline"
    >
      <div className="mb-1 flex items-center gap-3 px-1">
        <span className="text-muted text-[11px] font-semibold tracking-[0.09em] uppercase">
          Σε αυτό το μάθημα
        </span>
        <span className="text-muted ml-auto hidden items-center gap-1 text-[12px] sm:flex">
          <Kbd>←</Kbd>
          <Kbd>→</Kbd>
          <span className="ml-0.5">βήμα</span>
        </span>
        <span
          className="tabular text-muted text-[12.5px]"
          aria-live="polite"
          data-testid="timeline-counter"
        >
          Βήμα <span className="text-text font-semibold">{index + 1}</span> από {total}
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => onSelect(index - 1)}
          disabled={index === 0}
          className="border-border text-text-2 hover:bg-surface-2 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border disabled:opacity-35"
          aria-label="Προηγούμενο βήμα"
          data-testid="timeline-prev"
        >
          <ChevronLeft size={16} />
        </button>
        <div ref={scroller} className="relative min-w-0 flex-1 scrollbar-thin overflow-x-auto pb-1">
          <ol className="flex min-w-max">
            {items.map((it, k) => {
              const state = k < index ? "past" : k === index ? "current" : "next";
              return (
                <li
                  key={k}
                  data-node={k}
                  className="relative flex w-[124px] shrink-0 flex-col items-center pt-0.5"
                >
                  {k > 0 && (
                    <span
                      aria-hidden
                      className={cn(
                        "absolute top-[17px] right-1/2 left-0 h-[2px] transition-colors duration-500",
                        k <= index ? "bg-accent" : "bg-border",
                      )}
                    />
                  )}
                  {k < total - 1 && (
                    <span
                      aria-hidden
                      className={cn(
                        "absolute top-[17px] right-0 left-1/2 h-[2px] transition-colors duration-500",
                        k < index ? "bg-accent" : "bg-border",
                      )}
                    />
                  )}
                  <button
                    onClick={() => onSelect(k)}
                    aria-current={state === "current" ? "step" : undefined}
                    aria-label={`Βήμα ${k + 1}: ${it.title}${state === "past" ? " (ολοκληρώθηκε)" : ""}`}
                    className={cn(
                      "tabular relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-[13px] font-semibold transition-all duration-300",
                      state === "current" &&
                        "border-accent bg-accent scale-110 text-white shadow-[0_0_0_5px_color-mix(in_srgb,var(--accent)_18%,transparent)] dark:text-[#0f1114]",
                      state === "past" &&
                        "border-accent bg-accent-soft text-accent-text hover:brightness-95",
                      state === "next" &&
                        "border-border-strong bg-surface text-muted hover:border-accent hover:text-text",
                    )}
                    data-testid={`timeline-node-${k + 1}`}
                  >
                    {state === "past" ? <Check size={14} strokeWidth={3} /> : k + 1}
                  </button>
                  <span
                    className={cn(
                      "mt-1.5 line-clamp-2 px-1.5 text-center text-[12px] leading-snug transition-colors",
                      state === "current"
                        ? "text-text font-semibold"
                        : state === "past"
                          ? "text-text-2"
                          : "text-muted",
                    )}
                  >
                    {it.title}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
        <button
          onClick={() => onSelect(index + 1)}
          disabled={index >= total - 1}
          className="border-border text-text-2 hover:bg-surface-2 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border disabled:opacity-35"
          aria-label="Επόμενο βήμα"
          data-testid="timeline-next"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </nav>
  );
}
