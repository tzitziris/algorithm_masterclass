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
  dequeueCost,
  prefixOf,
  QUEUE_ORDER,
  QUEUE_STEPS,
  queueCtx,
  STACK_ORDER,
  type QKind,
} from "@/content/visual/queues";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import type { QItem, QState } from "@/lib/algorithms/queues/queue";
import type { HighlightedSample } from "@/lib/code/types";
import { QueueScene } from "./QueueScene";

const LESSON = "queues";

const LEGEND: { role: CubeRole; text: string; kinds?: QKind[] }[] = [
  { role: "read", text: "περιμένει" },
  { role: "plain", text: "έρχεται / έφυγε" },
  { role: "write", text: "μπήκε", kinds: ["enqueue", "jobs"] },
  { role: "compare", text: "πρώτος", kinds: ["peek", "dequeue", "fifo", "empty", "jobs"] },
  { role: "over", text: "βγήκε", kinds: ["dequeue", "fifo", "empty", "array", "jobs"] },
  { role: "move", text: "μετακινείται", kinds: ["array"] },
];

const COSTS: [string, string][] = [
  ["enqueue / dequeue", "O(1) με front και rear"],
  ["peek / isEmpty", "O(1)"],
  ["dequeue από τη θέση 0 πίνακα", "O(n)"],
  ["Java: ArrayDeque", "η συνηθισμένη επιλογή"],
  ["Java: LinkedList", "δουλεύει, ένας κόμβος ανά στοιχείο"],
  ["Java: ArrayBlockingQueue", "ανάμεσα σε threads, με όριο"],
];

function Row({ name, items, testId }: { name: string; items: QItem[]; testId: string }) {
  return (
    <div className="flex items-center gap-2 text-[12.5px]">
      <span className="text-text-2 w-[4.6rem] shrink-0">{name}</span>
      <span className="flex flex-wrap gap-1 font-mono" data-testid={testId}>
        {items.length === 0 && <span className="text-muted">κανείς</span>}
        {items.map((x) => (
          <b key={x.id} className="border-border bg-surface-2 rounded-md border px-1.5 py-0.5">
            {x.label}
          </b>
        ))}
      </span>
    </div>
  );
}

/** Who is coming, who waits (front first), who left. */
export function QueuePanel({ s }: { s: QState }) {
  const name = (id: string | null) => [...s.items, ...s.output].find((x) => x.id === id)?.label;
  return (
    <div className="grid gap-1.5">
      {s.kind === "linked" && <Row name="έρχονται" items={s.input} testId="panel-in" />}
      <Row name="περιμένουν" items={s.items} testId="panel-queue" />
      <Row name="βγήκαν" items={s.output} testId="panel-out" />
      {s.kind === "linked" && (
        <div className="flex flex-wrap gap-x-4 font-mono text-[12.5px]">
          <span>
            <span className="text-text-2">front = </span>
            <b data-testid="front-value">{name(s.front) ?? "null"}</b>
          </span>
          <span>
            <span className="text-text-2">rear = </span>
            <b data-testid="rear-value">{name(s.rear) ?? "null"}</b>
          </span>
        </div>
      )}
    </div>
  );
}

const box = "border-border rounded-md border border-dashed px-2.5 py-1.5 text-[12.5px]";

/** The same four arrivals, emptied through a queue and through a stack. */
function OrderCompare() {
  return (
    <div className={box} data-testid="order-compare">
      <div>
        <span className="text-text-2">Αν αδειάσουν όλα, ουρά: </span>
        <b className="font-mono">{QUEUE_ORDER.join(", ")}</b>
      </div>
      <div>
        <span className="text-text-2">Οι ίδιες αφίξεις, στοίβα: </span>
        <b className="font-mono">{STACK_ORDER.join(", ")}</b>
      </div>
    </div>
  );
}

const SIZES = [4, 10, 100, 1000].map(dequeueCost);

/** One dequeue, counted on both versions. */
function CostCompare() {
  return (
    <table className="w-full font-mono text-[12.5px]" data-testid="cost-compare">
      <thead>
        <tr className="text-text-2 text-left">
          <th className="font-normal">ένα dequeue, n =</th>
          {SIZES.map((c) => (
            <th key={c.n} className="text-right font-normal">
              {c.n}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        <tr>
          <td className="text-text-2">πίνακας, μετακινήσεις</td>
          {SIZES.map((c) => (
            <td key={c.n} className="text-right font-semibold">
              {c.moves}
            </td>
          ))}
        </tr>
        <tr>
          <td className="text-text-2">κόμβοι, εγγραφές</td>
          {SIZES.map((c) => (
            <td key={c.n} className="text-right font-semibold">
              {c.writes}
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}

export function QueueWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, QUEUE_STEPS.length);
  const def = QUEUE_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => queueCtx(step.index), [step.index]);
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
      label={`Διάγραμμα ουράς: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            {def.kind === "array" ? "Ουρά σε πίνακα" : "Ουρά (FIFO)"}
          </div>
          <div className="text-text text-[13px] font-medium">
            {def.kind === "array"
              ? "ο πρώτος πάντα στη θέση [0]"
              : "μπαίνει πίσω · φεύγει από μπροστά"}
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
      <QueueScene state={s} />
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
        nextTitle={QUEUE_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/queues/theory/" }}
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
        title={def.kind === "recap" ? "Κόστος και επιλογές στη Java" : "Ποιος περιμένει"}
        footer="Από την πραγματική εκτέλεση."
      >
        <div className="grid gap-2 text-[13px]" data-testid="queue-panel">
          {def.kind === "recap" ? (
            <table className="w-full text-[12.5px]" data-testid="cost-table">
              <tbody>
                {COSTS.map(([q, a]) => (
                  <tr key={q}>
                    <td className="text-text-2 py-0.5 pr-2 font-mono">{q}</td>
                    <td className="font-semibold">{a}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <>
              <QueuePanel s={s} />
              {def.kind === "fifo" && <OrderCompare />}
              {def.kind === "array" && <CostCompare />}
            </>
          )}
          <div className="flex flex-wrap gap-x-4">
            {(
              [
                ["ops", "Πράξεις"],
                ["writes", "Εγγραφές δεικτών"],
                ["moves", "Μετακινήσεις στοιχείων"],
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
          items={QUEUE_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
