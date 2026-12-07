"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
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
import {
  CODE_PREFIX,
  K,
  ROW,
  STRINGS,
  swCtx,
  SW_STEPS,
  type SWKind,
  type SWState,
} from "@/content/visual/sliding-window";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import type { FixedState } from "@/lib/algorithms/sliding-window/window";
import type { HighlightedSample } from "@/lib/code/types";
import { cn } from "@/lib/utils";
import { WindowShelf, type WindowShelfProps } from "./WindowShelf";

const LESSON = "sliding-window";

const LEGEND: Record<SWKind, { role: CubeRole; text: string }[]> = {
  intro: [{ role: "plain", text: "ύψος ∝ τιμή" }],
  build: [
    { role: "read", text: "μέσα στο παράθυρο" },
    { role: "found", text: "μόλις μπήκε" },
  ],
  slide: [
    { role: "over", text: "φεύγει" },
    { role: "found", text: "μπαίνει" },
    { role: "read", text: "μέσα / άθροισμα" },
  ],
  rest: [
    { role: "over", text: "φεύγει" },
    { role: "found", text: "μπαίνει · καλύτερο" },
    { role: "read", text: "μέσα / άθροισμα" },
  ],
  cost: [
    { role: "read", text: "μέσα / άθροισμα" },
    { role: "found", text: "καλύτερο" },
  ],
  variable: [
    { role: "read", text: "μέσα στο παράθυρο" },
    { role: "over", text: "επανάληψη" },
    { role: "found", text: "καλύτερο" },
  ],
};

/** What the scene draws for a lesson state. */
export function sceneOf(t: SWState): WindowShelfProps {
  if (t.mode === "fixed") {
    const s = t.s;
    const roles: CubeRole[] = s.values.map((_, i) => {
      if (i === s.leaving) return "over";
      if (i === s.entering) return "found";
      if (i >= s.left && i <= s.right) return "read";
      return "plain";
    });
    const empty = s.right < s.left;
    return {
      items: s.values,
      roles,
      window: empty ? undefined : { left: s.left, right: s.right, tone: "accent" },
      chip: empty
        ? undefined
        : s.formula
          ? { text: s.formula, tone: s.improved ? "accent" : "ink" }
          : { text: `sum = ${s.sum}`, tone: s.improved ? "accent" : "ink" },
      pointers: empty
        ? []
        : [
            { name: "left", index: s.left, tone: "accent" },
            { name: "right", index: s.right, tone: "hot" },
          ],
    };
  }
  const s = t.s;
  const roles: CubeRole[] = s.chars.map((_, i) => {
    if (i === s.repeat) return "over";
    if (i >= s.left && i <= s.right) return s.bestRange && s.improved ? "found" : "read";
    return "scanned";
  });
  const len = Math.max(0, s.right - s.left + 1);
  return {
    items: s.chars,
    roles,
    window:
      len > 0
        ? { left: s.left, right: s.right, tone: s.action === "shrink" ? "shrink" : "grow" }
        : undefined,
    chip: {
      text:
        s.action === "shrink"
          ? `«${s.chars[s.repeat!]}» υπάρχει ήδη → left++`
          : `μήκος ${len} · μέγιστο ${s.best}`,
      tone: s.action === "shrink" ? "danger" : s.improved ? "accent" : "ink",
    },
    pointers: [
      { name: "left", index: s.left, tone: "accent" },
      { name: "right", index: Math.max(s.right, s.left), tone: "hot" },
    ],
  };
}

export function SlidingWindowWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, SW_STEPS.length);
  const def = SW_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const [k, setK] = useState(K);
  const [si, setSi] = useState(0);
  const text = STRINGS[si];

  const ctx = useMemo(() => swCtx(step.index, k, text), [step.index, k, text]);
  const view = def.view(ctx);
  const runKey = `${step.index}:${k}:${text}`;
  const run = useMicroRun(ctx.micro.length, speed, runKey, def.kind === "variable" ? 800 : 900);
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const shown = micro ? micro.state : ctx.idle;
  const counters = micro?.counters ?? ctx.counters;
  const prefix = CODE_PREFIX[def.kind];
  const idleLine =
    def.kind === "slide" && shown.mode === "fixed"
      ? shown.s.improved
        ? "best"
        : "slide"
      : ctx.micro[ctx.micro.length - 1]?.line;
  const line = micro?.line ?? idleLine;
  const activeLabel = def.kind === "intro" || !line ? undefined : `${prefix}-${line}`;
  const message = micro?.message ?? ctx.note;
  const scene = sceneOf(shown);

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
      else if (def.kind === "cost" && (e.key === "+" || e.key === "="))
        setK((v) => Math.min(ROW.length, v + 1));
      else if (def.kind === "cost" && e.key === "-") setK((v) => Math.max(1, v - 1));
    },
    [step, ctx.micro.length, run, def.kind],
  );

  const selector =
    def.kind === "cost" ? (
      <Stepper
        label="Πλάτος παραθύρου k"
        value={`k = ${k}`}
        onPrev={() => setK(Math.max(1, k - 1))}
        onNext={() => setK(Math.min(ROW.length, k + 1))}
        prevDisabled={k <= 1}
        nextDisabled={k >= ROW.length}
        testId="k"
      />
    ) : def.kind === "variable" ? (
      <Stepper
        label="Κείμενο"
        value={`«${text}»`}
        onPrev={() => setSi(Math.max(0, si - 1))}
        onNext={() => setSi(Math.min(STRINGS.length - 1, si + 1))}
        prevDisabled={si <= 0}
        nextDisabled={si >= STRINGS.length - 1}
        testId="text"
      />
    ) : null;

  const fixed = shown.mode === "fixed";
  const stage = (
    <VisualizationStage
      label={`Διάγραμμα συρόμενου παραθύρου: ${view.title}`}
      toolbar={
        <>
          <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
            <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
              {fixed ? `Σταθερό παράθυρο · k = ${ctx.k}` : "Μεταβλητό παράθυρο"}
            </div>
            <div className="text-text text-[13px] font-medium">
              {fixed
                ? "ύψος κύβου ∝ τιμή · γυάλινο πλαίσιο = παράθυρο"
                : "χωρίς επαναλαμβανόμενο χαρακτήρα"}
            </div>
          </div>
          {selector}
        </>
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
      <WindowShelf {...scene} />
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
        nextTitle={SW_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/sliding-window/theory/" }}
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
        title={fixed ? "Αθροίσματα παραθύρων" : "Το παράθυρο"}
        footer="Όλα από την πραγματική εκτέλεση της τρέχουσας εισόδου."
      >
        {fixed && shown.mode === "fixed" ? (
          <>
            <SumBars state={shown.s} />
            <div className="flex flex-wrap gap-1.5" data-testid="counters">
              <Chip label="Καλύτερο" value={shown.s.best ?? "—"} k="best" hot />
              <Chip label="Πράξεις (+/−)" value={counters.ops ?? 0} k="ops" />
              {def.kind === "cost" && <Chip label="Από την αρχή" value={ctx.naive} k="naive" />}
            </div>
          </>
        ) : shown.mode === "var" ? (
          <div className="flex flex-wrap gap-1.5" data-testid="counters">
            <Chip
              label="Στο παράθυρο"
              value={`«${shown.s.chars.slice(shown.s.left, shown.s.right + 1).join("")}»`}
              k="window"
              hot
            />
            <Chip label="Μέγιστο μήκος" value={shown.s.best} k="best" />
            <Chip label="Μεγαλώματα" value={counters.grows ?? 0} k="grows" />
            <Chip label="Μικρύνσεις" value={counters.shrinks ?? 0} k="shrinks" />
          </div>
        ) : null}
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
          items={SW_STEPS.map((s) => ({ title: s.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}

/** Small bar chart of the window sums so far (best highlighted), from the trace state. */
function SumBars({ state }: { state: FixedState }) {
  const total = state.values.length - state.k + 1;
  let scale = 1;
  for (let i = 0; i + state.k <= state.values.length; i++)
    scale = Math.max(
      scale,
      state.values.slice(i, i + state.k).reduce((a, b) => a + b, 0),
    );
  return (
    <div className="mb-2" data-testid="sums">
      <div className="flex items-end gap-1.5" style={{ height: 64 }}>
        {Array.from({ length: total }, (_, j) => {
          const v = state.sums[j];
          const best = j === state.bestAt;
          return (
            <div
              key={j}
              className="flex w-7 flex-col items-center justify-end gap-0.5"
              data-sum={j}
            >
              {v !== undefined && (
                <span
                  className={cn(
                    "tabular font-mono text-[11px] font-semibold",
                    best ? "text-accent-text" : "text-text-2",
                  )}
                >
                  {v}
                </span>
              )}
              <span
                className={cn(
                  "w-full rounded-t-[3px] transition-[height] duration-300",
                  v === undefined
                    ? "bg-surface-2 border-border border border-dashed"
                    : best
                      ? "bg-[var(--viz-done)]"
                      : "bg-[var(--viz-active)]",
                )}
                style={{ height: v === undefined ? 6 : Math.max(4, (40 * v) / scale) }}
              />
            </div>
          );
        })}
      </div>
      <p className="text-muted mt-1 text-[11.5px]">
        Μία ράβδος ανά θέση παραθύρου (αρχή 0…{total - 1}).
      </p>
    </div>
  );
}

function Stepper(props: {
  label: string;
  value: string;
  onPrev(): void;
  onNext(): void;
  prevDisabled: boolean;
  nextDisabled: boolean;
  testId: string;
}) {
  return (
    <div
      className="border-border bg-surface/90 flex items-center gap-1 rounded-lg border p-1 backdrop-blur"
      role="group"
      aria-label={props.label}
    >
      <button
        onClick={props.onPrev}
        disabled={props.prevDisabled}
        className="text-text-2 hover:bg-surface-2 inline-flex h-7 w-7 items-center justify-center rounded-md disabled:opacity-35"
        aria-label={`Προηγούμενο: ${props.label}`}
        data-testid={`${props.testId}-prev`}
      >
        <ChevronLeft size={14} />
      </button>
      <span
        className="tabular text-text px-1.5 font-mono text-[13px] font-semibold"
        data-testid={`${props.testId}-value`}
      >
        {props.value}
      </span>
      <button
        onClick={props.onNext}
        disabled={props.nextDisabled}
        className="text-text-2 hover:bg-surface-2 inline-flex h-7 w-7 items-center justify-center rounded-md disabled:opacity-35"
        aria-label={`Επόμενο: ${props.label}`}
        data-testid={`${props.testId}-next`}
      >
        <ChevronRight size={14} />
      </button>
    </div>
  );
}

function Chip({
  label,
  value,
  k,
  hot,
}: {
  label: string;
  value: number | string;
  k: string;
  hot?: boolean;
}) {
  return (
    <span
      className={cn(
        "rounded-md border px-2 py-0.5 text-[12px]",
        hot
          ? "border-accent/30 bg-accent-soft text-accent-text"
          : "border-border bg-surface-2 text-text-2",
      )}
      data-counter={k}
    >
      {label}: <b className="tabular font-mono">{value}</b>
    </span>
  );
}
