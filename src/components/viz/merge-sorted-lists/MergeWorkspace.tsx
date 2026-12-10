"use client";

import { useCallback, useMemo } from "react";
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
import { CODE_PREFIX, mergeCtx, MERGE_STEPS } from "@/content/visual/merge-sorted-lists";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { DUMMY, hex, valuesFrom, type MergeState } from "@/lib/algorithms/merge-sorted-lists/merge";
import type { HighlightedSample } from "@/lib/code/types";
import { cn } from "@/lib/utils";
import { MergeScene, ROLE_A, ROLE_B } from "./MergeScene";

const LESSON = "merge-sorted-lists";

/** Where every node lives and what its pointer holds: addresses never change. */
export function MergeMemory({ s }: { s: MergeState }) {
  const byId = new Map(s.nodes.map((n) => [n.id, n]));
  const rows = [...s.nodes].sort((x, y) => x.addr - y.addr);
  return (
    <table className="w-full font-mono text-[12px]" data-testid="memory-table">
      <thead>
        <tr className="text-muted text-left text-[10.5px] tracking-[0.06em] uppercase">
          <th className="font-semibold">διεύθ.</th>
          <th className="font-semibold">τιμή</th>
          <th className="font-semibold">λίστα</th>
          <th className="font-semibold">next</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((n) => (
          <tr key={n.id} data-row={`${n.v}-${n.from}`}>
            <td>{hex(n.addr)}</td>
            <td className="font-semibold">{n.v}</td>
            <td
              className={n.from === "a" ? "text-[var(--viz-active)]" : "text-[var(--viz-visited)]"}
            >
              {n.from.toUpperCase()}
            </td>
            <td>
              <span
                className={cn(
                  "rounded px-1",
                  s.wrote?.from === n.id &&
                    (s.wrote.same
                      ? "bg-[var(--viz-done)] text-white"
                      : "bg-[var(--iso-hot-top)] text-[#3a2a00]"),
                )}
              >
                {n.next ? hex(byId.get(n.next)!.addr) : "null"}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Merged so far and the two fronts. */
export function MergeStatus({ s }: { s: MergeState }) {
  const v = (id: string | null) => (id ? String(s.nodes.find((n) => n.id === id)!.v) : "null");
  return (
    <div className="grid gap-0.5 text-[12.5px]" data-testid="merge-status">
      <div>
        <span className="text-text-2">αποτέλεσμα: </span>
        <b className="font-mono" data-testid="merged-so-far">
          {valuesFrom(s, s.dummy ? DUMMY : s.head).join(" → ") || "τίποτα ακόμη"}
        </b>
      </div>
      <div className="flex gap-4">
        <span>
          <span className="text-text-2">a: </span>
          <b className="font-mono" data-testid="a-value">
            {v(s.a)}
          </b>
        </span>
        <span>
          <span className="text-text-2">b: </span>
          <b className="font-mono" data-testid="b-value">
            {v(s.b)}
          </b>
        </span>
      </div>
    </div>
  );
}

const COSTS: [string, string, string][] = [
  ["χρόνος", "O(n + m)", "O(n + m)"],
  ["επιπλέον μνήμη", "O(n + m) νέος πίνακας", "O(1) (dummy + tail)"],
  ["αντιγραφές στοιχείων", "n + m", "καμία"],
  ["merge sort", "O(n) βοηθητικός πίνακας", "O(log n) στοίβα ή O(1) bottom-up"],
];

export function MergeWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, MERGE_STEPS.length);
  const def = MERGE_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => mergeCtx(step.index), [step.index]);
  const view = def.view(ctx);
  const run = useMicroRun(ctx.micro.length, speed, `${step.index}`, 850);
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const s = micro ? micro.state : ctx.idle;
  const counters = micro?.counters ?? ctx.counters;
  const prefix = CODE_PREFIX[def.kind];
  const line = micro?.line ?? ctx.line;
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

  const legend: {
    tone?: (typeof ARR_TONES)[keyof typeof ARR_TONES];
    line?: string;
    text: string;
  }[] = [
    { tone: ARR_TONES[ROLE_A], text: "λίστα A" },
    { tone: ARR_TONES[ROLE_B], text: "λίστα B" },
    ...(def.kind === "merge"
      ? [
          { tone: ARR_TONES.compare, text: "συγκρίνονται" },
          { line: "var(--accent)", text: "δείκτης άλλαξε" },
          { line: "var(--viz-done)", text: "ίδιος δείκτης" },
        ]
      : []),
  ];

  const stage = (
    <VisualizationStage
      label={`Διάγραμμα συγχώνευσης ταξινομημένων λιστών: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            Συγχώνευση με dummy
          </div>
          <div className="text-text text-[13px] font-medium">
            A πίσω · <span className="text-[var(--viz-done)]">αποτέλεσμα στη μέση</span> · B μπροστά
          </div>
        </div>
      }
      legend={
        <ul
          className="border-border bg-surface/90 text-text-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-2.5 py-1.5 text-[12px] backdrop-blur max-sm:hidden"
          aria-label="Υπόμνημα"
        >
          {legend.map((l) => (
            <li key={l.text} className="flex items-center gap-1.5">
              {l.tone ? (
                <CubeIcon top={l.tone.top} left={l.tone.left} right={l.tone.right} />
              ) : (
                <span className="inline-block h-[3px] w-4 rounded" style={{ background: l.line }} />
              )}{" "}
              {l.text}
            </li>
          ))}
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
      <MergeScene state={s} />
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
        nextTitle={MERGE_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/merge-sorted-lists/theory/" }}
      />

      <section
        className="flex h-[250px] min-h-0 shrink-0 flex-col"
        aria-label="Συγχρονισμένος κώδικας"
      >
        <CodeView
          sample={code}
          activeLabel={`${prefix}-${line}`}
          focus={{ from: `${prefix}-begin`, to: `${prefix}-end` }}
          fill
          compact
          className="h-full"
        />
      </section>

      <LiveStatePanel
        title={def.kind === "recap" ? "Πίνακες ή λίστες;" : "Στη μνήμη"}
        footer="Από την πραγματική εκτέλεση."
      >
        <div className="grid gap-2 text-[13px]" data-testid="merge-panel">
          {def.kind === "recap" ? (
            <table className="w-full text-[12.5px]" data-testid="cost-table">
              <thead>
                <tr className="text-muted text-left text-[10.5px] tracking-[0.06em] uppercase">
                  <th className="font-semibold"></th>
                  <th className="font-semibold">πίνακες</th>
                  <th className="font-semibold">λίστες</th>
                </tr>
              </thead>
              <tbody>
                {COSTS.map(([q, a, b]) => (
                  <tr key={q}>
                    <td className="text-text-2 py-0.5 pr-2">{q}</td>
                    <td className="pr-2 font-mono text-[12px]">{a}</td>
                    <td className="font-mono text-[12px] font-semibold">{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <MergeMemory s={s} />
          )}
          <MergeStatus s={s} />
          <div className="flex flex-wrap gap-x-4">
            {(
              [
                ["comparisons", "Συγκρίσεις"],
                ["writes", "Δείκτες που άλλαξαν"],
                ["kept", "Ίδιοι"],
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
          items={MERGE_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
