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
  ANY,
  CODE_PREFIX,
  K_DEFAULT,
  K_MAX,
  psCtx,
  PS_STEPS,
  ROW,
  TOTALS,
  UPDATE,
  type PSKind,
} from "@/content/visual/prefix-sums";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import type { HighlightedSample } from "@/lib/code/types";
import { cn } from "@/lib/utils";
import { PrefixScene } from "./PrefixScene";

const LESSON = "prefix-sums";
const MAX_TOTAL = TOTALS[TOTALS.length - 1] + (UPDATE.to - ROW[UPDATE.at]);

const LEGEND: Record<PSKind, { role: CubeRole; text: string }[]> = {
  naive: [{ role: "compare", text: "προστέθηκε" }],
  build: [{ role: "write", text: "μόλις γράφτηκε" }],
  query: [
    { role: "found", text: "το κομμάτι = η διαφορά" },
    { role: "read", text: "total[j]" },
    { role: "compare", text: "total[i − 1]" },
  ],
  any: [
    { role: "found", text: "το κομμάτι = η διαφορά" },
    { role: "read", text: "total[j]" },
    { role: "compare", text: "total[i − 1]" },
  ],
  start: [
    { role: "found", text: "το κομμάτι = η διαφορά" },
    { role: "read", text: "total[j]" },
  ],
  update: [{ role: "write", text: "άλλαξε / διόρθωση" }],
  count: [
    { role: "compare", text: "τρέχον total" },
    { role: "read", text: "ίσο με total − k" },
    { role: "found", text: "κομμάτι με άθροισμα k" },
  ],
};

export function PrefixWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, PS_STEPS.length);
  const def = PS_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const [range, setRange] = useState<[number, number]>(ANY);
  const [k, setK] = useState(K_DEFAULT);

  const ctx = useMemo(() => psCtx(step.index, range, k), [step.index, range, k]);
  const view = def.view(ctx);
  const runKey = `${step.index}:${range.join("-")}:${k}`;
  const run = useMicroRun(ctx.micro.length, speed, runKey, def.kind === "build" ? 750 : 900);
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const shown = micro ? micro.state : ctx.idle;
  const counters = micro?.counters ?? ctx.counters;
  const prefix = CODE_PREFIX[def.kind];
  const single = def.kind === "query" || def.kind === "any" || def.kind === "start";
  const idleLine = single
    ? ctx.range[0] === 0
      ? "from-start"
      : "query"
    : ctx.micro[ctx.micro.length - 1]?.line;
  const line = micro?.line ?? idleLine;
  const activeLabel = line ? `${prefix}-${line}` : undefined;
  const message = micro?.message ?? ctx.note;

  const setI = (i: number) => setRange(([, j]) => [Math.max(0, Math.min(i, j)), j]);
  const setJ = (j: number) => setRange(([i]) => [i, Math.min(ROW.length - 1, Math.max(j, i))]);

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
      else if (def.kind === "count" && (e.key === "+" || e.key === "="))
        setK((v) => Math.min(K_MAX, v + 1));
      else if (def.kind === "count" && e.key === "-") setK((v) => Math.max(1, v - 1));
    },
    [step, ctx.micro.length, run, def.kind],
  );

  const stage = (
    <VisualizationStage
      label={`Διάγραμμα prefix sums: ${view.title}`}
      toolbar={
        <>
          <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
            <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
              Prefix sums
            </div>
            <div className="text-text text-[13px] font-medium">
              πίσω: ύψος στήλης ∝ σύνολο ως εκεί
            </div>
          </div>
          {def.kind === "any" && (
            <>
              <Stepper
                label="Αρχή i"
                value={`i = ${range[0]}`}
                onPrev={() => setI(range[0] - 1)}
                onNext={() => setI(range[0] + 1)}
                prevDisabled={range[0] <= 0}
                nextDisabled={range[0] >= range[1]}
                testId="i"
              />
              <Stepper
                label="Τέλος j"
                value={`j = ${range[1]}`}
                onPrev={() => setJ(range[1] - 1)}
                onNext={() => setJ(range[1] + 1)}
                prevDisabled={range[1] <= range[0]}
                nextDisabled={range[1] >= ROW.length - 1}
                testId="j"
              />
            </>
          )}
          {def.kind === "count" && (
            <Stepper
              label="Ζητούμενο άθροισμα k"
              value={`k = ${k}`}
              onPrev={() => setK(Math.max(1, k - 1))}
              onNext={() => setK(Math.min(K_MAX, k + 1))}
              prevDisabled={k <= 1}
              nextDisabled={k >= K_MAX}
              testId="k"
            />
          )}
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
      <PrefixScene state={shown} maxTotal={MAX_TOTAL} />
    </VisualizationStage>
  );

  const naiveAdds = ctx.range[1] - ctx.range[0] + 1;
  const panel = (
    <>
      <StepExplanationPanel
        view={view}
        index={step.index}
        total={step.total}
        onPrev={step.prev}
        onNext={step.next}
        nextTitle={PS_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/prefix-sums/theory/" }}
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

      <LiveStatePanel title="Έλεγχος" footer="Και οι δύο δρόμοι υπολογίζονται από την ίδια είσοδο.">
        {(def.kind === "naive" ||
          def.kind === "query" ||
          def.kind === "any" ||
          def.kind === "start") && (
          <table className="w-full text-[13px]" data-testid="check-table">
            <tbody>
              <tr className="border-border border-b">
                <td className="text-text-2 py-1 pl-1">Ένα-ένα</td>
                <td className="py-1 pr-1 text-right font-mono">
                  {ROW.slice(ctx.range[0], ctx.range[1] + 1).join(" + ")} = {ctx.answer}
                </td>
                <td className="text-muted py-1 pr-1 text-right text-[12px]">{naiveAdds} πράξ.</td>
              </tr>
              <tr className={cn(def.kind !== "naive" && "bg-accent-soft/70")}>
                <td className="text-text-2 py-1 pl-1">Με τα σύνολα</td>
                <td
                  className="py-1 pr-1 text-right font-mono font-semibold"
                  data-testid="with-totals"
                >
                  {ctx.range[0] === 0
                    ? `${TOTALS[ctx.range[1]]} − 0`
                    : `${TOTALS[ctx.range[1]]} − ${TOTALS[ctx.range[0] - 1]}`}{" "}
                  = {ctx.answer}
                </td>
                <td className="text-muted py-1 pr-1 text-right text-[12px]">1 πράξ.</td>
              </tr>
            </tbody>
          </table>
        )}
        {def.kind === "build" && (
          <div className="flex flex-wrap gap-1.5" data-testid="counters">
            <Chip
              label="Σύνολα"
              value={shown.totals.length ? `[${shown.totals.join(", ")}]` : "—"}
              k="totals"
              hot
            />
            <Chip label="Προσθέσεις" value={counters.adds ?? 0} k="adds" />
          </div>
        )}
        {def.kind === "update" && (
          <div className="flex flex-wrap gap-1.5" data-testid="counters">
            <Chip label="Σύνολα" value={`[${shown.totals.join(", ")}]`} k="totals" hot />
            <Chip label="Διορθώσεις" value={counters.fixes ?? 0} k="fixes" />
          </div>
        )}
        {def.kind === "count" && (
          <div className="flex flex-wrap gap-1.5" data-testid="counters">
            <Chip label="Κομμάτια με άθροισμα k" value={counters.found ?? 0} k="found" hot />
            <Chip label="Αναζητήσεις στον χάρτη" value={counters.lookups ?? 0} k="lookups" />
          </div>
        )}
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
          items={PS_STEPS.map((s) => ({ title: s.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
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
        aria-label={`Μείωση: ${props.label}`}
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
        aria-label={`Αύξηση: ${props.label}`}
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
