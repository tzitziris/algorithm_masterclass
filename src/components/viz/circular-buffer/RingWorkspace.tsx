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
import { prefixOf, RB_STEPS, rbCtx, RUNS, type RBKind } from "@/content/visual/circular-buffer";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { liveCells, type RingState } from "@/lib/algorithms/circular-buffer/ring";
import type { HighlightedSample } from "@/lib/code/types";
import { RingScene } from "./RingScene";

const LESSON = "circular-buffer";

const LEGEND: { role: CubeRole; text: string; kinds?: RBKind[] }[] = [
  { role: "read", text: "στην ουρά" },
  { role: "write", text: "γράφεται", kinds: ["enqueue", "wrap", "reuse", "full", "put"] },
  { role: "over", text: "διαβάζεται", kinds: ["dequeue", "drain"] },
];

/** The queue as the formula sees it: the i-th item is in cell (head + i) mod cap. */
export function RingPanel({ s }: { s: RingState }) {
  const cells = liveCells(s);
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-x-4 font-mono text-[12.5px]">
        {(["head", "tail", "size"] as const).map((k) => (
          <span key={k}>
            <span className="text-text-2">{k} = </span>
            <b data-testid={`${k}-value`}>{s[k]}</b>
          </span>
        ))}
        <span>
          <span className="text-text-2">cap = </span>
          <b>{s.cap}</b>
        </span>
      </div>
      {cells.length === 0 ? (
        <p className="text-text-2 text-[12.5px]">Η ουρά είναι άδεια.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="font-mono text-[12px]" data-testid="formula-table">
            <tbody>
              <tr>
                <td className="text-text-2 pr-2">i</td>
                {cells.map((c, i) => (
                  <td key={c} className="px-1.5 text-center">
                    {i}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="text-text-2 pr-2">
                  ({s.head} + i) mod {s.cap}
                </td>
                {cells.map((c) => (
                  <td key={c} className="px-1.5 text-center">
                    {c}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="text-text-2 pr-2">τιμή</td>
                {cells.map((c) => (
                  <td key={c} className="px-1.5 text-center font-bold">
                    {s.data[c]}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const FULL_STATE = RUNS.full.after;
const EMPTY_STATE = RUNS.drain.after;

/** Same pointers, different size. */
function FullVsEmpty() {
  return (
    <table
      className="border-border w-full rounded-md border border-dashed font-mono text-[12.5px]"
      data-testid="full-vs-empty"
    >
      <thead>
        <tr className="text-text-2">
          <th />
          <th className="font-normal">head</th>
          <th className="font-normal">tail</th>
          <th className="font-normal">size</th>
        </tr>
      </thead>
      <tbody>
        {(
          [
            ["γεμάτος", FULL_STATE],
            ["άδειος", EMPTY_STATE],
          ] as const
        ).map(([name, x]) => (
          <tr key={name} className="text-center">
            <td className="text-text-2 px-2 text-left">{name}</td>
            <td>{x.head}</td>
            <td>{x.tail}</td>
            <td className="font-bold">{x.size}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const COMPARE: [string, string, string, string][] = [
  ["enqueue", "O(1)", "O(1)", "O(1)"],
  ["dequeue", "O(1)", "O(1)", "O(n)"],
  ["μνήμη", "σταθερή", "1 κόμβος/στοιχείο", "μεγαλώνει"],
  ["όριο", "ναι, cap", "όχι", "όχι"],
  ["cache", "καλή", "κακή", "καλή"],
];

function Compare() {
  return (
    <table className="w-full text-[12.5px]" data-testid="cost-table">
      <thead>
        <tr className="text-text-2 text-left">
          <th />
          <th className="font-semibold">κυκλικός</th>
          <th className="font-normal">λίστα</th>
          <th className="font-normal">απλός πίνακας</th>
        </tr>
      </thead>
      <tbody>
        {COMPARE.map(([q, a, b, c]) => (
          <tr key={q}>
            <td className="text-text-2 py-0.5 pr-2">{q}</td>
            <td className="font-semibold">{a}</td>
            <td>{b}</td>
            <td>{c}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function RingWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, RB_STEPS.length);
  const def = RB_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => rbCtx(step.index), [step.index]);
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
      label={`Διάγραμμα κυκλικού buffer: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            Κυκλικός buffer
          </div>
          <div className="text-text text-[13px] font-medium">κύκλος και μνήμη</div>
        </div>
      }
      legend={
        <ul
          className="border-border bg-surface/90 text-text-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-2.5 py-1.5 text-[12px] backdrop-blur max-sm:hidden"
          aria-label="Υπόμνημα"
        >
          <li className="flex items-center gap-1.5">
            <span className="h-1 w-4 rounded-full bg-[var(--viz-pointer)]" /> head
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-1 w-4 rounded-full bg-[var(--viz-compare)]" /> tail
          </li>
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
      <RingScene state={s} />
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
        nextTitle={RB_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/circular-buffer/theory/" }}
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
        title={def.kind === "recap" ? "Σύγκριση υλοποιήσεων" : "Από τον head στον tail"}
        footer="Από την πραγματική εκτέλεση."
      >
        <div className="grid gap-2 text-[13px]" data-testid="ring-panel">
          {def.kind === "recap" ? (
            <Compare />
          ) : (
            <>
              <RingPanel s={s} />
              {(def.kind === "full" || def.kind === "drain") && <FullVsEmpty />}
            </>
          )}
          <div className="flex flex-wrap gap-x-4">
            {(
              [
                ["ops", "Πράξεις"],
                ["writes", "Εγγραφές σε κελί"],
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
          items={RB_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
