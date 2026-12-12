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
  COSTS,
  MS_STEPS,
  msCtx,
  prefixOf,
  VALUES,
  VARIANTS,
  type MSKind,
} from "@/content/visual/monotonic-stack";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import type { MSState } from "@/lib/algorithms/monotonic-stack/monotonic";
import type { HighlightedSample } from "@/lib/code/types";
import { cn } from "@/lib/utils";
import { MSScene } from "./MSScene";

const LESSON = "monotonic-stack";

const RUNNING: MSKind[] = ["scan", "wait", "order", "pop", "clear", "left", "days"];
const LEGEND: { role: CubeRole; text: string; kinds?: MSKind[] }[] = [
  { role: "plain", text: "δεν διαβάστηκε", kinds: ["intro", "wait", "order", "pop"] },
  { role: "write", text: "i", kinds: RUNNING },
  { role: "read", text: "περιμένει", kinds: RUNNING.slice(1) },
  { role: "compare", text: "σύγκριση", kinds: RUNNING },
  {
    role: "found",
    text: "απαντήθηκε",
    kinds: ["scan", "pop", "clear", "left", "cost", "days", "recap"],
  },
  { role: "move", text: "κανένας", kinds: ["scan", "left", "cost", "days", "recap"] },
];

/** Input with the reading position, who waits, and the answers so far. */
export function MSPanel({ s, days }: { s: MSState; days?: boolean }) {
  return (
    <div className="grid gap-1.5 text-[12.5px]">
      <div className="flex flex-wrap gap-1 font-mono" data-testid="reading">
        {s.a.map((v, k) => (
          <span
            key={k}
            className={cn(
              "grid min-w-7 place-items-center rounded-md border px-1 py-0.5",
              k === s.i
                ? "border-[var(--accent)] bg-[var(--accent)]/15 font-bold"
                : "border-border",
            )}
          >
            {v}
          </span>
        ))}
      </div>
      {!s.scan && (
        <div>
          <span className="text-text-2">στοίβα, από κάτω: </span>
          <b className="font-mono" data-testid="stack-value">
            {s.stack.map((k) => s.a[k]).join(" ≥ ") || "άδεια"}
          </b>
        </div>
      )}
      <div>
        <span className="text-text-2">απαντήσεις: </span>
        <span className="font-mono" data-testid="answers">
          {s.a
            .map((v, k) => {
              const j = s.ans[k];
              if (j === undefined) return null;
              if (j === null) return `${v} → ${days ? "0" : "κανένας"}`;
              return `${v} → ${days ? j - k : s.a[j]}`;
            })
            .filter(Boolean)
            .join(" · ") || "καμία ακόμη"}
        </span>
      </div>
    </div>
  );
}

/** Comparisons of both ways on a falling sequence, really counted. */
function CostTable() {
  return (
    <table className="w-full font-mono text-[12.5px]" data-testid="cost-compare">
      <thead>
        <tr className="text-text-2 text-left">
          <th className="font-normal">φθίνουσα, n =</th>
          {COSTS.map((c) => (
            <th key={c.n} className="text-right font-normal">
              {c.n}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {(
          [
            ["σάρωση, συγκρίσεις", "scan"],
            ["στοίβα, συγκρίσεις", "stack"],
          ] as const
        ).map(([name, key]) => (
          <tr key={key}>
            <td className="text-text-2">{name}</td>
            {COSTS.map((c) => (
              <td key={c.n} className="text-right font-semibold">
                {c[key].toLocaleString("el-GR")}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Variants() {
  return (
    <table className="w-full text-[12px]" data-testid="cost-table">
      <thead>
        <tr className="text-text-2 text-left">
          <th className="font-normal">τιμές</th>
          {VALUES.map((v, k) => (
            <th key={k} className="px-1 text-center font-mono">
              {v}
            </th>
          ))}
          <th className="pl-2 font-normal">στοίβα</th>
        </tr>
      </thead>
      <tbody>
        {VARIANTS.map((r) => (
          <tr key={r.name}>
            <td className="text-text-2 py-0.5 pr-1">{r.name}</td>
            {r.values.map((v, k) => (
              <td key={k} className="px-1 text-center font-mono font-semibold">
                {v}
              </td>
            ))}
            <td className="pl-2">{r.order}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function MSWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, MS_STEPS.length);
  const def = MS_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => msCtx(step.index), [step.index]);
  const view = def.view(ctx);
  const run = useMicroRun(ctx.micro.length, speed, `${step.index}`, 900);
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const s = micro ? micro.state : ctx.idle;
  const counters = micro?.counters ?? ctx.counters;
  const line = micro?.line ?? ctx.line;
  const prefix = prefixOf(line);
  const message = micro?.message ?? ctx.note;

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
      label={`Διάγραμμα μονότονης στοίβας: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            {ctx.days ? "Θερμοκρασίες" : "Επόμενος μεγαλύτερος"}
          </div>
          <div className="text-text text-[13px] font-medium">
            {def.kind === "scan" ? "απλή σάρωση" : "στοίβα με όσους περιμένουν"}
          </div>
        </div>
      }
      legend={
        <ul
          className="border-border bg-surface/90 text-text-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-2.5 py-1.5 text-[12px] backdrop-blur max-sm:hidden"
          aria-label="Υπόμνημα"
        >
          {LEGEND.filter((l) => !l.kinds || l.kinds.includes(def.kind)).map((l) => {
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
      <MSScene state={s} levels={ctx.run.depth} base={ctx.base} days={ctx.days} />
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
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/monotonic-stack/theory/" }}
      />

      <section
        className="flex h-[250px] min-h-0 shrink-0 flex-col"
        aria-label="Συγχρονισμένος κώδικας"
      >
        <CodeView
          sample={code}
          activeLabel={line}
          focus={{ from: `${prefix}-begin`, to: `${prefix}-end` }}
          fill
          compact
          className="h-full"
        />
      </section>

      <LiveStatePanel
        title={def.kind === "recap" ? "Τέσσερις παραλλαγές" : "Πού βρισκόμαστε"}
        footer="Από την πραγματική εκτέλεση."
      >
        <div className="grid gap-2 text-[13px]" data-testid="ms-panel">
          {def.kind === "recap" ? (
            <Variants />
          ) : (
            <>
              <MSPanel s={s} days={ctx.days} />
              {(def.kind === "scan" || def.kind === "cost") && <CostTable />}
            </>
          )}
          <div className="flex flex-wrap gap-x-4">
            {(
              [
                ["cmp", "Συγκρίσεις"],
                ["push", "push"],
                ["pop", "pop"],
              ] as const
            ).map(
              ([k, label]) =>
                k in counters && (
                  <span key={k} data-counter={k}>
                    <span className="text-text-2">{label}: </span>
                    <b className="font-mono">{counters[k]}</b>
                  </span>
                ),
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
          items={MS_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
