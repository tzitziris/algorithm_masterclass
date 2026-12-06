"use client";

import { ChevronLeft, ChevronRight, Minus, Plus, RotateCcw } from "lucide-react";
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
import {
  CODE_PREFIX,
  dcCtx,
  DC_STEPS,
  defaultTargetIndex,
  N_DEFAULT,
  N_MAX,
  N_MIN,
  shapeOf,
} from "@/content/visual/divide-and-conquer";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { levelShape } from "@/lib/algorithms/divide-and-conquer/mergesort";
import type { HighlightedSample } from "@/lib/code/types";
import { cn } from "@/lib/utils";
import { SplitTree } from "./SplitTree";

const LESSON = "divide-and-conquer";
const COUNTER_NAMES: Record<string, string> = {
  calls: "Κλήσεις",
  comparisons: "Συγκρίσεις",
  writes: "Εγγραφές",
};

export function DivideWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, DC_STEPS.length);
  const def = DC_STEPS[step.index];
  const speed = useStudyState().prefs.speed;

  // n is shared by all steps (one input for the whole story); the target only matters on the search step
  const [n, setNRaw] = useState(N_DEFAULT);
  const [ti, setTi] = useState<number | null>(null);
  const setN = useCallback((v: number) => {
    setNRaw(Math.min(N_MAX, Math.max(N_MIN, v)));
    setTi(null);
  }, []);
  const targetIndex = ti ?? defaultTargetIndex(n);

  const ctx = useMemo(() => dcCtx(step.index, n, targetIndex), [step.index, n, targetIndex]);
  const view = def.view(ctx);
  const runKey = `${step.index}:${n}:${targetIndex}`;
  const run = useMicroRun(ctx.micro.length, speed, runKey, def.kind === "merge" ? 520 : 900);
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const shown = micro ? micro.state : ctx.idle;
  const counters = def.kind === "levels" ? ctx.counters : (micro?.counters ?? ctx.counters);
  const range: [number, number] = [Math.min(...ctx.input), Math.max(...ctx.input)];

  const prefix = CODE_PREFIX[def.kind];
  const activeLabel =
    micro?.line && def.kind !== "levels"
      ? `${prefix}-${micro.line}`
      : def.kind === "shape" && step.index === 1
        ? "ms-split"
        : undefined;
  const focusRange = { from: `${prefix}-begin`, to: `${prefix}-end` };

  const shape = levelShape(ctx.tree);
  const focusDepth = def.kind === "levels" && run.started ? run.index : undefined;
  const levelChips =
    def.kind === "levels"
      ? shape.map((r) => ({
          depth: r.depth,
          text: `${r.pieces} × ${r.maxSize}${r.pieces * r.maxSize !== r.elements ? "…" : ""} = ${r.elements} · εγγρ. ${ctx.writesPerDepth[r.depth]}`,
          tone: (focusDepth === r.depth ? "accent" : "ink") as "accent" | "ink",
        }))
      : undefined;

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
      else if (e.key === "+" || e.key === "=") setN(n + 1);
      else if (e.key === "-") setN(n - 1);
    },
    [step, ctx.micro.length, run, setN, n],
  );

  const sh = shapeOf(ctx);

  const stage = (
    <VisualizationStage
      label={`Διάγραμμα Divide & Conquer: ${view.title}`}
      toolbar={
        <>
          <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
            <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
              {def.kind === "search" ? "Binary Search" : "Merge Sort"}
            </div>
            <div className="text-text text-[13px] font-medium">
              Ύψος κύβου ∝ τιμή · δίσκος = διάστημα [lo, hi)
            </div>
          </div>
          <div
            className="border-border bg-surface/90 flex items-center gap-1 rounded-lg border p-1 backdrop-blur"
            role="group"
            aria-label="Μέγεθος εισόδου n"
          >
            <button
              onClick={() => setN(n - 1)}
              disabled={n <= N_MIN}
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
              n = {n}
            </span>
            <button
              onClick={() => setN(n + 1)}
              disabled={n >= N_MAX}
              className="text-text-2 hover:bg-surface-2 inline-flex h-7 w-7 items-center justify-center rounded-md disabled:opacity-35"
              aria-label="Αύξηση του n"
              data-testid="n-inc"
            >
              <Plus size={13} />
            </button>
            {n !== N_DEFAULT && (
              <button
                onClick={() => setN(N_DEFAULT)}
                className="text-muted hover:bg-surface-2 hover:text-text inline-flex h-7 items-center rounded-md px-1.5"
                aria-label="Επαναφορά του n"
              >
                <RotateCcw size={13} />
              </button>
            )}
          </div>
          {def.kind === "search" && (
            <div
              className="border-border bg-surface/90 flex items-center gap-1 rounded-lg border p-1 backdrop-blur"
              role="group"
              aria-label="Στόχος αναζήτησης"
            >
              <button
                onClick={() => setTi(Math.max(0, targetIndex - 1))}
                disabled={targetIndex <= 0}
                className="text-text-2 hover:bg-surface-2 inline-flex h-7 w-7 items-center justify-center rounded-md disabled:opacity-35"
                aria-label="Προηγούμενος στόχος"
                data-testid="target-prev"
              >
                <ChevronLeft size={14} />
              </button>
              <span
                className="tabular text-text px-1.5 font-mono text-[13px] font-semibold"
                data-testid="target-value"
              >
                x = {ctx.target}
                {targetIndex >= n && (
                  <span className="text-muted ml-1 font-sans text-[11px] font-normal">
                    (λείπει)
                  </span>
                )}
              </span>
              <button
                onClick={() => setTi(Math.min(n, targetIndex + 1))}
                disabled={targetIndex >= n}
                className="text-text-2 hover:bg-surface-2 inline-flex h-7 w-7 items-center justify-center rounded-md disabled:opacity-35"
                aria-label="Επόμενος στόχος"
                data-testid="target-next"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          )}
        </>
      }
      legend={
        <ul
          className="border-border bg-surface/90 text-text-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-2.5 py-1.5 text-[12px] backdrop-blur max-sm:hidden"
          aria-label="Υπόμνημα"
        >
          <li className="flex items-center gap-1.5">
            <CubeIcon {...CUBE_TONES.built} /> αταξινόμητο
          </li>
          <li className="flex items-center gap-1.5">
            <CubeIcon {...CUBE_TONES.done} /> ταξινομημένο
          </li>
          {def.kind === "merge" && (
            <li className="flex items-center gap-1.5">
              <CubeIcon {...CUBE_TONES.hot} /> μόλις γράφτηκε
            </li>
          )}
          {def.kind === "search" && (
            <li className="flex items-center gap-1.5">
              <CubeIcon top="var(--viz-compare)" left="#b9770b" right="#9c6305" /> στοιχείο μέσης
            </li>
          )}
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
      <SplitTree
        tree={ctx.tree}
        state={shown}
        range={range}
        ghosts={def.kind === "shape"}
        showOrder={def.kind === "merge" || def.kind === "summary"}
        levelChips={levelChips}
        focusDepth={focusDepth}
        tintHalves={def.kind === "summary"}
        allSorted={def.kind === "search"}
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
        nextTitle={DC_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/divide-and-conquer/theory/" }}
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
        title="Το σχήμα της δουλειάς"
        footer="Όλοι οι αριθμοί προέρχονται από την πραγματική εκτέλεση για την τρέχουσα είσοδο."
      >
        {def.kind === "shape" && (
          <dl className="grid gap-1.5 text-[13px]" data-testid="shape-panel">
            <Row label="Κομμάτια στο κάτω επίπεδο" value={sh.pieces} />
            <Row label="Μέγεθος καθενός (μέγιστο)" value={sh.size} />
            <Row label="Επίπεδα" value={sh.levels} hot />
          </dl>
        )}
        {(def.kind === "merge" || def.kind === "search") && (
          <div className="flex flex-wrap gap-1.5" data-testid="counters">
            {Object.entries(counters).map(([k, v]) => (
              <span
                key={k}
                className="border-accent/30 bg-accent-soft text-accent-text rounded-md border px-2 py-0.5 text-[12px]"
                data-counter={k}
              >
                {COUNTER_NAMES[k] ?? k}: <b className="tabular font-mono">{v}</b>
              </span>
            ))}
          </div>
        )}
        {def.kind === "levels" && (
          <table className="w-full text-[13px]" data-testid="levels-table">
            <thead>
              <tr className="text-muted text-left text-[11px] tracking-wide uppercase">
                <th className="pb-1 font-semibold">Βάθος</th>
                <th className="pb-1 text-right font-semibold">Στοιχεία</th>
                <th className="pb-1 text-right font-semibold">Εγγραφές merge</th>
              </tr>
            </thead>
            <tbody>
              {shape.map((r) => (
                <tr
                  key={r.depth}
                  className={cn(
                    "border-border border-t",
                    focusDepth === r.depth && "bg-accent-soft/70",
                  )}
                >
                  <td className="py-1 pl-1 font-mono">{r.depth}</td>
                  <td className="tabular py-1 text-right font-mono">
                    {r.pieces} κομμ. · {r.elements}
                  </td>
                  <td className="tabular py-1 pr-1 text-right font-mono font-semibold">
                    {ctx.writesPerDepth[r.depth]}
                  </td>
                </tr>
              ))}
              <tr className="border-border-strong bg-accent-soft/50 border-t-2">
                <td className="py-1 pl-1 font-semibold">Σύνολο</td>
                <td className="tabular text-muted py-1 text-right font-mono">
                  {shape.length} επίπ.
                </td>
                <td
                  className="tabular py-1 pr-1 text-right font-mono font-bold"
                  data-testid="levels-total"
                >
                  {ctx.writesPerDepth.reduce((a, b) => a + b, 0)}
                </td>
              </tr>
            </tbody>
          </table>
        )}
        {def.kind === "summary" && (
          <table className="w-full text-[12.5px]" data-testid="compare-table">
            <thead>
              <tr className="text-muted text-left text-[11px] tracking-wide uppercase">
                <th className="pb-1 font-semibold">Αλγόριθμος</th>
                <th className="pb-1 font-semibold">Κομμάτια</th>
                <th className="pb-1 text-right font-semibold">Κόστος</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-border border-t">
                <td className="py-1 pl-1 font-medium">Merge Sort</td>
                <td className="text-text-2 py-1">και τα δύο, merge O(n)</td>
                <td className="py-1 pr-1 text-right font-mono font-semibold">n log n</td>
              </tr>
              <tr className="border-border border-t">
                <td className="py-1 pl-1 font-medium">Binary Search</td>
                <td className="text-text-2 py-1">ένα, επιλογή O(1)</td>
                <td className="py-1 pr-1 text-right font-mono font-semibold">log n</td>
              </tr>
              <tr className="border-border border-t">
                <td className="py-1 pl-1 font-medium">Quickselect</td>
                <td className="text-text-2 py-1">ένα, partition O(n)</td>
                <td className="py-1 pr-1 text-right font-mono font-semibold">≈ n</td>
              </tr>
            </tbody>
          </table>
        )}
        {(micro ?? ctx.micro[ctx.micro.length - 1]) && def.kind !== "summary" && (
          <p className="text-text-2 mt-2 text-[13px] leading-snug" data-testid="run-message">
            {(micro ?? ctx.micro[ctx.micro.length - 1]).message.replace(/\*\*|`/g, "")}
          </p>
        )}
        {def.kind === "merge" && (
          <p className="text-muted mt-1 text-[12px]">
            Για n = {n}: n·⌈log₂ n⌉ = {n * Math.ceil(Math.log2(n))} (θεωρητικό άνω όριο εγγραφών),
            πραγματικές {ctx.counters.writes}.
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
          items={DC_STEPS.map((s) => ({ title: s.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}

function Row({ label, value, hot }: { label: string; value: number; hot?: boolean }) {
  return (
    <div
      className={cn(
        "flex items-center justify-between rounded-md px-1.5 py-1",
        hot && "bg-accent-soft/70",
      )}
    >
      <dt className="text-text-2">{label}</dt>
      <dd className="tabular bg-surface-2 text-text rounded px-1.5 font-mono font-semibold">
        {value}
      </dd>
    </div>
  );
}
