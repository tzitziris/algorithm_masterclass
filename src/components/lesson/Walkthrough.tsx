"use client";

import { ChevronLeft, ChevronRight, ListOrdered, Rows3 } from "lucide-react";
import {
  Children,
  isValidElement,
  useEffect,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { Button } from "@/components/ui/Button";
import { useStudyState } from "@/hooks/useStudyState";
import { actions } from "@/lib/storage/store";
import { cn } from "@/lib/utils";
import { useLessonId } from "./LessonContext";

interface StepProps {
  title: string;
  children: ReactNode;
}

/** One step of a guided walkthrough. Only meaningful inside <Walkthrough>. */
export function Step({ children }: StepProps) {
  return <>{children}</>;
}

const STEP_HASH = /^#step-(\d+)$/;

/**
 * Guided, one-step-at-a-time story (the core intuition of a lesson).
 * - Deep link: /learn/<lesson>/#step-3
 * - The last viewed step is persisted and restored.
 * - "Όλα τα βήματα" shows the whole walkthrough as one page.
 */
export function Walkthrough({ children }: { children: ReactNode }) {
  const lessonId = useLessonId();
  const steps = Children.toArray(children).filter(isValidElement) as ReactElement<StepProps>[];
  const total = steps.length;
  const saved = useStudyState().lastStep[lessonId] ?? 0;
  const current = Math.min(Math.max(0, saved), total - 1);
  const [showAll, setShowAll] = useState(false);

  // A #step-N hash (deep link) selects the step, on load and on hash change.
  useEffect(() => {
    const apply = () => {
      const m = window.location.hash.match(STEP_HASH);
      if (m) {
        actions.setStep(lessonId, Math.min(total - 1, Math.max(0, Number(m[1]) - 1)));
        document.getElementById("walkthrough")?.scrollIntoView({ block: "start" });
      }
    };
    apply();
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
  }, [lessonId, total]);

  function go(i: number) {
    const n = Math.min(total - 1, Math.max(0, i));
    actions.setStep(lessonId, n);
    window.history.replaceState(null, "", `#step-${n + 1}`);
    const top = document.getElementById("walkthrough");
    if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ block: "start" });
  }

  return (
    <section
      id="walkthrough"
      className="not-prose my-8 scroll-mt-20"
      aria-label="Οδηγός βημάτων"
      data-testid="walkthrough"
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="text-accent-text flex items-center gap-1.5 text-[12px] font-semibold tracking-wide uppercase">
          <ListOrdered size={15} aria-hidden /> Οδηγός βημάτων
        </div>
        <Button
          size="sm"
          variant="ghost"
          className="ml-auto"
          onClick={() => setShowAll((v) => !v)}
          aria-pressed={showAll}
        >
          <Rows3 size={14} /> {showAll ? "Ένα βήμα τη φορά" : "Όλα τα βήματα"}
        </Button>
      </div>

      {!showAll && (
        <nav className="mb-4 flex flex-wrap gap-1" aria-label="Βήματα">
          {steps.map((s, i) => (
            <button
              key={i}
              onClick={() => go(i)}
              aria-current={i === current ? "step" : undefined}
              title={`${i + 1}. ${s.props.title}`}
              className={cn(
                "tabular h-7 min-w-7 rounded-md px-1.5 text-[12.5px] font-medium transition-colors",
                i === current
                  ? "bg-accent text-white dark:text-[#0f1114]"
                  : i < current
                    ? "bg-accent-soft text-accent-text hover:brightness-95"
                    : "bg-surface-2 text-muted hover:text-text",
              )}
            >
              {i + 1}
            </button>
          ))}
        </nav>
      )}

      {steps.map((s, i) => (
        <article
          key={i}
          hidden={!showAll && i !== current}
          className={cn(
            "border-border bg-surface rounded-2xl border px-5 pt-4 pb-5 sm:px-6",
            showAll && "mb-4",
          )}
          data-step={i + 1}
        >
          <header className="mb-1 flex items-baseline gap-2 font-sans">
            <span className="tabular text-muted text-[13px] font-semibold">
              {i + 1}/{total}
            </span>
            <h3 className="text-text !mt-0 text-[1.15rem] font-semibold">{s.props.title}</h3>
          </header>
          <div className="prose max-w-none">{s.props.children}</div>
        </article>
      ))}

      {!showAll && (
        <div className="mt-3 flex items-center gap-2">
          <Button variant="secondary" onClick={() => go(current - 1)} disabled={current === 0}>
            <ChevronLeft size={16} /> Προηγούμενο
          </Button>
          <div
            className="bg-surface-3 mx-auto h-1.5 w-full max-w-[220px] overflow-hidden rounded-full"
            aria-hidden
          >
            <div
              className="bg-accent h-full rounded-full transition-[width]"
              style={{ width: `${((current + 1) / total) * 100}%` }}
            />
          </div>
          {current < total - 1 ? (
            <Button variant="primary" onClick={() => go(current + 1)} data-testid="walk-next">
              Επόμενο <ChevronRight size={16} />
            </Button>
          ) : (
            <Button
              variant="primary"
              onClick={() =>
                document
                  .getElementById("walkthrough")
                  ?.nextElementSibling?.scrollIntoView({ behavior: "smooth", block: "start" })
              }
            >
              Συνέχεια στην εμβάθυνση <ChevronRight size={16} />
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
