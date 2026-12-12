"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { kindOf, traceBrackets } from "@/lib/algorithms/balanced-brackets/brackets";
import { BBScene } from "./BBScene";
import { BBPanel } from "./BBWorkspace";

export const MAX_LEN = 12;
export const MAX_DEPTH = 6;

/** 1–12 characters, at least one bracket, at most 6 open at once (so the tower fits). */
export function parseBracketText(
  raw: string,
): { ok: true; value: string } | { ok: false; error: string } {
  const value = raw.replace(/\s+/g, "");
  if (value.length < 1 || value.length > MAX_LEN)
    return { ok: false, error: `Γράψε 1 έως ${MAX_LEN} χαρακτήρες (τα κενά αγνοούνται).` };
  if (!/^[\x21-\x7eͰ-Ͽ]+$/.test(value))
    return { ok: false, error: "Μόνο γράμματα, αριθμοί, σύμβολα και παρενθέσεις ( ) [ ] { }." };
  if (![...value].some((c) => kindOf(c) !== "other"))
    return { ok: false, error: "Βάλε τουλάχιστον μία παρένθεση: ( ) [ ] { }." };
  if (traceBrackets(value).depth > MAX_DEPTH)
    return { ok: false, error: `Έως ${MAX_DEPTH} ανοιχτές ταυτόχρονα, για να χωρά ο πύργος.` };
  return { ok: true, value };
}

const PRESETS = ["{[()]()}", "([)]", "())", "((", "a[b(c)]", "()[]{}"];

/** Balanced-brackets lab: any short text, checked by the same trace as the lesson. */
export function BBLab() {
  const speed = useStudyState().prefs.speed;
  const [input, setInput] = useState("{()[(])}");
  const [text, setText] = useState("{()[(])}");
  const [error, setError] = useState<string | null>(null);

  const run = useMemo(() => traceBrackets(text), [text]);
  const r = useMicroRun(run.trace.length, speed, text, 700);
  const step = r.started ? run.trace[r.index] : run.trace[run.trace.length - 1];
  const apply = (raw: string) => {
    const p = parseBracketText(raw);
    if (!p.ok) return setError(p.error);
    setError(null);
    setInput(p.value);
    setText(p.value);
  };
  const c = run.trace[run.trace.length - 1].counters!;

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="bb-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο παρενθέσεων
        </span>
        <form
          className="flex flex-wrap items-center gap-3 text-[13px]"
          onSubmit={(e) => {
            e.preventDefault();
            apply(input);
          }}
        >
          <label className="text-muted flex min-w-[14rem] flex-1 items-center gap-2">
            κείμενο =
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="border-border bg-bg text-text h-8 min-w-0 flex-1 rounded-md border px-2 font-mono text-[14px] tracking-[0.1em]"
              aria-label="Κείμενο"
              autoComplete="off"
              spellCheck={false}
            />
          </label>
          <Button size="sm" variant="secondary" type="submit" data-testid="bb-apply">
            Εφαρμογή
          </Button>
        </form>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <span className="text-muted">Έτοιμα:</span>
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => apply(p)}
              aria-pressed={p === text}
              className="border-border hover:bg-surface-2 aria-pressed:border-accent rounded-md border px-2 py-0.5 font-mono"
            >
              {p}
            </button>
          ))}
        </div>
        {error && (
          <p role="alert" className="text-[12.5px] text-[var(--c-mistake)]">
            {error}
          </p>
        )}
      </figcaption>
      <div className="stage-grid relative h-[540px] max-sm:h-[440px]">
        <BBScene state={step.state} levels={run.depth} testId="lab-brackets" />
        <div className="absolute right-3 bottom-3">
          <RunControls
            started={r.started}
            playing={r.playing}
            index={r.index}
            length={r.length}
            speed={speed}
            onToggle={r.toggle}
            onPrev={r.prev}
            onNext={r.next}
          />
        </div>
      </div>
      <div className="border-border text-text-2 grid gap-2 border-t p-4 text-[13.5px] sm:grid-cols-2">
        <div className="grid content-start gap-1.5">
          <p aria-live="polite" data-testid="lab-message">
            <RichText text={step.message} />
          </p>
          <p className="text-muted text-[12.5px]" data-testid="lab-stats">
            αποτέλεσμα: {run.verdict === "ok" ? "true" : "false"} · διαβάστηκαν {c.read} από{" "}
            {text.length} · push: {c.push} · pop: {c.pop} · μέγιστο βάθος: {run.depth}
          </p>
        </div>
        <BBPanel s={step.state} />
      </div>
    </figure>
  );
}
