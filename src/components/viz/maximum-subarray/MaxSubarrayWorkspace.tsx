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
import {
  CODE_PREFIX,
  msCtx,
  MS_STEPS,
  type MSKind,
  type MSState,
} from "@/content/visual/maximum-subarray";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { traceKadane } from "@/lib/algorithms/maximum-subarray/kadane";
import type { HighlightedSample } from "@/lib/code/types";
import { cn } from "@/lib/utils";
import { RunScene, type RunColumn, type RunSceneProps } from "./RunScene";

const LESSON = "maximum-subarray";
const fmt = (v: number) => (v < 0 ? `−${-v}` : String(v));

const LEGEND: Record<MSKind, { role: CubeRole | "pit"; text: string }[]> = {
  intro: [{ role: "plain", text: "τιμή" }],
  kadane: [
    { role: "compare", text: "τρέχον κελί" },
    { role: "read", text: "τρέχον run" },
    { role: "found", text: "καλύτερο" },
    { role: "pit", text: "χρέος → 0" },
  ],
  negative: [
    { role: "found", text: "καλύτερο" },
    { role: "pit", text: "χρέος → 0" },
  ],
  rise: [
    { role: "compare", text: "τρέχον σκαλί" },
    { role: "found", text: "άνοδος / καλύτερο" },
  ],
};

/** Largest positive best-run of a row (fixes column heights across a whole run). */
export function runScale(values: readonly number[]): number {
  return Math.max(1, ...traceKadane(values).trace.map((t) => Math.max(...t.state.dp, 0)));
}

/** What the scene draws for a lesson state. */
export function sceneOf(t: MSState, scale: number): RunSceneProps {
  if (t.mode === "kadane") {
    const s = t.s;
    const lastDrop = s.drops.filter((d) => d < s.i).pop() ?? -1;
    const inBest = (k: number) =>
      s.bestRange !== null && s.i >= 0 && k >= s.bestRange[0] && k <= s.bestRange[1];
    const roles: CubeRole[] = s.values.map((_, k) => {
      if (k > s.i) return "plain";
      if (k === s.i) return s.dropped ? "over" : inBest(k) ? "found" : "compare";
      if (inBest(k)) return "found";
      if (k <= lastDrop) return "scanned";
      return "read";
    });
    const columns: RunColumn[] = s.values.map((_, k) => {
      const v = s.dp[k];
      if (v === undefined) return { at: k, role: "plain" };
      if (v < 0) return { at: k, value: 0, role: "over", pit: true, label: `${fmt(v)} → 0` };
      const role: CubeRole =
        s.bestRange && k === s.bestRange[1] ? "found" : k === s.i ? "compare" : "plain";
      return { at: k, value: v, role, label: String(v) };
    });
    return {
      values: s.values,
      roles,
      columns,
      maxValue: scale,
      range: s.i >= 0 && s.bestRange ? s.bestRange : undefined,
      backLabel: "καλύτερο run ως εδώ",
      chip:
        s.i >= 0
          ? {
              text: `run = ${fmt(s.run)} · best = ${fmt(s.best)}`,
              tone: s.dropped ? "danger" : s.improved ? "accent" : "ink",
            }
          : undefined,
    };
  }
  const s = t.s;
  const min = Math.min(...s.prefix);
  const columns: RunColumn[] = s.prefix.map((p, idx) => {
    const at = idx - 1;
    if (idx > s.j) return { at, role: "plain" };
    const h = p - min;
    const isCur = idx === s.j;
    if (isCur && p > s.prefix[s.low])
      return { at, value: h, role: "compare", sliceFrom: s.prefix[s.low] - min, label: String(p) };
    const role: CubeRole =
      idx === s.bestRise[1] ? "found" : idx === s.low ? "read" : isCur ? "compare" : "plain";
    return { at, value: h, role, label: String(p) };
  });
  const roles: CubeRole[] = s.values.map((_, k) =>
    k >= s.bestRise[0] && k <= s.bestRise[1] - 1
      ? "found"
      : k === s.j - 1
        ? "compare"
        : k < s.j
          ? "plain"
          : "plain",
  );
  return {
    values: s.values,
    roles,
    columns,
    maxValue: scale,
    level: { value: s.prefix[s.low] - min, from: s.low - 1, to: s.j - 1 },
    range: [s.bestRise[0], s.bestRise[1] - 1],
    backLabel: "σκάλα prefix sums",
    chip: {
      text: `P[${s.j}] − P[${s.low}] = ${fmt(s.prefix[s.j])} − ${fmt(s.prefix[s.low])} = ${fmt(s.prefix[s.j] - s.prefix[s.low])} · best = ${fmt(s.best)}`,
      tone: s.improved ? "accent" : "ink",
    },
  };
}

export function MaxSubarrayWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, MS_STEPS.length);
  const def = MS_STEPS[step.index];
  const speed = useStudyState().prefs.speed;

  const ctx = useMemo(() => msCtx(step.index), [step.index]);
  const view = def.view(ctx);
  const run = useMicroRun(ctx.micro.length, speed, `${step.index}`, 950);
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const shown = micro ? micro.state : ctx.idle;
  const counters = micro?.counters ?? ctx.counters;
  const prefix = CODE_PREFIX[def.kind];
  const lineOf = (st: MSState) =>
    st.mode === "kadane"
      ? st.s.i < 0
        ? undefined
        : st.s.dropped
          ? "drop"
          : st.s.improved
            ? "best"
            : "add"
      : st.s.improved
        ? "best"
        : st.s.newLow
          ? "low"
          : "rise";
  const line = micro?.line ?? lineOf(ctx.idle);
  const activeLabel = line ? `${prefix}-${line}` : undefined;
  const message = micro?.message ?? ctx.note;
  const scale = useMemo(() => {
    const vals = shown.s.values;
    if (shown.mode === "kadane") return runScale(vals);
    return Math.max(1, Math.max(...shown.s.prefix) - Math.min(...shown.s.prefix));
  }, [shown]);
  const scene = sceneOf(shown, scale);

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
      label={`Διάγραμμα μέγιστου κομματιού: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            {def.kind === "rise" ? "Σκάλα prefix sums" : "Αλγόριθμος του Kadane"}
          </div>
          <div className="text-text text-[13px] font-medium">
            {def.kind === "rise"
              ? "ύψος = P[j] − ελάχιστο"
              : "πίσω: ύψος στήλης = καλύτερο run που τελειώνει εκεί"}
          </div>
        </div>
      }
      legend={
        <ul
          className="border-border bg-surface/90 text-text-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-2.5 py-1.5 text-[12px] backdrop-blur max-sm:hidden"
          aria-label="Υπόμνημα"
        >
          {LEGEND[def.kind].map((l) => {
            const t = l.role === "pit" ? ARR_TONES.over : ARR_TONES[l.role];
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
      <RunScene {...scene} />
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
        nextTitle={MS_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/maximum-subarray/theory/" }}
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
        title="Οι δύο αριθμοί"
        footer="Από την πραγματική εκτέλεση για την τρέχουσα είσοδο."
      >
        <dl className="grid gap-1.5 text-[13px]" data-testid="totals">
          {shown.mode === "kadane" ? (
            <>
              <Row
                label="Τρέχον run"
                value={shown.s.i < 0 ? "—" : String(shown.s.run)}
                testId="run"
              />
              <Row
                label="Καλύτερο μέχρι τώρα"
                value={shown.s.i < 0 ? "—" : String(shown.s.best)}
                testId="best"
                hot
              />
              <Row label="Πεταμένα χρέη" value={String(shown.s.drops.length)} testId="drops" />
            </>
          ) : (
            <>
              <Row
                label="Χαμηλότερο σκαλί"
                value={`P[${shown.s.low}] = ${shown.s.prefix[shown.s.low]}`}
                testId="low"
              />
              <Row label="Μέγιστη άνοδος" value={String(shown.s.best)} testId="best" hot />
            </>
          )}
          <Row
            label="Κομμάτια που θα δοκίμαζε η ωμή βία"
            value={String(ctx.stretches)}
            testId="stretches"
          />
          <Row label="Βήματα του περάσματος" value={String(counters.steps ?? 0)} testId="steps" />
        </dl>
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
          items={MS_STEPS.map((s) => ({ title: s.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}

function Row({
  label,
  value,
  hot,
  testId,
}: {
  label: string;
  value: string;
  hot?: boolean;
  testId?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between rounded-md px-1.5 py-1",
        hot && "bg-accent-soft/70",
      )}
    >
      <dt className="text-text-2">{label}</dt>
      <dd
        className="tabular bg-surface-2 text-text rounded px-1.5 font-mono font-semibold"
        data-testid={testId}
      >
        {value}
      </dd>
    </div>
  );
}
