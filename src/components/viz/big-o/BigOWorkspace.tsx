"use client";

import { Minus, Pause, Play, Plus, RotateCcw, StepBack, StepForward } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { CodeView } from "@/components/lesson/CodeView";
import { COUNTER_LABEL } from "@/components/viz/VarsPanel";
import { LessonTimeline } from "@/components/workspace/LessonTimeline";
import { LessonWorkspace } from "@/components/workspace/LessonWorkspace";
import { LiveStatePanel } from "@/components/workspace/LiveStatePanel";
import { StepExplanationPanel } from "@/components/workspace/StepExplanationPanel";
import { useLessonStep } from "@/components/workspace/useLessonStep";
import { VisualizationStage } from "@/components/workspace/VisualizationStage";
import { BIG_O_STEPS, bigOCtx, FOCUS_PREFIX } from "@/content/visual/big-o";
import { usePlayback } from "@/hooks/usePlayback";
import { useStudyState } from "@/hooks/useStudyState";
import type { ArrayState } from "@/lib/algorithms/array-state";
import {
  traceBinarySearch,
  traceFirst,
  traceHasDuplicatePair,
  traceSum,
} from "@/lib/algorithms/big-o/counting";
import { CLASSES, worstCaseInput, type ClassKey } from "@/lib/algorithms/big-o/terraces";
import type { HighlightedSample } from "@/lib/code/types";
import { actions } from "@/lib/storage/store";
import type { Trace, VarValue } from "@/lib/trace/types";
import { cn } from "@/lib/utils";
import { ComplexityTerraces } from "./ComplexityTerraces";

const N_MIN = 1;
const N_MAX = 32;
const LESSON = "big-o";

function traceOf(key: ClassKey, n: number): Trace<ArrayState> {
  const { a, target } = worstCaseInput(n);
  if (key === "first") return traceFirst(a);
  if (key === "binary") return traceBinarySearch(a, target);
  if (key === "sum") return traceSum(a);
  return traceHasDuplicatePair(a);
}

const fmtVar = (v: VarValue) =>
  v === null ? "null" : Array.isArray(v) ? `[${v.join(", ")}]` : String(v);
const fmtTheory = (v: number) =>
  Number.isInteger(v)
    ? v.toLocaleString("el-GR")
    : v.toLocaleString("el-GR", { maximumFractionDigits: 2 });

/** Small isometric cube icon for the legend (shape + colour, never colour alone). */
function CubeIcon({
  top,
  left,
  right,
  dashed,
}: {
  top: string;
  left: string;
  right: string;
  dashed?: boolean;
}) {
  const stroke = {
    stroke: "var(--iso-edge)",
    strokeWidth: 0.8,
    strokeDasharray: dashed ? "1.6 1.4" : undefined,
  };
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
      <polygon points="8,1.5 14,5 8,8.5 2,5" fill={top} {...stroke} />
      <polygon points="2,5 8,8.5 8,15 2,11.5" fill={left} {...stroke} />
      <polygon points="8,8.5 14,5 14,11.5 8,15" fill={right} {...stroke} />
    </svg>
  );
}

export function BigOWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, BIG_O_STEPS.length);
  const def = BIG_O_STEPS[step.index];
  const speed = useStudyState().prefs.speed;

  // Learner override of n, valid only for the step where it was made.
  const [override, setOverride] = useState<{ step: number; n: number } | null>(null);
  const n = override && override.step === step.index ? override.n : def.n;
  const setN = useCallback(
    (v: number) =>
      setOverride({ step: step.index, n: Math.min(N_MAX, Math.max(N_MIN, Math.round(v))) }),
    [step.index],
  );

  const ctx = useMemo(() => bigOCtx(n), [n]);
  const view = def.view(ctx);
  const { a: values } = useMemo(() => worstCaseInput(n), [n]);

  // Real execution of the class in focus. Until the learner presses Play we show the finished run.
  const trace = useMemo(() => (def.focus ? traceOf(def.focus, n) : null), [def.focus, n]);
  const traceKey = `${step.index}:${def.focus}:${n}`;
  const pb = usePlayback(trace?.length ?? 0, speed, traceKey, 650);
  const [started, setStarted] = useState<string | null>(null);
  const isStarted = started === traceKey;
  const tstep = trace ? trace[isStarted ? pb.index : trace.length - 1] : null;
  const counterName = tstep ? Object.keys(tstep.counters ?? {})[0] : undefined;
  const done = tstep && counterName ? (tstep.counters?.[counterName] ?? 0) : 0;

  // Before Play the focused slab shows its finished count in neutral colours; during a run cubes light up one by one.
  const run = def.focus && tstep && isStarted ? { key: def.focus, done, array: tstep.state } : null;

  const startOrToggle = useCallback(() => {
    if (!trace) return;
    if (!isStarted) {
      setStarted(traceKey);
      pb.restart();
    } else pb.toggle();
  }, [trace, isStarted, traceKey, pb]);

  const prefix = def.focus ? FOCUS_PREFIX[def.focus] : null;
  const focusRange = prefix ? { from: `${prefix}-begin`, to: `${prefix}-end` } : null;
  const activeLabel = prefix && isStarted && tstep?.line ? `${prefix}-${tstep.line}` : undefined;

  const onKey = useCallback(
    (e: KeyboardEvent, ui: { toggleFullscreen(): void }) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        step.next();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        step.prev();
      } else if (e.key === " " && trace) {
        if ((e.target as HTMLElement).tagName === "BUTTON") return;
        e.preventDefault();
        startOrToggle();
      } else if (e.key === "f") ui.toggleFullscreen();
      else if (e.key === "+" || e.key === "=") setN(n * 2);
      else if (e.key === "-") setN(n / 2);
    },
    [step, trace, startOrToggle, setN, n],
  );

  const nextTitle = BIG_O_STEPS[step.index + 1]?.title;

  const stage = (
    <VisualizationStage
      label={`Διάγραμμα: ${view.title}`}
      toolbar={
        <>
          <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
            <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
              Βήματα ανά κλάση
            </div>
            <div className="text-text text-[13px] font-medium">Κάθε κύβος = 1 πραγματικό βήμα</div>
          </div>
          <div
            className="border-border bg-surface/90 flex items-center gap-1 rounded-lg border p-1 backdrop-blur"
            role="group"
            aria-label="Μέγεθος εισόδου n"
          >
            <button
              onClick={() => setN(n / 2)}
              disabled={n <= N_MIN}
              className="text-text-2 hover:bg-surface-2 inline-flex h-7 items-center gap-0.5 rounded-md px-2 text-[12.5px] font-medium disabled:opacity-35"
              aria-label="Υποδιπλασιασμός του n"
              data-testid="n-half"
            >
              <Minus size={13} />
              ÷2
            </button>
            <label className="text-muted flex items-center gap-2 px-1 text-[13px]">
              <span
                className="tabular text-text w-12 font-mono font-semibold"
                data-testid="n-value"
              >
                n={n}
              </span>
              <input
                type="range"
                min={N_MIN}
                max={N_MAX}
                value={n}
                onChange={(e) => setN(Number(e.target.value))}
                className="h-1.5 w-24 cursor-pointer accent-[var(--accent)] sm:w-32"
                aria-label="Μέγεθος εισόδου n"
                aria-valuetext={`n = ${n}`}
                data-testid="n-slider"
              />
            </label>
            <button
              onClick={() => setN(n * 2)}
              disabled={n >= N_MAX}
              className="text-text-2 hover:bg-surface-2 inline-flex h-7 items-center gap-0.5 rounded-md px-2 text-[12.5px] font-medium disabled:opacity-35"
              aria-label="Διπλασιασμός του n"
              data-testid="n-double"
            >
              <Plus size={13} />
              ×2
            </button>
            {n !== def.n && (
              <button
                onClick={() => setOverride(null)}
                className="text-muted hover:bg-surface-2 hover:text-text inline-flex h-7 items-center rounded-md px-1.5"
                aria-label={`Επαναφορά στο n = ${def.n} του βήματος`}
                title={`Επαναφορά (n = ${def.n})`}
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
            <CubeIcon
              top="var(--iso-cube-top)"
              left="var(--iso-cube-left)"
              right="var(--iso-cube-right)"
            />{" "}
            1 βήμα
          </li>
          {def.focus && (
            <>
              <li className="flex items-center gap-1.5">
                <CubeIcon
                  top="var(--iso-hot-top)"
                  left="var(--iso-hot-left)"
                  right="var(--iso-hot-right)"
                />{" "}
                τρέχον
              </li>
              <li className="flex items-center gap-1.5">
                <CubeIcon
                  top="var(--iso-done-top)"
                  left="var(--iso-done-left)"
                  right="var(--iso-done-right)"
                />{" "}
                ✓ έγινε
              </li>
              <li className="flex items-center gap-1.5">
                <CubeIcon top="transparent" left="transparent" right="transparent" dashed /> επόμενο
              </li>
            </>
          )}
          {!def.focus && (
            <li className="flex items-center gap-1.5">
              <svg width="16" height="12" viewBox="0 0 16 12" aria-hidden>
                <polygon
                  points="8,1 15,6 8,11 1,6"
                  fill="none"
                  stroke="var(--iso-ghost)"
                  strokeDasharray="2 1.6"
                />
              </svg>
              θέση n² χωρίς σύγκριση
            </li>
          )}
        </ul>
      }
      controls={
        trace && (
          <div
            className="border-border bg-surface/95 flex items-center gap-1 rounded-xl border p-1 shadow-sm backdrop-blur"
            role="group"
            aria-label="Εκτέλεση αλγορίθμου"
          >
            <button
              onClick={() => {
                if (!isStarted) {
                  setStarted(traceKey);
                  pb.seek(Math.max(0, pb.length - 2));
                } else pb.prev();
              }}
              disabled={isStarted && pb.index === 0}
              className="text-text-2 hover:bg-surface-2 inline-flex h-8 w-8 items-center justify-center rounded-lg disabled:opacity-35"
              aria-label="Προηγούμενη πράξη"
            >
              <StepBack size={15} />
            </button>
            <button
              onClick={startOrToggle}
              className="bg-accent inline-flex h-8 min-w-[112px] items-center justify-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold text-white hover:brightness-110 dark:text-[#0f1114]"
              data-testid="run-toggle"
              title="Εκτέλεση (Space)"
            >
              {isStarted && pb.playing ? <Pause size={14} /> : <Play size={14} />}
              {isStarted && pb.playing
                ? "Παύση"
                : isStarted && pb.index < pb.length - 1
                  ? "Συνέχεια"
                  : "Εκτέλεση"}
            </button>
            <button
              onClick={() => {
                if (!isStarted) {
                  setStarted(traceKey);
                  pb.seek(0);
                } else pb.next();
              }}
              disabled={isStarted && pb.index >= pb.length - 1}
              className="text-text-2 hover:bg-surface-2 inline-flex h-8 w-8 items-center justify-center rounded-lg disabled:opacity-35"
              aria-label="Επόμενη πράξη"
            >
              <StepForward size={15} />
            </button>
            <select
              className="border-border bg-surface text-text h-8 rounded-lg border px-1 text-[12.5px]"
              value={speed}
              onChange={(e) => actions.setPrefs({ speed: Number(e.target.value) })}
              aria-label="Ταχύτητα εκτέλεσης"
            >
              {[0.5, 1, 2, 4].map((s) => (
                <option key={s} value={s}>
                  {s}×
                </option>
              ))}
            </select>
          </div>
        )
      }
    >
      <ComplexityTerraces n={n} values={values} focus={def.focus} run={run} />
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
        nextTitle={nextTitle}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/big-o/theory/" }}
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
        title="Βήματα που μετρήθηκαν"
        footer={
          <>
            Πραγματικά = πράξεις που μέτρησε η εκτέλεση της υλοποίησης (χειρότερη περίπτωση). g(n) =
            η θεωρητική συνάρτηση της κλάσης.
          </>
        }
      >
        <table className="w-full text-[13px]" data-testid="ops-table">
          <thead>
            <tr className="text-muted text-left text-[11px] tracking-wide uppercase">
              <th className="pb-1 font-semibold">Κλάση</th>
              <th className="pb-1 text-right font-semibold">Πραγματικά</th>
              <th className="pb-1 text-right font-semibold">g(n)</th>
            </tr>
          </thead>
          <tbody>
            {CLASSES.map((c) => {
              const isFocus = def.focus === c.key;
              const running = isFocus && isStarted;
              return (
                <tr
                  key={c.key}
                  className={cn(
                    "border-border border-t transition-colors",
                    isFocus && "bg-accent-soft/70",
                  )}
                  data-testid={`ops-row-${c.key}`}
                >
                  <td className="py-1.5 pl-1">
                    <span className="text-text font-mono font-semibold">{c.big}</span>{" "}
                    <span className="text-muted text-[12px]">{c.name}</span>
                  </td>
                  <td className="tabular text-text py-1.5 text-right font-mono font-semibold">
                    {running ? `${done}/${ctx.ops[c.key]}` : ctx.ops[c.key].toLocaleString("el-GR")}
                  </td>
                  <td
                    className="tabular text-muted py-1.5 pr-1 text-right font-mono"
                    title={`g(n) = ${c.g}`}
                  >
                    {fmtTheory(c.theory(n))}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="text-muted mt-1.5 text-[12px]">
          Για <span className="text-text font-mono font-semibold">n = {n}</span> (σε σχέση με n ={" "}
          {ctx.h}: ×
          {ctx.ops.sum && ctx.half.sum
            ? (ctx.ops.sum / ctx.half.sum).toLocaleString("el-GR", { maximumFractionDigits: 2 })
            : "—"}{" "}
          για O(n)).
        </p>
        {tstep && def.focus && (
          <div className="border-border mt-3 border-t pt-3" data-testid="run-state">
            <div className="text-muted mb-1 flex items-center justify-between text-[11px] font-semibold tracking-wide uppercase">
              <span>Εκτέλεση {CLASSES.find((c) => c.key === def.focus)!.fn}</span>
              <span className="tabular normal-case">
                {isStarted ? `βήμα ${pb.index + 1}/${pb.length}` : "ολοκληρωμένη"}
              </span>
            </div>
            <p className="text-text-2 text-[13px] leading-snug">
              {tstep.message.replace(/\*\*|`/g, "")}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {Object.entries(tstep.counters ?? {}).map(([k, v]) => (
                <span
                  key={k}
                  className="border-accent/30 bg-accent-soft text-accent-text rounded-md border px-2 py-0.5 text-[12px]"
                >
                  {COUNTER_LABEL[k] ?? k}: <b className="tabular font-mono">{v}</b>
                </span>
              ))}
              {Object.entries(tstep.vars ?? {}).map(([k, v]) => (
                <span
                  key={k}
                  className="border-border bg-surface-2 text-text-2 rounded-md border px-2 py-0.5 font-mono text-[12px]"
                >
                  {k} = <b className="text-text">{fmtVar(v)}</b>
                </span>
              ))}
            </div>
          </div>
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
          items={BIG_O_STEPS.map((s) => ({ title: s.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
