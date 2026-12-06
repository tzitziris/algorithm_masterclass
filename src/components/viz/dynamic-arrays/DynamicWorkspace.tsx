"use client";

import { Minus, Plus, RotateCcw } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { CodeView } from "@/components/lesson/CodeView";
import { ARR_TONES } from "@/components/viz/arrays/ArrayShelf";
import { CubeIcon } from "@/components/viz/iso/CubeIcon";
import { LessonTimeline } from "@/components/workspace/LessonTimeline";
import { LessonWorkspace } from "@/components/workspace/LessonWorkspace";
import { LiveStatePanel } from "@/components/workspace/LiveStatePanel";
import { RunControls } from "@/components/workspace/RunControls";
import { StepExplanationPanel } from "@/components/workspace/StepExplanationPanel";
import { useLessonStep } from "@/components/workspace/useLessonStep";
import { VisualizationStage } from "@/components/workspace/VisualizationStage";
import {
  CAP0,
  DYN_STEPS,
  dynCtx,
  N_DEFAULT,
  N_MAX,
  N_MIN,
  START,
} from "@/content/visual/dynamic-arrays";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  capacityOf,
  costProfile,
  GROWTH_LABEL,
  type Growth,
} from "@/lib/algorithms/dynamic-arrays/dynamic";
import type { HighlightedSample } from "@/lib/code/types";
import { cn } from "@/lib/utils";
import { CostTerrace } from "./CostTerrace";
import { GrowScene } from "./GrowScene";

const LESSON = "dynamic-arrays";
const GROWTHS: Growth[] = ["double", "half", "plus1"];

export function DynamicWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, DYN_STEPS.length);
  const def = DYN_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const amortized = def.kind === "amortized";

  const [n, setNRaw] = useState(N_DEFAULT);
  const [growth, setGrowth] = useState<Growth>("double");
  const setN = useCallback((v: number) => setNRaw(Math.min(N_MAX, Math.max(N_MIN, v))), []);

  const ctx = useMemo(() => dynCtx(step.index, n, growth), [step.index, n, growth]);
  const view = def.view(ctx);
  const runKey = `${step.index}`;
  const run = useMicroRun(ctx.micro.length, speed, runKey, 800);
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const shown = micro ? micro.state : ctx.idle;
  const counters = micro?.counters ?? ctx.counters;
  const activeLabel = micro?.line
    ? `dy-${micro.line}`
    : ctx.micro.length
      ? `dy-${ctx.micro[ctx.micro.length - 1].line}`
      : undefined;
  const message = (micro ?? ctx.micro[ctx.micro.length - 1])?.message;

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
      else if (amortized && (e.key === "+" || e.key === "=")) setN(n * 2);
      else if (amortized && e.key === "-") setN(Math.floor(n / 2));
    },
    [step, ctx.micro.length, run, setN, n, amortized],
  );

  const appendsSoFar = START.length + (counters.appends ?? 0);
  const stage = (
    <VisualizationStage
      label={`Διάγραμμα δυναμικού πίνακα: ${view.title}`}
      toolbar={
        <>
          <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
            <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
              {amortized ? `${n} appends σε άδεια λίστα` : "ArrayList από μέσα"}
            </div>
            <div className="text-text text-[13px] font-medium">
              {amortized ? "ύψος στήλης = κόστος του append" : "ένα μπλοκ σταθερού μεγέθους + size"}
            </div>
          </div>
          {amortized && (
            <>
              <div
                className="border-border bg-surface/90 flex items-center gap-1 rounded-lg border p-1 backdrop-blur"
                role="group"
                aria-label="Πλήθος appends n"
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
              <div
                className="border-border bg-surface/90 flex gap-0.5 rounded-lg border p-1 backdrop-blur"
                role="radiogroup"
                aria-label="Πολιτική αύξησης"
              >
                {GROWTHS.map((g) => (
                  <button
                    key={g}
                    role="radio"
                    aria-checked={growth === g}
                    onClick={() => setGrowth(g)}
                    className={cn(
                      "h-7 rounded-md px-2.5 font-mono text-[13px] font-semibold",
                      growth === g
                        ? "bg-accent text-white dark:text-[#0f1114]"
                        : "text-text-2 hover:bg-surface-2",
                    )}
                    data-testid={`growth-${g}`}
                  >
                    {GROWTH_LABEL[g]}
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      }
      legend={
        <ul
          className="border-border bg-surface/90 text-text-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-2.5 py-1.5 text-[12px] backdrop-blur max-sm:hidden"
          aria-label="Υπόμνημα"
        >
          {amortized ? (
            <>
              <li className="flex items-center gap-1.5">
                <CubeIcon {...pick("write")} /> εγγραφή
              </li>
              <li className="flex items-center gap-1.5">
                <CubeIcon {...pick("move")} /> αντιγραφές του grow
              </li>
              <li className="flex items-center gap-1.5">
                <span
                  className="border-accent inline-block w-4 border-t-2 border-dashed"
                  aria-hidden
                />{" "}
                μέσος όρος
              </li>
            </>
          ) : (
            <>
              <li className="flex items-center gap-1.5">
                <CubeIcon {...pick("plain")} /> στοιχείο
              </li>
              <li className="flex items-center gap-1.5">
                <CubeIcon {...pick("write")} /> νέα τιμή
              </li>
              <li className="flex items-center gap-1.5">
                <CubeIcon {...pick("move")} /> αντιγράφεται
              </li>
              <li className="flex items-center gap-1.5">
                <span
                  className="border-accent inline-block h-3 w-0 border-l-2 border-dashed"
                  aria-hidden
                />{" "}
                size
              </li>
            </>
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
      {amortized ? (
        <CostTerrace
          profile={ctx.profile}
          frame={n}
          scaleMax={Math.max(
            ...GROWTHS.flatMap((g) => costProfile(n, CAP0, g).columns.map((c) => c.cost)),
          )}
        />
      ) : (
        <GrowScene state={shown} />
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
        nextTitle={DYN_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/dynamic-arrays/theory/" }}
      />

      <section
        className="flex h-[250px] min-h-0 shrink-0 flex-col"
        aria-label="Συγχρονισμένος κώδικας"
      >
        <CodeView
          sample={code}
          activeLabel={amortized ? undefined : activeLabel}
          focus={{ from: "dy-begin", to: "dy-end" }}
          fill
          compact
          className="h-full"
        />
      </section>

      <LiveStatePanel
        title={amortized ? "Ο λογαριασμός" : "Size και capacity"}
        footer={
          amortized
            ? "Πραγματικές πράξεις για n appends ξεκινώντας με capacity 3· το «< 3» είναι θεωρητικό όριο για ×2."
            : "Όλα από την ίδια εκτέλεση: [5, 8] σε 3 κελιά, μετά append 13, 21, 34, 55."
        }
      >
        {amortized ? (
          <AmortizedTable n={n} growth={growth} />
        ) : (
          <>
            <dl className="grid gap-1.5 text-[13px]" data-testid="dyn-counters">
              <Meter label="Size / capacity" value={shown.size} max={capacityOf(shown)} />
              <Row label="Appends μέχρι τώρα" value={appendsSoFar} testId="appends" />
              <Row
                label="Στοιχεία που αντιγράφηκαν"
                value={counters.copies ?? 0}
                hot={def.kind === "copy"}
                testId="copies"
              />
              <Row label="Grows" value={counters.grows ?? 0} testId="grows" />
            </dl>
            {message && (
              <p className="text-text-2 mt-2 text-[13px] leading-snug" data-testid="run-message">
                {message.replace(/\*\*|`/g, "")}
              </p>
            )}
          </>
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
          items={DYN_STEPS.map((s) => ({ title: s.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}

function pick(role: keyof typeof ARR_TONES) {
  const t = ARR_TONES[role];
  return { top: t.top, left: t.left, right: t.right };
}

function AmortizedTable({ n, growth }: { n: number; growth: Growth }) {
  const rows = GROWTHS.map((g) => ({ g, p: costProfile(n, CAP0, g) }));
  return (
    <table className="w-full text-[13px]" data-testid="amortized-table">
      <thead>
        <tr className="text-muted text-left text-[11px] tracking-wide uppercase">
          <th className="pb-1 font-semibold">Αύξηση</th>
          <th className="pb-1 text-right font-semibold">Αντιγρ.</th>
          <th className="pb-1 text-right font-semibold">Σύνολο</th>
          <th className="pb-1 text-right font-semibold">Ανά append</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ g, p }) => (
          <tr
            key={g}
            className={cn("border-border border-t", g === growth && "bg-accent-soft/70")}
            data-growth={g}
          >
            <td className="py-1 pl-1 font-mono font-semibold">{GROWTH_LABEL[g]}</td>
            <td className="tabular py-1 text-right font-mono">{p.totalCopies}</td>
            <td className="tabular py-1 text-right font-mono">{p.total}</td>
            <td
              className="tabular py-1 pr-1 text-right font-mono font-semibold"
              data-testid={`avg-${g}`}
            >
              {p.average.toFixed(2)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Row({
  label,
  value,
  hot,
  testId,
}: {
  label: string;
  value: number;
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

function Meter({ label, value, max }: { label: string; value: number; max: number }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-md px-1.5 py-1">
      <dt className="text-text-2">{label}</dt>
      <dd className="flex items-center gap-2">
        <span className="bg-surface-2 relative h-1.5 w-24 overflow-hidden rounded-full" aria-hidden>
          <span
            className={cn(
              "absolute inset-y-0 left-0 rounded-full",
              value === max ? "bg-[var(--viz-swap)]" : "bg-accent",
            )}
            style={{ width: `${(100 * value) / max}%` }}
          />
        </span>
        <span
          className="tabular bg-surface-2 text-text rounded px-1.5 font-mono font-semibold"
          data-testid="size-cap"
        >
          {value} / {max}
        </span>
      </dd>
    </div>
  );
}
