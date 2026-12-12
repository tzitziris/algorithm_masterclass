"use client";

import { useCallback, useMemo } from "react";
import { CodeView } from "@/components/lesson/CodeView";
import { ARR_TONES, type CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { RingScene } from "@/components/viz/circular-buffer/RingScene";
import { RingPanel } from "@/components/viz/circular-buffer/RingWorkspace";
import { CubeIcon } from "@/components/viz/iso/CubeIcon";
import { LessonTimeline } from "@/components/workspace/LessonTimeline";
import { LessonWorkspace } from "@/components/workspace/LessonWorkspace";
import { LiveStatePanel } from "@/components/workspace/LiveStatePanel";
import { RunControls } from "@/components/workspace/RunControls";
import { StepExplanationPanel } from "@/components/workspace/StepExplanationPanel";
import { useLessonStep } from "@/components/workspace/useLessonStep";
import { VisualizationStage } from "@/components/workspace/VisualizationStage";
import { DEQUE_STEPS, dequeCtx, prefixOf, type DKind } from "@/content/visual/deques";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import type { DequeState, DItem } from "@/lib/algorithms/deques/deque";
import type { HighlightedSample } from "@/lib/code/types";
import { DequeScene } from "./DequeScene";

const LESSON = "deques";

const LEGEND: { role: CubeRole; text: string; kinds?: DKind[] }[] = [
  { role: "read", text: "στο deque" },
  { role: "write", text: "μπαίνει", kinds: ["addLast", "addFirst", "both", "ring"] },
  { role: "compare", text: "διαβάζεται", kinds: ["removeFirst", "removeLast", "both"] },
  { role: "over", text: "βγήκε", kinds: ["removeFirst", "removeLast", "both", "yes"] },
  { role: "compare", text: "ίδια", kinds: ["yes", "no"] },
  { role: "found", text: "ταίριαξαν", kinds: ["yes", "no"] },
  { role: "over", text: "διαφέρουν", kinds: ["no"] },
];

function Row({ name, items, testId }: { name: string; items: DItem[]; testId: string }) {
  return (
    <div className="flex items-center gap-2 text-[12.5px]">
      <span className="text-text-2 w-[7.2rem] shrink-0">{name}</span>
      <span className="flex flex-wrap gap-1 font-mono" data-testid={testId}>
        {items.length === 0 && <span className="text-muted">κανένα</span>}
        {items.map((x) => (
          <b key={x.id} className="border-border bg-surface-2 rounded-md border px-1.5 py-0.5">
            {x.label}
          </b>
        ))}
      </span>
    </div>
  );
}

/** What is inside, first to last, and what left from each end. */
export function DequePanel({ s }: { s: DequeState }) {
  return (
    <div className="grid gap-1.5">
      <Row name="first → last" items={s.items} testId="panel-items" />
      <Row name="από μπροστά" items={s.outFirst} testId="panel-first" />
      <Row name="από πίσω" items={s.outLast} testId="panel-last" />
      {s.verdict !== undefined && (
        <div className="text-[12.5px]">
          <span className="text-text-2">αποτέλεσμα: </span>
          <b className="font-mono" data-testid="verdict">
            {String(s.verdict)}
          </b>
        </div>
      )}
    </div>
  );
}

const COMBOS: [string, string, string][] = [
  ["addLast", "removeLast", "στοίβα"],
  ["addFirst", "removeFirst", "στοίβα"],
  ["addLast", "removeFirst", "ουρά"],
  ["addFirst", "removeLast", "ουρά"],
];

/** Which pair of operations gives which structure. */
function Combos() {
  return (
    <table
      className="border-border w-full rounded-md border border-dashed font-mono text-[12px]"
      data-testid="combos"
    >
      <tbody>
        {COMBOS.map(([a, b, c]) => (
          <tr key={a + b}>
            <td className="px-2 py-0.5">{a}</td>
            <td>{b}</td>
            <td className="font-sans font-semibold">{c}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const JAVA: [string, string, string][] = [
  ["πρόσθεση μπροστά", "addFirst, push", "offerFirst"],
  ["πρόσθεση πίσω", "addLast, add", "offerLast, offer"],
  ["αφαίρεση μπροστά", "removeFirst, pop, remove", "pollFirst, poll"],
  ["αφαίρεση πίσω", "removeLast", "pollLast"],
  ["πρώτο", "getFirst, element", "peekFirst, peek"],
  ["τελευταίο", "getLast", "peekLast"],
];

function JavaOps() {
  return (
    <table className="w-full text-[12px]" data-testid="cost-table">
      <thead>
        <tr className="text-text-2 text-left">
          <th />
          <th className="font-normal">εξαίρεση</th>
          <th className="font-normal">null / false</th>
        </tr>
      </thead>
      <tbody>
        {JAVA.map(([q, a, b]) => (
          <tr key={q}>
            <td className="text-text-2 py-0.5 pr-2">{q}</td>
            <td className="pr-2 font-mono">{a}</td>
            <td className="font-mono">{b}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function DequeWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, DEQUE_STEPS.length);
  const def = DEQUE_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => dequeCtx(step.index), [step.index]);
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
      label={`Διάγραμμα deque: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            {def.kind === "ring" ? "Κυκλικός πίνακας" : "Deque"}
          </div>
          <div className="text-text text-[13px] font-medium">
            {def.kind === "ring" ? "κύκλος και μνήμη" : "ανοιχτό και από τις δύο άκρες"}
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
      {def.kind === "ring" ? <RingScene state={s.ring} /> : <DequeScene state={s} />}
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
        nextTitle={DEQUE_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/deques/theory/" }}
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
        title={def.kind === "recap" ? "Πράξεις στη Java" : "Από μπροστά προς τα πίσω"}
        footer="Από την πραγματική εκτέλεση."
      >
        <div className="grid gap-2 text-[13px]" data-testid="deque-panel">
          {def.kind === "recap" ? (
            <JavaOps />
          ) : (
            <>
              {def.kind === "ring" ? <RingPanel s={s.ring} /> : <DequePanel s={s} />}
              {def.kind === "both" && <Combos />}
            </>
          )}
          <div className="flex flex-wrap gap-x-4">
            {(
              [
                ["ops", "Πράξεις"],
                ["pairs", "Συγκρίσεις"],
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
          items={DEQUE_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
