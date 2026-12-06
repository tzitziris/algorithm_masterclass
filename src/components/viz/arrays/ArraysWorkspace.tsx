"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { CodeView } from "@/components/lesson/CodeView";
import { CubeIcon } from "@/components/viz/iso/CubeIcon";
import { LessonTimeline } from "@/components/workspace/LessonTimeline";
import { LessonWorkspace } from "@/components/workspace/LessonWorkspace";
import { LiveStatePanel } from "@/components/workspace/LiveStatePanel";
import { RunControls } from "@/components/workspace/RunControls";
import { StepExplanationPanel } from "@/components/workspace/StepExplanationPanel";
import { useLessonStep } from "@/components/workspace/useLessonStep";
import { VisualizationStage } from "@/components/workspace/VisualizationStage";
import {
  ARR_STEPS,
  arrCtx,
  CODE_PREFIX,
  OVER_X,
  paramRange,
  type ArrKind,
} from "@/content/visual/arrays";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { CAPACITY, CELL_BYTES } from "@/lib/algorithms/arrays/array";
import type { HighlightedSample } from "@/lib/code/types";
import { cn } from "@/lib/utils";
import { ArrayShelf, ARR_TONES, type CubeRole } from "./ArrayShelf";

const LESSON = "arrays";
const COUNTER_NAMES: Record<string, string> = {
  reads: "Αναγνώσεις",
  writes: "Εγγραφές",
  moves: "Μετακινήσεις",
  comparisons: "Συγκρίσεις",
};

const COSTS: { kinds: ArrKind[]; label: string; big: string }[] = [
  { kinds: ["read"], label: "Ανάγνωση a[i]", big: "O(1)" },
  { kinds: ["search"], label: "Αναζήτηση τιμής", big: "O(n)" },
  { kinds: ["insert"], label: "Εισαγωγή στη μέση", big: "O(n)" },
  { kinds: ["remove"], label: "Διαγραφή από τη μέση", big: "O(n)" },
  { kinds: ["append", "full"], label: "Προσθήκη στο τέλος", big: "O(1)" },
];

const LEGEND: Record<ArrKind, { role: CubeRole; text: string }[]> = {
  layout: [{ role: "plain", text: "τιμή σε κελί" }],
  read: [{ role: "read", text: "κελί που διαβάστηκε" }],
  search: [
    { role: "compare", text: "συγκρίνεται" },
    { role: "found", text: "βρέθηκε" },
  ],
  insert: [
    { role: "move", text: "μετακινείται" },
    { role: "moved", text: "μετακινήθηκε" },
    { role: "write", text: "νέα τιμή" },
  ],
  remove: [
    { role: "move", text: "μετακινείται" },
    { role: "moved", text: "μετακινήθηκε" },
  ],
  append: [{ role: "write", text: "νέα τιμή" }],
  full: [
    { role: "write", text: "νέα τιμή" },
    { role: "over", text: "μνήμη άλλου" },
  ],
};

export function ArraysWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, ARR_STEPS.length);
  const def = ARR_STEPS[step.index];
  const speed = useStudyState().prefs.speed;

  // each step keeps its own choice (index / slot / target); earlier steps feed later ones with their defaults
  const [params, setParams] = useState<Record<string, number>>({});
  const ctx = useMemo(() => arrCtx(step.index, params[def.id]), [step.index, params, def.id]);
  const range = def.param ? paramRange(def.param.kind, ctx.before.length) : undefined;
  const setParam = useCallback(
    (v: number) => {
      if (!range) return;
      setParams((p) => ({ ...p, [def.id]: Math.min(range[1], Math.max(range[0], v)) }));
    },
    [range, def.id],
  );

  const view = def.view(ctx);
  const runKey = `${step.index}:${ctx.param}`;
  const run = useMicroRun(ctx.micro.length, speed, runKey, def.kind === "read" ? 900 : 650);
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const shown = micro ? micro.state : ctx.idle;
  const counters = micro?.counters ?? ctx.counters;

  const prefix = CODE_PREFIX[def.kind];
  const activeLabel = micro?.line
    ? `${prefix}-${micro.line}`
    : def.kind === "layout"
      ? undefined
      : ctx.micro.length
        ? `${prefix}-${ctx.micro[ctx.micro.length - 1].line}`
        : undefined;
  const focusRange = { from: `${prefix}-begin`, to: `${prefix}-end` };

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
      else if (e.key === "+" || e.key === "=") setParam(ctx.param + 1);
      else if (e.key === "-") setParam(ctx.param - 1);
    },
    [step, ctx.micro.length, ctx.param, run, setParam],
  );

  const paramText = (() => {
    if (!def.param) return null;
    if (def.param.kind === "target")
      return (
        <>
          x = {ctx.target}
          {ctx.param >= ctx.before.length && (
            <span className="text-muted ml-1 font-sans text-[11px] font-normal">(λείπει)</span>
          )}
        </>
      );
    return <>{def.kind === "insert" ? `θέση i = ${ctx.param}` : `i = ${ctx.param}`}</>;
  })();

  const message = (micro ?? ctx.micro[ctx.micro.length - 1])?.message;

  const stage = (
    <VisualizationStage
      label={`Διάγραμμα πίνακα: ${view.title}`}
      toolbar={
        <>
          <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
            <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
              int[] a = new int[{CAPACITY}]
            </div>
            <div className="text-text text-[13px] font-medium">
              {CAPACITY} ίσα κελιά × {CELL_BYTES} bytes, συνεχόμενα
            </div>
          </div>
          {def.param && range && (
            <div
              className="border-border bg-surface/90 flex items-center gap-1 rounded-lg border p-1 backdrop-blur"
              role="group"
              aria-label={def.param.kind === "target" ? "Τιμή αναζήτησης" : "Θέση"}
            >
              <button
                onClick={() => setParam(ctx.param - 1)}
                disabled={ctx.param <= range[0]}
                className="text-text-2 hover:bg-surface-2 inline-flex h-7 w-7 items-center justify-center rounded-md disabled:opacity-35"
                aria-label="Προηγούμενη επιλογή"
                data-testid="param-prev"
              >
                <ChevronLeft size={14} />
              </button>
              <span
                className="tabular text-text px-1.5 font-mono text-[13px] font-semibold"
                data-testid="param-value"
              >
                {paramText}
              </span>
              <button
                onClick={() => setParam(ctx.param + 1)}
                disabled={ctx.param >= range[1]}
                className="text-text-2 hover:bg-surface-2 inline-flex h-7 w-7 items-center justify-center rounded-md disabled:opacity-35"
                aria-label="Επόμενη επιλογή"
                data-testid="param-next"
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
          {LEGEND[def.kind].map((l) => (
            <li key={l.role} className="flex items-center gap-1.5">
              <CubeIcon
                top={ARR_TONES[l.role].top}
                left={ARR_TONES[l.role].left}
                right={ARR_TONES[l.role].right}
              />{" "}
              {l.text}
            </li>
          ))}
          <li className="flex items-center gap-1.5">
            <span
              className="border-accent inline-block h-3 w-0 border-l-2 border-dashed"
              aria-hidden
            />{" "}
            size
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
      <ArrayShelf
        state={shown}
        showJump={def.kind === "read"}
        overflowValue={def.kind === "full" ? OVER_X : undefined}
        tick={`${runKey}:${run.started ? run.index : "idle"}`}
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
        nextTitle={ARR_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/arrays/theory/" }}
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
        title="Τι κόστισε"
        footer="Οι μετρητές προέρχονται από την πραγματική εκτέλεση της πράξης πάνω στον πίνακα."
      >
        <div className="mb-2 flex flex-wrap gap-1.5" data-testid="counters">
          <span
            className="border-border bg-surface-2 text-text-2 rounded-md border px-2 py-0.5 text-[12px]"
            data-counter="size"
          >
            size / capacity:{" "}
            <b className="tabular font-mono">
              {shown.size} / {CAPACITY}
            </b>
          </span>
          {def.kind !== "layout" &&
            Object.entries(counters)
              .filter(([k, v]) => v > 0 || k === "moves")
              .map(([k, v]) => (
                <span
                  key={k}
                  className="border-accent/30 bg-accent-soft text-accent-text rounded-md border px-2 py-0.5 text-[12px]"
                  data-counter={k}
                >
                  {COUNTER_NAMES[k] ?? k}: <b className="tabular font-mono">{v}</b>
                </span>
              ))}
        </div>
        <table className="w-full text-[13px]" data-testid="cost-table">
          <tbody>
            {COSTS.map((c) => {
              const on = c.kinds.includes(def.kind);
              return (
                <tr
                  key={c.label}
                  className={cn(
                    "border-border border-t first:border-t-0",
                    on && "bg-accent-soft/70",
                  )}
                  data-active={on || undefined}
                >
                  <td className={cn("py-1 pl-1.5", on ? "text-text font-semibold" : "text-text-2")}>
                    {c.label}
                  </td>
                  <td className="py-1 pr-1.5 text-right">
                    <span
                      className={cn(
                        "rounded px-1.5 font-mono text-[12px] font-semibold",
                        on ? "bg-accent text-white dark:text-[#0f1114]" : "bg-surface-2 text-text",
                      )}
                    >
                      {c.big}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {message && def.kind !== "layout" && (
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
          items={ARR_STEPS.map((s) => ({ title: s.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
