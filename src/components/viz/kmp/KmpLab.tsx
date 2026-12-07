"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { MatchScene } from "@/components/viz/pattern-matching/MatchScene";
import { parseMatchInput } from "@/components/viz/pattern-matching/PatternLab";
import { AttemptLadder } from "@/components/viz/pattern-matching/PatternWorkspace";
import { RunControls } from "@/components/workspace/RunControls";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { traceLps } from "@/lib/algorithms/kmp/kmp";
import { traceKmp, traceNaive } from "@/lib/algorithms/pattern-matching/matching";
import { cn } from "@/lib/utils";
import { LpsTable } from "./KmpWorkspace";

type Mode = "table" | "search";
export const KMP_LAB_TEXT = "AABAACAABAAAB";
export const KMP_LAB_PATTERN = "AABAAAB";

/** KMP lab: build the fallback table of your own pattern, or search with it. */
export function KmpLab() {
  const speed = useStudyState().prefs.speed;
  const [mode, setMode] = useState<Mode>("table");
  const [textIn, setTextIn] = useState(KMP_LAB_TEXT);
  const [patIn, setPatIn] = useState(KMP_LAB_PATTERN);
  const [input, setInput] = useState({ text: KMP_LAB_TEXT, pattern: KMP_LAB_PATTERN });
  const [error, setError] = useState<string | null>(null);

  const runs = useMemo(
    () => ({
      table: traceLps(input.pattern),
      search: traceKmp(input.text, input.pattern),
      naive: traceNaive(input.text, input.pattern),
    }),
    [input],
  );
  const trace = runs[mode].trace;
  const run = useMicroRun(trace.length, speed, `${mode}:${input.text}:${input.pattern}`, 650);
  const step = run.started ? trace[run.index] : trace[trace.length - 1];
  const s = step.state;
  const count = (t: typeof trace) => t[t.length - 1].counters?.comparisons ?? 0;

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="kmp-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
            Εργαστήριο KMP
          </span>
          <div
            className="bg-surface-2 ml-auto flex gap-0.5 rounded-lg p-0.5"
            role="tablist"
            aria-label="Τι να τρέξει"
          >
            {(["table", "search"] as const).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={mode === m}
                onClick={() => setMode(m)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-[12.5px] font-medium",
                  mode === m ? "bg-surface text-text shadow-sm" : "text-muted hover:text-text",
                )}
              >
                {m === "table" ? "Πίνακας lps" : "Αναζήτηση"}
              </button>
            ))}
          </div>
        </div>
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const r = parseMatchInput(textIn, patIn);
            if (!r.ok) return setError(r.error);
            setError(null);
            setInput({ text: r.text, pattern: r.pattern });
          }}
        >
          <label className="text-muted flex min-w-[12rem] flex-[2] items-center gap-2 text-[13px]">
            κείμενο =
            <input
              value={textIn}
              onChange={(e) => setTextIn(e.target.value)}
              className="border-border bg-bg text-text h-8 min-w-0 flex-1 rounded-md border px-2 font-mono text-[13px]"
              aria-label="Κείμενο"
            />
          </label>
          <label className="text-muted flex min-w-[8rem] flex-1 items-center gap-2 text-[13px]">
            μοτίβο =
            <input
              value={patIn}
              onChange={(e) => setPatIn(e.target.value)}
              className="border-border bg-bg text-text h-8 min-w-0 flex-1 rounded-md border px-2 font-mono text-[13px]"
              aria-label="Μοτίβο"
            />
          </label>
          <Button size="sm" variant="secondary" type="submit" data-testid="kmp-apply">
            Εφαρμογή
          </Button>
        </form>
        {error && (
          <p role="alert" className="text-[12.5px] text-[var(--c-mistake)]">
            {error}
          </p>
        )}
      </figcaption>
      <div className="stage-grid relative h-[420px]">
        <MatchScene
          state={s}
          testId="lab-scene"
          slots={mode === "search"}
          table={mode === "table"}
          names={
            mode === "table"
              ? { text: "p", pattern: "p", i: null, j: "len", rows: ["μοτίβο", "πρόθεμα"] }
              : { i: "αρχή" }
          }
        />
        <div className="absolute right-3 bottom-3">
          <RunControls
            started={run.started}
            playing={run.playing}
            index={run.index}
            length={run.length}
            speed={speed}
            onToggle={run.toggle}
            onPrev={run.prev}
            onNext={run.next}
          />
        </div>
      </div>
      <div className="border-border text-text-2 grid gap-2 border-t p-4 text-[13.5px]">
        <p aria-live="polite" data-testid="lab-message">
          <RichText text={step.message} />
        </p>
        <div className="grid gap-2 overflow-x-auto">
          {mode === "search" && <AttemptLadder s={s} compact />}
          {s.table && (
            <LpsTable
              pattern={mode === "table" ? s.text : s.pattern}
              table={s.table}
              at={s.tableAt}
              used={mode === "search"}
            />
          )}
        </div>
        <p className="text-muted text-[12.5px]" data-testid="lab-stats">
          lps = [{runs.table.table.join(", ")}] σε {count(runs.table.trace)} συγκρίσεις ·{" "}
          {runs.search.index >= 0 ? `βρέθηκε στη θέση ${runs.search.index}` : "δεν βρέθηκε"} · KMP{" "}
          {count(runs.search.trace)} συγκρίσεις, naive {count(runs.naive.trace)}
        </p>
      </div>
    </figure>
  );
}
