"use client";

import { useCallback, useEffect } from "react";
import { useStudyState } from "@/hooks/useStudyState";
import { actions, getState } from "@/lib/storage/store";

const STEP_HASH = /^#step-(\d+)$/;

export interface LessonStep {
  index: number;
  total: number;
  go(i: number): void;
  next(): void;
  prev(): void;
}

/**
 * The single source of truth for "which step of the visual lesson is shown".
 * Stored in the persisted study state (restores the last step) and mirrored in
 * the URL hash (#step-N) for deep links. Stage, explanation, code, counters,
 * timeline and navigation buttons all read this one value.
 */
export function useLessonStep(lessonId: string, total: number): LessonStep {
  const saved = useStudyState().lastStep[lessonId] ?? 0;
  const index = Math.min(Math.max(0, saved), Math.max(0, total - 1));

  // Deep link: #step-N selects the step (on load and on hash change).
  // Without a step hash, mirror the restored step in the URL once.
  useEffect(() => {
    const apply = () => {
      const m = window.location.hash.match(STEP_HASH);
      if (m) actions.setStep(lessonId, Math.min(total - 1, Math.max(0, Number(m[1]) - 1)));
      else if (window.location.hash === "") {
        const restored = Math.min(total - 1, Math.max(0, getState().lastStep[lessonId] ?? 0));
        window.history.replaceState(window.history.state, "", `#step-${restored + 1}`);
      }
    };
    apply();
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
  }, [lessonId, total]);

  const go = useCallback(
    (i: number) => {
      const n = Math.min(total - 1, Math.max(0, i));
      actions.setStep(lessonId, n);
      window.history.replaceState(window.history.state, "", `#step-${n + 1}`);
    },
    [lessonId, total],
  );

  return {
    index,
    total,
    go,
    next: useCallback(() => go(index + 1), [go, index]),
    prev: useCallback(() => go(index - 1), [go, index]),
  };
}
