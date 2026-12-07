"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { traceKmp, traceNaive, traceRabinKarp } from "@/lib/algorithms/pattern-matching/matching";
import { cn } from "@/lib/utils";
import { MatchScene } from "./MatchScene";
import { AttemptLadder } from "./PatternWorkspace";

type Algo = "naive" | "rk" | "kmp";
const DEFAULT_TEXT = "AABAACAADAABAABA";
const DEFAULT_PATTERN = "AABAAB";
const LABEL: Record<Algo, string> = { naive: "Naive", rk: "Rabin–Karp", kmp: "KMP" };

/** Validates the lab input: letters A–Z, text 1–16, pattern 1–8 and not longer than the text. */
export function parseMatchInput(
  text: string,
  pattern: string,
): { ok: true; text: string; pattern: string } | { ok: false; error: string } {
  const t = text.trim().toUpperCase();
  const p = pattern.trim().toUpperCase();
  if (!/^[A-Z]+$/.test(t) || !/^[A-Z]+$/.test(p))
    return { ok: false, error: "Χρησιμοποίησε μόνο λατινικά γράμματα A–Z, χωρίς κενά." };
  if (t.length > 16) return { ok: false, error: "Το κείμενο χωρά έως 16 γράμματα." };
  if (p.length > 8) return { ok: false, error: "Το μοτίβο χωρά έως 8 γράμματα." };
  if (p.length > t.length)
    return { ok: false, error: "Το μοτίβο δεν μπορεί να είναι μακρύτερο από το κείμενο." };
  return { ok: true, text: t, pattern: p };
}

/** Pattern matching lab: your own text and pattern, run with any of the three methods. */
export function PatternLab() {
  const speed = useStudyState().prefs.speed;
  const [algo, setAlgo] = useState<Algo>("naive");
  const [textIn, setTextIn] = useState(DEFAULT_TEXT);
  const [patIn, setPatIn] = useState(DEFAULT_PATTERN);
  const [input, setInput] = useState({ text: DEFAULT_TEXT, pattern: DEFAULT_PATTERN });
  const [error, setError] = useState<string | null>(null);

  const runs = useMemo(
    () => ({
      naive: traceNaive(input.text, input.pattern),
      rk: traceRabinKarp(input.text, input.pattern),
      kmp: traceKmp(input.text, input.pattern),
    }),
    [input],
  );
  const trace = runs[algo].trace;
  const run = useMicroRun(trace.length, speed, `${algo}:${input.text}:${input.pattern}`, 600);
  const step = run.started ? trace[run.index] : trace[trace.length - 1];
  const last = (a: Algo, c = "comparisons") =>
    runs[a].trace[runs[a].trace.length - 1].counters?.[c] ?? 0;

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="pm-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
            Εργαστήριο αναζήτησης
          </span>
          <div
            className="bg-surface-2 ml-auto flex gap-0.5 rounded-lg p-0.5"
            role="tablist"
            aria-label="Μέθοδος"
          >
            {(["naive", "rk", "kmp"] as const).map((a) => (
              <button
                key={a}
                role="tab"
                aria-selected={algo === a}
                onClick={() => setAlgo(a)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-[12.5px] font-medium",
                  algo === a ? "bg-surface text-text shadow-sm" : "text-muted hover:text-text",
                )}
              >
                {LABEL[a]}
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
          <Button size="sm" variant="secondary" type="submit" data-testid="pm-apply">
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
        <MatchScene state={step.state} testId="lab-scene" />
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
        <div className="overflow-x-auto">
          <AttemptLadder s={step.state} compact />
        </div>
        <p className="text-muted text-[12.5px]" data-testid="lab-stats">
          {runs.naive.index >= 0 ? `πρώτη εμφάνιση στη θέση ${runs.naive.index}` : "δεν υπάρχει"} ·
          naive {last("naive")} συγκρίσεις · Rabin–Karp {last("rk", "hashes")} hash + {last("rk")}{" "}
          γράμματα · KMP {last("kmp")} συγκρίσεις
        </p>
      </div>
    </figure>
  );
}
