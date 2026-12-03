"use client";

import { Minus, Plus, RotateCcw } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { CodeView } from "@/components/lesson/CodeView";
import { CubeIcon, CUBE_TONES } from "@/components/viz/iso/CubeIcon";
import { LessonTimeline } from "@/components/workspace/LessonTimeline";
import { LessonWorkspace } from "@/components/workspace/LessonWorkspace";
import { LiveStatePanel } from "@/components/workspace/LiveStatePanel";
import { RunControls } from "@/components/workspace/RunControls";
import { StepExplanationPanel } from "@/components/workspace/StepExplanationPanel";
import { useLessonStep } from "@/components/workspace/useLessonStep";
import { VisualizationStage } from "@/components/workspace/VisualizationStage";
import { CODE_PREFIX, N_RANGE, RECURSION_STEPS, recursionCtx } from "@/content/visual/recursion";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { CAPACITY, frameLabel, type StackState } from "@/lib/algorithms/recursion/calls";
import type { HighlightedSample } from "@/lib/code/types";
import { CallStackTower } from "./CallStackTower";
import { CallTree } from "./CallTree";

const LESSON = "recursion";
const COUNTER_NAMES: Record<string, string> = {
  calls: "Κλήσεις",
  returns: "Επιστροφές",
  maxDepth: "Μέγ. βάθος",
  iterations: "Επαναλήψεις",
  repeats: "Επαναϋπολογισμοί",
};

export function RecursionWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, RECURSION_STEPS.length);
  const def = RECURSION_STEPS[step.index];
  const range = N_RANGE[def.kind];
  const speed = useStudyState().prefs.speed;

  const [override, setOverride] = useState<{ step: number; n: number } | null>(null);
  const n = override && override.step === step.index ? override.n : range.def;
  const setN = useCallback(
    (v: number) =>
      setOverride({ step: step.index, n: Math.min(range.max, Math.max(range.min, v)) }),
    [step.index, range],
  );

  const ctx = useMemo(() => recursionCtx(step.index, n), [step.index, n]);
  const view = def.view(ctx);
  const runKey = `${step.index}:${n}`;
  const run = useMicroRun(ctx.micro.length, speed, runKey, 850);
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const shown: StackState = micro ? micro.state : ctx.idle;
  const counters = micro?.counters ?? ctx.counters;

  const prefix = CODE_PREFIX[def.kind];
  const focusRange = { from: `${prefix}-begin`, to: `${prefix}-end` };
  const activeLabel = micro?.line ? `${prefix}-${micro.line}` : undefined;
  const fullTree = useMemo(
    () => ctx.full[ctx.full.length - 1]?.state.tree?.nodes ?? [],
    [ctx.full],
  );

  const onKey = useCallback(
    (e: KeyboardEvent, ui: { toggleFullscreen(): void }) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        step.next();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        step.prev();
      } else if (e.key === " ") {
        if ((e.target as HTMLElement).tagName === "BUTTON") return;
        e.preventDefault();
        run.toggle();
      } else if (e.key === "f") ui.toggleFullscreen();
      else if (e.key === "+" || e.key === "=") setN(n + 1);
      else if (e.key === "-") setN(n - 1);
    },
    [step, run, setN, n],
  );

  const top = shown.frames[shown.frames.length - 1];
  const waiting = shown.frames.slice(0, -1).reverse();
  const fnName = def.kind === "fib" ? "fib" : "fact";

  const stage = (
    <VisualizationStage
      label={`Διάγραμμα αναδρομής: ${view.title}`}
      toolbar={
        <>
          <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
            <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
              {def.kind === "fib" ? "Δέντρο κλήσεων" : "Στοίβα κλήσεων"}
            </div>
            <div className="text-text text-[13px] font-medium">
              {def.kind === "fib"
                ? "Ο κίτρινος δρόμος = η στοίβα"
                : `Κάθε πλάκα = 1 frame · χωρούν ${CAPACITY}`}
            </div>
          </div>
          <div
            className="border-border bg-surface/90 flex items-center gap-1 rounded-lg border p-1 backdrop-blur"
            role="group"
            aria-label="Είσοδος n"
          >
            <button
              onClick={() => setN(n - 1)}
              disabled={n <= range.min}
              className="text-text-2 hover:bg-surface-2 inline-flex h-7 w-7 items-center justify-center rounded-md disabled:opacity-35"
              aria-label="Μείωση του n"
              data-testid="n-dec"
            >
              <Minus size={13} />
            </button>
            <span
              className="tabular text-text px-1.5 font-mono text-[13px] font-semibold"
              data-testid="n-value"
            >
              {def.kind === "loop" ? "factLoop" : fnName}({n})
            </span>
            <button
              onClick={() => setN(n + 1)}
              disabled={n >= range.max}
              className="text-text-2 hover:bg-surface-2 inline-flex h-7 w-7 items-center justify-center rounded-md disabled:opacity-35"
              aria-label="Αύξηση του n"
              data-testid="n-inc"
            >
              <Plus size={13} />
            </button>
            {n !== range.def && (
              <button
                onClick={() => setOverride(null)}
                className="text-muted hover:bg-surface-2 hover:text-text inline-flex h-7 items-center rounded-md px-1.5"
                aria-label="Επαναφορά του n"
              >
                <RotateCcw size={13} />
              </button>
            )}
          </div>
        </>
      }
      legend={
        <ul
          className="border-border bg-surface/90 text-text-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-2.5 py-1.5 text-[12px] backdrop-blur max-sm:hidden"
          aria-label="Υπόμνημα"
        >
          <li className="flex items-center gap-1.5">
            <CubeIcon {...CUBE_TONES.hot} /> τρέχει
          </li>
          <li className="flex items-center gap-1.5">
            <CubeIcon {...CUBE_TONES.built} /> περιμένει
          </li>
          <li className="flex items-center gap-1.5">
            <CubeIcon {...CUBE_TONES.done} /> επιστρέφει / τελείωσε
          </li>
          {def.kind === "fib" && (
            <li className="flex items-center gap-1.5">
              <span className="inline-block h-3 w-4 rounded border border-dashed border-[var(--viz-swap)]" />{" "}
              ξανά
            </li>
          )}
        </ul>
      }
      controls={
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
      }
    >
      {def.kind === "fib" ? (
        <CallTree state={shown} full={fullTree} />
      ) : (
        <CallStackTower state={shown} />
      )}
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
        nextTitle={RECURSION_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/recursion/theory/" }}
      />

      <section
        className="flex h-[270px] min-h-0 shrink-0 flex-col"
        aria-label="Συγχρονισμένος κώδικας"
      >
        <CodeView
          sample={code}
          activeLabel={activeLabel}
          focus={focusRange}
          fill
          compact
          className="h-full"
        />
      </section>

      <LiveStatePanel
        title="Ποιος περιμένει"
        footer="Μετρητές από την πραγματική εκτέλεση της συνάρτησης."
      >
        <dl className="grid gap-2 text-[13px]" data-testid="who-waits">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted">Τρέχει</dt>
            <dd
              className="rounded-md bg-[var(--iso-hot-top)] px-2 py-0.5 font-mono font-semibold text-[#3a2a00]"
              data-testid="running"
            >
              {top ? frameLabel(top) : "—"}
            </dd>
          </div>
          <div className="flex items-start justify-between gap-2">
            <dt className="text-muted pt-0.5">Περιμένουν</dt>
            <dd className="flex flex-wrap justify-end gap-1" data-testid="waiting">
              {waiting.length === 0 ? (
                <span className="text-muted">κανείς</span>
              ) : (
                waiting.slice(0, 8).map((f, i) => (
                  <span
                    key={i}
                    className="border-border bg-surface-2 text-text-2 rounded-md border px-1.5 py-0.5 font-mono text-[12px]"
                  >
                    {frameLabel(f)}
                  </span>
                ))
              )}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted">Frames στη στοίβα</dt>
            <dd
              className={
                shown.overflow
                  ? "font-mono font-semibold text-[var(--viz-swap)]"
                  : "text-text font-mono font-semibold"
              }
              data-testid="depth"
            >
              {shown.frames.length}
              {def.kind !== "fib" && <span className="text-muted font-normal"> / {CAPACITY}</span>}
            </dd>
          </div>
        </dl>
        <div
          className="border-border mt-3 flex flex-wrap gap-1.5 border-t pt-3"
          data-testid="counters"
        >
          {Object.entries(counters).map(([k, v]) => (
            <span
              key={k}
              className="border-accent/30 bg-accent-soft text-accent-text rounded-md border px-2 py-0.5 text-[12px]"
            >
              {COUNTER_NAMES[k] ?? k}: <b className="tabular font-mono">{v}</b>
            </span>
          ))}
        </div>
        <p className="text-text-2 mt-2 text-[13px] leading-snug" data-testid="run-message">
          {(micro ?? ctx.micro[ctx.micro.length - 1])?.message.replace(/\*\*|`/g, "")}
        </p>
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
          items={RECURSION_STEPS.map((s) => ({ title: s.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
