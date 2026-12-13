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
import { COSTS, MQ_STEPS, mqCtx, prefixOf, type MQKind } from "@/content/visual/monotonic-queue";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import type { MQState } from "@/lib/algorithms/monotonic-queue/window";
import type { HighlightedSample } from "@/lib/code/types";
import { cn } from "@/lib/utils";
import { MQScene } from "./MQScene";

const LESSON = "monotonic-queue";

const DEQUE: MQKind[] = ["wait", "beat", "slide", "expire", "end", "min"];
const LEGEND: { role: CubeRole; text: string; kinds?: MQKind[] }[] = [
  { role: "plain", text: "τιμή", kinds: ["intro", "scan"] },
  { role: "write", text: "νέο", kinds: DEQUE },
  { role: "write", text: "καλύτερο ως τώρα", kinds: ["scan"] },
  { role: "read", text: "υποψήφιο", kinds: [...DEQUE, "cost", "recap"] },
  { role: "compare", text: "σύγκριση", kinds: ["scan", ...DEQUE] },
  { role: "over", text: "φεύγει", kinds: DEQUE.slice(1) },
  { role: "found", text: "απάντηση", kinds: ["scan", ...DEQUE.slice(1), "cost", "recap"] },
];

/** The window on the input, the candidates with their positions, and the answers. */
export function MQPanel({ s }: { s: MQState }) {
  return (
    <div className="grid gap-1.5 text-[12.5px]">
      <div className="flex flex-wrap gap-1 font-mono" data-testid="reading">
        {s.a.map((v, k) => {
          const inside = s.win && k >= s.win[0] && k <= s.win[1];
          return (
            <span
              key={k}
              className={cn(
                "grid min-w-7 place-items-center rounded-md border px-1 py-0.5",
                inside ? "border-[var(--accent)] bg-[var(--accent)]/15 font-bold" : "border-border",
              )}
            >
              {v}
            </span>
          );
        })}
      </div>
      {!s.scan && (
        <div>
          <span className="text-text-2">deque, από μπροστά: </span>
          <b className="font-mono" data-testid="deque-value">
            {s.d.map((j) => `${s.a[j]} [${j}]`).join(s.goal === "max" ? " > " : " < ") || "άδειο"}
          </b>
        </div>
      )}
      <div>
        <span className="text-text-2">{s.goal === "max" ? "μέγιστα: " : "ελάχιστα: "}</span>
        <b className="font-mono" data-testid="answers">
          {s.out.map((j) => s.a[j]).join(", ") || "κανένα ακόμη"}
        </b>
      </div>
    </div>
  );
}

/** Comparisons of both ways on the same 1,000 values, really counted. */
function CostTable() {
  return (
    <table className="w-full font-mono text-[12.5px]" data-testid="cost-compare">
      <thead>
        <tr className="text-text-2 text-left">
          <th className="font-normal">n = 1.000, k =</th>
          {COSTS.map((c) => (
            <th key={c.k} className="text-right font-normal">
              {c.k}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {(
          [
            ["σάρωση", "scan"],
            ["deque", "deque"],
          ] as const
        ).map(([name, key]) => (
          <tr key={key}>
            <td className="text-text-2">{name}, συγκρίσεις</td>
            {COSTS.map((c) => (
              <td key={c.k} className="text-right font-semibold">
                {c[key].toLocaleString("el-GR")}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const WAYS: [string, string, string, string][] = [
  ["σάρωση", "O(n · k)", "O(1)", "μικρό k"],
  ["heap", "O(n log n)", "O(n)", "όταν θέλεις και τα k μεγαλύτερα"],
  ["μονότονο deque", "O(n)", "O(k)", "μέγιστο ή ελάχιστο"],
];

function Ways() {
  return (
    <table className="w-full text-[12.5px]" data-testid="cost-table">
      <thead>
        <tr className="text-text-2 text-left">
          <th />
          <th className="font-normal">χρόνος</th>
          <th className="font-normal">μνήμη</th>
          <th className="font-normal">πότε</th>
        </tr>
      </thead>
      <tbody>
        {WAYS.map(([name, t, m, when]) => (
          <tr key={name}>
            <td className="py-0.5 pr-2 font-semibold">{name}</td>
            <td className="pr-2 font-mono">{t}</td>
            <td className="pr-2 font-mono">{m}</td>
            <td className="text-text-2">{when}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function MQWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, MQ_STEPS.length);
  const def = MQ_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => mqCtx(step.index), [step.index]);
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
      label={`Διάγραμμα μονότονης ουράς: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            Παράθυρο k = {s.k}
          </div>
          <div className="text-text text-[13px] font-medium">
            {def.kind === "scan"
              ? "απλή σάρωση"
              : s.goal === "max"
                ? "μέγιστο, με deque"
                : "ελάχιστο, με deque"}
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
      <MQScene state={s} />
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
        nextTitle={MQ_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/monotonic-queue/theory/" }}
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
        title={def.kind === "recap" ? "Τρεις τρόποι" : "Πού βρισκόμαστε"}
        footer="Από την πραγματική εκτέλεση."
      >
        <div className="grid gap-2 text-[13px]" data-testid="mq-panel">
          {def.kind === "recap" ? (
            <Ways />
          ) : (
            <>
              <MQPanel s={s} />
              {(def.kind === "scan" || def.kind === "cost") && <CostTable />}
            </>
          )}
          <div className="flex flex-wrap gap-x-4">
            {(
              [
                ["cmp", "Συγκρίσεις"],
                ["push", "Εισαγωγές"],
                ["pop", "Εξαγωγές"],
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
          items={MQ_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
