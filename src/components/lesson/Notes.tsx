"use client";

import { NotebookPen } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useStudyState } from "@/hooks/useStudyState";
import { actions } from "@/lib/storage/store";

/** Personal per-lesson notes, autosaved to localStorage only. */
export function Notes({ lessonId }: { lessonId: string }) {
  const stored = useStudyState().notes[lessonId] ?? "";
  const [draft, setDraft] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const value = draft ?? stored;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function onChange(text: string) {
    setDraft(text);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      actions.setNote(lessonId, text);
      setSavedAt(Date.now());
    }, 400);
  }

  return (
    <section
      id="notes"
      className="not-prose border-border bg-surface scroll-mt-20 rounded-2xl border p-4"
      aria-labelledby="notes-title"
    >
      <div className="mb-2 flex items-center gap-2">
        <NotebookPen size={16} className="text-accent" aria-hidden />
        <h2 id="notes-title" className="text-text text-[15px] font-semibold">
          Οι σημειώσεις μου
        </h2>
        <span className="text-muted ml-auto text-[12px]" aria-live="polite">
          {savedAt ? "Αποθηκεύτηκε τοπικά" : "Αποθηκεύονται μόνο σε αυτόν τον browser"}
        </span>
      </div>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => {
          if (draft !== null) actions.setNote(lessonId, draft);
        }}
        rows={5}
        placeholder="Γράψε ό,τι θέλεις να θυμάσαι: διαισθήσεις, απορίες, δικά σου παραδείγματα…"
        className="border-border bg-bg/60 text-text placeholder:text-muted w-full resize-y rounded-lg border p-3 text-[14px] leading-relaxed"
        aria-label="Προσωπικές σημειώσεις για αυτό το μάθημα"
        data-testid="notes"
      />
    </section>
  );
}
