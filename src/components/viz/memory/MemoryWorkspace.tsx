"use client";

import { Minus, Plus, RotateCcw } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { CodeView } from "@/components/lesson/CodeView";
import { COUNTER_LABEL } from "@/components/viz/VarsPanel";
import { CubeIcon, CUBE_TONES } from "@/components/viz/iso/CubeIcon";
import { LessonTimeline } from "@/components/workspace/LessonTimeline";
import { LessonWorkspace } from "@/components/workspace/LessonWorkspace";
import { LiveStatePanel } from "@/components/workspace/LiveStatePanel";
import { RunControls } from "@/components/workspace/RunControls";
import { StepExplanationPanel } from "@/components/workspace/StepExplanationPanel";
import { useLessonStep } from "@/components/workspace/useLessonStep";
import { VisualizationStage } from "@/components/workspace/VisualizationStage";
import {
  DEFAULT_INDEX,
  INDEX_MAX,
  INDEX_MIN,
  MEMORY_STEPS,
  memoryCtx,
} from "@/content/visual/memory";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { showCell, type MemState } from "@/lib/algorithms/memory/machine";
import type { HighlightedSample } from "@/lib/code/types";
import { cn } from "@/lib/utils";
import { MemoryBoard } from "./MemoryBoard";

const LESSON = "memory";

export function MemoryWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, MEMORY_STEPS.length);
  const def = MEMORY_STEPS[step.index];
  const speed = useStudyState().prefs.speed;

  // Learner override of the array index, valid only on the step where it was made.
  const [override, setOverride] = useState<{ step: number; i: number } | null>(null);
  const i = override && override.step === step.index ? override.i : DEFAULT_INDEX;
  const setI = useCallback(
    (v: number) =>
      setOverride({ step: step.index, i: Math.min(INDEX_MAX, Math.max(INDEX_MIN, v)) }),
    [step.index],
  );

  const ctx = useMemo(() => memoryCtx(step.index, i), [step.index, i]);
  const view = def.view(ctx);

  const runKey = `${step.index}:${i}`;
  const run = useMicroRun(ctx.micro.length, speed, runKey, 900);
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const shown: MemState = micro ? micro.state : ctx.after;

  const counterSource = micro ?? ctx.micro[ctx.micro.length - 1];
  const stepCounters = Object.fromEntries(
    Object.entries(counterSource?.counters ?? { reads: 0, writes: 0, hops: 0 }).map(([k, v]) => [
      k,
      v - (ctx.baseCounters[k] ?? 0),
    ]),
  );

  // Spotlight the code that has run so far; lines that have not run yet are dimmed.
  const lastLine = def.upTo > 0 ? `L${def.upTo - 1}` : "head";
  const focusRange = {
    from: "head",
    to: ctx.error ? (ctx.micro[ctx.micro.length - 1]?.line ?? lastLine) : lastLine,
  };
  const activeLabel = micro?.line;

  const onKey = useCallback(
    (e: KeyboardEvent, ui: { toggleFullscreen(): void }) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        step.next();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        step.prev();
      } else if (e.key === " " && ctx.micro.length > 0) {
        if ((e.target as HTMLElement).tagName === "BUTTON") return;
        e.preventDefault();
        run.toggle();
      } else if (e.key === "f") ui.toggleFullscreen();
      else if (def.usesIndex && (e.key === "+" || e.key === "=")) setI(i + 1);
      else if (def.usesIndex && e.key === "-") setI(i - 1);
    },
    [step, ctx.micro.length, run, def.usesIndex, setI, i],
  );

  const changedNow = run.started ? [] : ctx.changed;
  const focusAddrs = new Set([...(shown.focus.read ?? []), ...(shown.focus.write ?? [])]);

  const stage = (
    <VisualizationStage
      label={`Διάγραμμα μνήμης: ${view.title}`}
      toolbar={
        <>
          <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
            <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
              Μνήμη
            </div>
            <div className="text-text text-[13px] font-medium">
              12 κελιά × 4 bytes · διευθύνσεις 100–144
            </div>
          </div>
          {def.usesIndex && (
            <div
              className="border-border bg-surface/90 flex items-center gap-1 rounded-lg border p-1 backdrop-blur"
              role="group"
              aria-label="Δείκτης πίνακα i"
            >
              <button
                onClick={() => setI(i - 1)}
                disabled={i <= INDEX_MIN}
                className="text-text-2 hover:bg-surface-2 inline-flex h-7 w-7 items-center justify-center rounded-md disabled:opacity-35"
                aria-label="Μείωση του i"
                data-testid="i-dec"
              >
                <Minus size={13} />
              </button>
              <span
                className="tabular text-text px-1.5 font-mono text-[13px] font-semibold"
                data-testid="i-value"
              >
                a[{i}]
              </span>
              <button
                onClick={() => setI(i + 1)}
                disabled={i >= INDEX_MAX}
                className="text-text-2 hover:bg-surface-2 inline-flex h-7 w-7 items-center justify-center rounded-md disabled:opacity-35"
                aria-label="Αύξηση του i"
                data-testid="i-inc"
              >
                <Plus size={13} />
              </button>
              {i !== DEFAULT_INDEX && (
                <button
                  onClick={() => setOverride(null)}
                  className="text-muted hover:bg-surface-2 hover:text-text inline-flex h-7 items-center rounded-md px-1.5"
                  aria-label="Επαναφορά του i"
                >
                  <RotateCcw size={13} />
                </button>
              )}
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
            <CubeIcon {...CUBE_TONES.built} /> τιμή
          </li>
          <li className="flex items-center gap-1.5">
            <CubeIcon {...CUBE_TONES.done} /> διεύθυνση →
          </li>
          <li className="flex items-center gap-1.5">
            <CubeIcon {...CUBE_TONES.ghost} dashed /> null
          </li>
          <li className="flex items-center gap-1.5">
            <CubeIcon {...CUBE_TONES.read} /> ανάγνωση
          </li>
          <li className="flex items-center gap-1.5">
            <CubeIcon {...CUBE_TONES.hot} /> εγγραφή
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
      <MemoryBoard state={shown} changed={changedNow} tick={`${runKey}:${run.index}`} />
    </VisualizationStage>
  );

  const vars = Object.entries(shown.vars);
  const panel = (
    <>
      <StepExplanationPanel
        view={view}
        index={step.index}
        total={step.total}
        onPrev={step.prev}
        onNext={step.next}
        nextTitle={MEMORY_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/memory/theory/" }}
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
        title="Ποιος κρατά τι"
        footer="Αναγνώσεις, εγγραφές και άλματα μετρώνται από την εκτέλεση του τρέχοντος βήματος."
      >
        {vars.length === 0 ? (
          <p className="text-muted text-[13px]">Τίποτα δεν έχει αποθηκευτεί ακόμη.</p>
        ) : (
          <table className="w-full text-[13px]" data-testid="holds-table">
            <thead>
              <tr className="text-muted text-left text-[11px] tracking-wide uppercase">
                <th className="pb-1 font-semibold">Όνομα</th>
                <th className="pb-1 font-semibold">Κελί</th>
                <th className="pb-1 text-right font-semibold">Κρατά</th>
              </tr>
            </thead>
            <tbody>
              {vars.map(([name, addr]) => {
                const cell = shown.cells.find((c) => c.addr === addr)!;
                const hot = focusAddrs.has(addr) || changedNow.includes(addr);
                return (
                  <tr
                    key={name}
                    className={cn(
                      "border-border border-t transition-colors",
                      hot && "bg-accent-soft/70",
                    )}
                    data-testid={`holds-${name}`}
                  >
                    <td className="text-text py-1.5 pl-1 font-mono font-semibold">{name}</td>
                    <td className="tabular text-muted py-1.5 font-mono">{addr}</td>
                    <td
                      className={cn(
                        "tabular py-1.5 pr-1 text-right font-mono font-semibold",
                        cell.kind === "null" ? "text-muted" : "text-text",
                      )}
                    >
                      {showCell(cell)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        {ctx.micro.length > 0 && (
          <div className="border-border mt-3 border-t pt-3" data-testid="run-state">
            <div className="text-muted mb-1 flex items-center justify-between text-[11px] font-semibold tracking-wide uppercase">
              <span>Τρέχουσα πράξη</span>
              <span className="tabular normal-case">
                {run.started ? `βήμα ${run.index + 1}/${run.length}` : "ολοκληρωμένη"}
              </span>
            </div>
            <p className="text-text-2 text-[13px] leading-snug">
              {(micro ?? ctx.micro[ctx.micro.length - 1]).message.replace(/\*\*|`/g, "")}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {Object.entries(stepCounters).map(([k, v]) => (
                <span
                  key={k}
                  className="border-accent/30 bg-accent-soft text-accent-text rounded-md border px-2 py-0.5 text-[12px]"
                >
                  {COUNTER_LABEL[k] ?? k}: <b className="tabular font-mono">{v}</b>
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
          items={MEMORY_STEPS.map((s) => ({ title: s.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
