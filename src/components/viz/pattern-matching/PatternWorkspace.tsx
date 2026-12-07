"use client";

import { useCallback, useMemo } from "react";
import { CodeView } from "@/components/lesson/CodeView";
import { ARR_TONES, type CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { CubeIcon } from "@/components/viz/iso/CubeIcon";
import { LessonTimeline } from "@/components/workspace/LessonTimeline";
import { LessonWorkspace } from "@/components/workspace/LessonWorkspace";
import { LiveStatePanel } from "@/components/workspace/LiveStatePanel";
import { RunControls } from "@/components/workspace/RunControls";
import { StepExplanationPanel } from "@/components/workspace/StepExplanationPanel";
import { useLessonStep } from "@/components/workspace/useLessonStep";
import { VisualizationStage } from "@/components/workspace/VisualizationStage";
import { CODE_PREFIX, pmCtx, PM_STEPS, type PMKind } from "@/content/visual/pattern-matching";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import type { MatchState } from "@/lib/algorithms/pattern-matching/matching";
import type { HighlightedSample } from "@/lib/code/types";
import { cn } from "@/lib/utils";
import { MatchScene } from "./MatchScene";

const LESSON = "pattern-matching";

const LEGEND: Record<PMKind, { role: CubeRole; text: string }[]> = {
  naive: [
    { role: "found", text: "ίδιο γράμμα" },
    { role: "over", text: "αποτυχία" },
  ],
  worst: [
    { role: "found", text: "ίδιο γράμμα" },
    { role: "over", text: "αποτυχία" },
  ],
  rk: [
    { role: "move", text: "παράθυρο hash" },
    { role: "found", text: "επιβεβαίωση" },
  ],
  kmp: [
    { role: "found", text: "ίδιο γράμμα" },
    { role: "over", text: "αποτυχία" },
    { role: "read", text: "ήδη γνωστό" },
  ],
};

const TITLE: Record<PMKind, string> = {
  naive: "Naive αναζήτηση",
  worst: "Naive · χειρότερη περίπτωση",
  rk: "Rabin–Karp",
  kmp: "Το άλμα του KMP",
};

/** Code label of the state shown when nothing is running (the last step of the slice). */
export function idleLine(kind: PMKind, s: MatchState): string {
  const v = s.verdict;
  if (kind === "rk") {
    if (v === "start") return "init";
    if (v === "match" || v === "miss") return "verify";
    return v === "skip" || v === "hit" || v === "roll" || v === "found" ? v : "none";
  }
  if (kind === "kmp") return v;
  return v === "start" ? "shift" : v;
}

/**
 * Attempts ladder: one row per alignment tried, each shifted under the text
 * columns. ✓ / ✗ cells were compared, • cells were known without comparing.
 */
export function AttemptLadder({ s, compact }: { s: MatchState; compact?: boolean }) {
  const n = s.text.length;
  const rows = s.attempts;
  return (
    <div
      className="grid gap-[3px] font-mono text-[11.5px]"
      style={{ gridTemplateColumns: `2.6rem repeat(${n}, minmax(0, 1.35rem))` }}
      data-testid="attempt-ladder"
      data-rows={rows.length}
    >
      <span />
      {Array.from(s.text).map((c, k) => (
        <span key={`h${k}`} className="text-text-2 text-center font-semibold">
          {c}
        </span>
      ))}
      {rows.map((a, r) => (
        <div key={r} className="contents" data-attempt={a.at}>
          <span className="text-muted pr-1 text-right">i={a.at}</span>
          {Array.from({ length: n }, (_, k) => {
            const j = k - a.at;
            if (j < 0 || j >= s.pattern.length) return <span key={k} />;
            const cell = a.cells.find((c) => c.j === j);
            const known = j < a.known;
            return (
              <span
                key={k}
                className={cn(
                  "rounded-[4px] text-center leading-[1.35rem]",
                  compact && "leading-[1.15rem]",
                  cell?.ok && "bg-[var(--viz-done)] text-white",
                  cell && !cell.ok && "bg-[var(--viz-swap)] text-white",
                  !cell && known && "bg-[var(--viz-active)]/80 text-white",
                  !cell && !known && "bg-surface-2 text-muted",
                )}
                data-cell={cell ? (cell.ok ? "ok" : "miss") : known ? "known" : "idle"}
              >
                {s.pattern[j]}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export function PatternWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, PM_STEPS.length);
  const def = PM_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => pmCtx(step.index), [step.index]);
  const view = def.view(ctx);
  const run = useMicroRun(ctx.micro.length, speed, `${step.index}`, 850);
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const shown = micro ? micro.state : ctx.idle;
  const counters = micro?.counters ?? ctx.counters;
  const prefix = CODE_PREFIX[def.kind];
  const line = micro?.line ?? idleLine(def.kind, shown);
  const activeLabel = `${prefix}-${line}`;
  const message = micro?.message ?? ctx.note;
  const compact = shown.attempts.length > 4;

  const onKey = useCallback(
    (e: KeyboardEvent, ui: { toggleFullscreen(): void }) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        step.next();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        step.prev();
      } else if (e.key === " " && ctx.micro.length) {
        if ((e.target as HTMLElement).tagName === "BUTTON") return;
        e.preventDefault();
        run.toggle();
      } else if (e.key === "f") ui.toggleFullscreen();
    },
    [step, ctx.micro.length, run],
  );

  const stage = (
    <VisualizationStage
      label={`Διάγραμμα αναζήτησης μοτίβου: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            {TITLE[def.kind]}
          </div>
          <div className="text-text text-[13px] font-medium">
            «{shown.pattern}» μέσα στο «{shown.text}»
          </div>
        </div>
      }
      legend={
        <ul
          className="border-border bg-surface/90 text-text-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-2.5 py-1.5 text-[12px] backdrop-blur max-sm:hidden"
          aria-label="Υπόμνημα"
        >
          {LEGEND[def.kind].map((l) => {
            const t = ARR_TONES[l.role];
            return (
              <li key={l.text} className="flex items-center gap-1.5">
                <CubeIcon top={t.top} left={t.left} right={t.right} /> {l.text}
              </li>
            );
          })}
          <li className="flex items-center gap-1.5">
            <span
              className="border-iso-ghost inline-block h-3 w-3 rounded-[3px] border border-dashed"
              aria-hidden
            />
            θέση αρχής
          </li>
        </ul>
      }
      controls={
        ctx.micro.length > 0 && (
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
        )
      }
    >
      <MatchScene state={shown} />
    </VisualizationStage>
  );

  const panel = (
    <>
      <StepExplanationPanel
        view={view}
        index={step.index}
        total={step.total}
        onPrev={step.prev}
        onNext={step.next}
        nextTitle={PM_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/pattern-matching/theory/" }}
      />

      <section
        className="flex h-[250px] min-h-0 shrink-0 flex-col"
        aria-label="Συγχρονισμένος κώδικας"
      >
        <CodeView
          sample={code}
          activeLabel={activeLabel}
          focus={{ from: `${prefix}-begin`, to: `${prefix}-end` }}
          fill
          compact
          className="h-full"
        />
      </section>

      <LiveStatePanel
        title="Οι δοκιμές"
        footer="Από την πραγματική εκτέλεση· μία γραμμή ανά θέση αρχής."
      >
        <div className="grid gap-2 text-[13px]" data-testid="match-panel">
          <AttemptLadder s={shown} compact={compact} />
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <span data-counter="comparisons">
              <span className="text-text-2">Συγκρίσεις γραμμάτων: </span>
              <b className="font-mono">{counters.comparisons ?? 0}</b>
            </span>
            {def.kind === "rk" && (
              <span data-counter="hashes">
                <span className="text-text-2">Συγκρίσεις hash: </span>
                <b className="font-mono">{counters.hashes ?? 0}</b>
              </span>
            )}
            {shown.found !== null && (
              <span className="bg-accent-soft/70 rounded px-1" data-testid="found-at">
                βρέθηκε στο <b className="font-mono">{shown.found}</b>
              </span>
            )}
          </div>
        </div>
        {message && (
          <p className="text-text-2 mt-2 text-[13px] leading-snug" data-testid="run-message">
            {message.replace(/\*\*|`/g, "")}
          </p>
        )}
      </LiveStatePanel>
    </>
  );

  return (
    <LessonWorkspace
      onKey={onKey}
      stage={stage}
      panel={panel}
      timeline={
        <LessonTimeline
          items={PM_STEPS.map((s) => ({ title: s.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
