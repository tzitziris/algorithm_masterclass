"use client";

import { useCallback, useMemo } from "react";
import { CodeView } from "@/components/lesson/CodeView";
import { ARR_TONES, type CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { CubeIcon } from "@/components/viz/iso/CubeIcon";
import { MatchScene } from "@/components/viz/pattern-matching/MatchScene";
import { AttemptLadder } from "@/components/viz/pattern-matching/PatternWorkspace";
import { LessonTimeline } from "@/components/workspace/LessonTimeline";
import { LessonWorkspace } from "@/components/workspace/LessonWorkspace";
import { LiveStatePanel } from "@/components/workspace/LiveStatePanel";
import { RunControls } from "@/components/workspace/RunControls";
import { StepExplanationPanel } from "@/components/workspace/StepExplanationPanel";
import { useLessonStep } from "@/components/workspace/useLessonStep";
import { VisualizationStage } from "@/components/workspace/VisualizationStage";
import { CODE_PREFIX, kmpCtx, KMP_STEPS, type KMPKind } from "@/content/visual/kmp";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import type { MatchState } from "@/lib/algorithms/pattern-matching/matching";
import type { HighlightedSample } from "@/lib/code/types";
import { cn } from "@/lib/utils";

const LESSON = "kmp";

const LEGEND: Record<KMPKind, { role: CubeRole; text: string }[]> = {
  search: [
    { role: "found", text: "ίδιο γράμμα" },
    { role: "over", text: "αποτυχία" },
    { role: "read", text: "ήδη γνωστό" },
  ],
  worst: [
    { role: "found", text: "ίδιο γράμμα" },
    { role: "over", text: "αποτυχία" },
    { role: "read", text: "ήδη γνωστό" },
  ],
  build: [
    { role: "found", text: "μεγαλώνει" },
    { role: "over", text: "αποτυχία" },
    { role: "read", text: "κοινό κομμάτι" },
    { role: "write", text: "μόλις γράφτηκε" },
    { role: "move", text: "πτώση από εδώ" },
  ],
};

/** Code label of a state shown when nothing is running. */
export function kmpIdleLine(kind: KMPKind, s: MatchState): string {
  if (kind === "build") return s.verdict === "start" ? "init" : s.verdict;
  return s.verdict;
}

/** The fallback table as a row of cells; `at` is highlighted (just written or just used). */
export function LpsTable({
  pattern,
  table,
  at,
  used,
}: {
  pattern: string;
  table: (number | null)[];
  at?: number;
  /** the highlighted cell was used by a fallback (search) rather than written (build) */
  used?: boolean;
}) {
  return (
    <div
      className="grid gap-[3px] font-mono text-[12px]"
      style={{ gridTemplateColumns: `2.6rem repeat(${pattern.length}, minmax(0, 1.6rem))` }}
      data-testid="lps-table"
    >
      <span className="text-muted pr-1 text-right">p</span>
      {Array.from(pattern).map((c, k) => (
        <span key={`c${k}`} className="text-text-2 text-center font-semibold">
          {c}
        </span>
      ))}
      <span className="text-muted pr-1 text-right">lps</span>
      {table.map((v, k) => (
        <span
          key={`v${k}`}
          className={cn(
            "rounded-[4px] text-center leading-[1.45rem] font-bold",
            k === at
              ? used
                ? "bg-[var(--viz-visited)] text-white"
                : "bg-[var(--iso-hot-top)] text-[#3a2a00]"
              : v === null
                ? "border-border text-muted border border-dashed"
                : "bg-[var(--viz-active)]/80 text-white",
          )}
          data-cell={k}
          data-value={v ?? ""}
          data-active={k === at ? "true" : undefined}
        >
          {v ?? "?"}
        </span>
      ))}
    </div>
  );
}

export function KmpWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, KMP_STEPS.length);
  const def = KMP_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => kmpCtx(step.index), [step.index]);
  const view = def.view(ctx);
  const run = useMicroRun(ctx.micro.length, speed, `${step.index}`, 850);
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const shown = micro ? micro.state : ctx.idle;
  const counters = micro?.counters ?? ctx.counters;
  const prefix = CODE_PREFIX[def.kind];
  const line = micro?.line ?? kmpIdleLine(def.kind, shown);
  const message = micro?.message ?? ctx.note;
  const build = def.kind === "build";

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
      label={`Διάγραμμα KMP: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            {build ? "Χτίσιμο του πίνακα lps" : "Αναζήτηση KMP"}
          </div>
          <div className="text-text text-[13px] font-medium">
            {build
              ? `το «${shown.text}» απέναντι στον εαυτό του`
              : `«${shown.pattern}» μέσα στο «${shown.text}»`}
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
      <MatchScene
        state={shown}
        slots={!build}
        table={build}
        names={
          build
            ? { text: "p", pattern: "p", i: null, j: "len", rows: ["μοτίβο ως κείμενο", "πρόθεμα"] }
            : { i: "αρχή" }
        }
      />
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
        nextTitle={KMP_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/kmp/theory/" }}
      />

      <section
        className="flex h-[250px] min-h-0 shrink-0 flex-col"
        aria-label="Συγχρονισμένος κώδικας"
      >
        <CodeView
          sample={code}
          activeLabel={`${prefix}-${line}`}
          focus={{ from: `${prefix}-begin`, to: `${prefix}-end` }}
          fill
          compact
          className="h-full"
        />
      </section>

      <LiveStatePanel
        title={build ? "Ο πίνακας lps" : "Οι δοκιμές"}
        footer="Από την πραγματική εκτέλεση."
      >
        <div className="grid gap-2.5 text-[13px]" data-testid="kmp-panel">
          {!build && <AttemptLadder s={shown} compact={shown.attempts.length > 4} />}
          {shown.table && (
            <LpsTable
              pattern={build ? shown.text : shown.pattern}
              table={shown.table}
              at={shown.tableAt}
              used={!build}
            />
          )}
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <span data-counter="comparisons">
              <span className="text-text-2">Συγκρίσεις: </span>
              <b className="font-mono">{counters.comparisons ?? 0}</b>
            </span>
            {ctx.naive > 0 && (
              <span className="text-muted" data-testid="naive-count">
                naive στην ίδια είσοδο: <b className="font-mono">{ctx.naive}</b>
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
          items={KMP_STEPS.map((s) => ({ title: s.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
