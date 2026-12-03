"use client";

import { CheckCircle2, ChevronRight, CircleHelp, XCircle } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useStudyState } from "@/hooks/useStudyState";
import { actions } from "@/lib/storage/store";
import { cn } from "@/lib/utils";
import { useLessonId } from "./LessonContext";

const TYPE_LABEL = {
  concept: "Ερώτηση κατανόησης",
  predict: "Πρόβλεψη επόμενου βήματος",
  complexity: "Ερώτηση πολυπλοκότητας",
  interview: "Interview question",
} as const;

interface QuizProps {
  /** Stable id within the lesson (used to persist the answer). */
  id: string;
  type?: keyof typeof TYPE_LABEL;
  question: ReactNode;
  options: ReactNode[];
  /** 0-based index of the correct option. */
  answer: number;
  /** Explanation, revealed after answering. */
  children: ReactNode;
}

/** Multiple-choice question; the explanation is shown only after the user answers. */
export function Quiz({ id, type = "concept", question, options, answer, children }: QuizProps) {
  const lessonId = useLessonId();
  const key = `${lessonId}/${id}`;
  const saved = useStudyState().answers[key];
  const chosen = saved !== undefined && saved >= 0 ? saved : null;
  const answered = chosen !== null;

  return (
    <div
      className="not-prose border-border bg-surface my-6 rounded-xl border p-4"
      data-testid={`quiz-${id}`}
    >
      <div className="text-accent-text mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold tracking-wide uppercase">
        <CircleHelp size={14} aria-hidden /> {TYPE_LABEL[type]}
      </div>
      <div className="text-text mb-3 text-[15px] leading-relaxed font-medium">{question}</div>
      <div className="grid gap-1.5" role="radiogroup">
        {options.map((opt, i) => {
          const isRight = i === answer;
          const isChosen = i === chosen;
          return (
            <button
              key={i}
              role="radio"
              aria-checked={isChosen}
              onClick={() => actions.answer(key, i)}
              className={cn(
                "flex items-start gap-2.5 rounded-lg border px-3 py-2 text-left text-[14px] leading-snug transition-colors",
                !answered && "border-border hover:border-border-strong hover:bg-surface-2",
                answered &&
                  isRight &&
                  "border-[var(--viz-done)] bg-[color-mix(in_srgb,var(--viz-done)_10%,transparent)]",
                answered &&
                  isChosen &&
                  !isRight &&
                  "border-[var(--viz-swap)] bg-[color-mix(in_srgb,var(--viz-swap)_10%,transparent)]",
                answered && !isRight && !isChosen && "border-border opacity-70",
              )}
            >
              <span className="text-muted mt-px font-mono text-[12px]">
                {String.fromCharCode(65 + i)}
              </span>
              <span className="text-text-2 flex-1">{opt}</span>
              {answered && isRight && (
                <CheckCircle2
                  size={17}
                  className="shrink-0 text-[var(--viz-done)]"
                  aria-label="Σωστή απάντηση"
                />
              )}
              {answered && isChosen && !isRight && (
                <XCircle
                  size={17}
                  className="shrink-0 text-[var(--viz-swap)]"
                  aria-label="Λάθος επιλογή"
                />
              )}
            </button>
          );
        })}
      </div>
      {answered && (
        <div
          className="bg-surface-2 text-text-2 mt-3 rounded-lg px-3.5 py-3 text-[14px] leading-relaxed [&_code]:font-mono [&_code]:text-[0.9em] [&>*+*]:mt-2"
          role="status"
        >
          <span
            className={cn(
              "font-semibold",
              chosen === answer ? "text-[var(--viz-done)]" : "text-[var(--viz-swap)]",
            )}
          >
            {chosen === answer ? "Σωστά. " : "Όχι ακριβώς. "}
          </span>
          {children}
          <button
            onClick={() => actions.answer(key, -1)}
            className="text-muted hover:text-text mt-2 block text-[12.5px] underline underline-offset-2"
          >
            Δοκίμασε ξανά
          </button>
        </div>
      )}
    </div>
  );
}

/** Collapsible worked solution, revealed only on request. Place inside <Exercise>. */
export function Solution({
  children,
  label = "Δείξε τη λύση",
}: {
  children: ReactNode;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="solution border-border -mx-4 -mb-3 border-t">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="text-accent-text hover:bg-surface-2 flex w-full items-center gap-1.5 px-4 py-2.5 font-sans text-[13.5px] font-medium"
      >
        <ChevronRight
          size={15}
          className={cn("transition-transform", open && "rotate-90")}
          aria-hidden
        />
        {open ? "Απόκρυψη λύσης" : label}
      </button>
      {open && (
        <div className="border-border bg-surface-2/40 border-t px-4 py-3.5 [&>*+*]:mt-2.5">
          {children}
        </div>
      )}
    </div>
  );
}
