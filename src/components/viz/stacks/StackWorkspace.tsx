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
import { prefixOf, stackCtx, STACK_STEPS, type StackKind } from "@/content/visual/stacks";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import type { StackState } from "@/lib/algorithms/stacks/stack";
import type { HighlightedSample } from "@/lib/code/types";
import { StackScene } from "./StackScene";

const LESSON = "stacks";

const LEGEND: { role: CubeRole; text: string; kinds?: StackKind[] }[] = [
  { role: "read", text: "στη στοίβα" },
  { role: "plain", text: "περιμένει / βγήκε" },
  { role: "write", text: "μόλις μπήκε", kinds: ["push", "grow", "calls"] },
  { role: "compare", text: "peek", kinds: ["peek"] },
  { role: "over", text: "μόλις βγήκε", kinds: ["pop", "empty", "calls"] },
];

/** The array behind the stack, slot by slot, plus what came out. */
export function StackPanel({ s }: { s: StackState }) {
  return (
    <div className="grid gap-2" data-testid="stack-panel-state">
      <div className="flex flex-wrap gap-1 font-mono text-[12px]" data-testid="slots">
        {Array.from({ length: s.cap }, (_, k) => {
          const it = s.items[k];
          return (
            <div
              key={k}
              className={
                "flex min-w-[2.6rem] flex-col items-center rounded-md border px-1.5 py-0.5 " +
                (it
                  ? k === s.items.length - 1
                    ? "border-[var(--accent)] bg-[var(--accent)]/10"
                    : "border-border bg-surface-2"
                  : "border-border border-dashed opacity-60")
              }
              data-slot={k}
            >
              <span className="text-muted text-[10px]">[{k}]</span>
              <b>{it ? it.label : "—"}</b>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-x-4 text-[12.5px]">
        <span>
          <span className="text-text-2">size: </span>
          <b className="font-mono" data-testid="size-value">
            {s.items.length}
          </b>
        </span>
        <span>
          <span className="text-text-2">κορυφή: </span>
          <b className="font-mono" data-testid="top-value">
            {s.items.at(-1)?.label ?? "—"}
          </b>
        </span>
        {s.result !== undefined && (
          <span>
            <span className="text-text-2">επιστρέφει: </span>
            <b className="font-mono" data-testid="result">
              {s.result}
            </b>
          </span>
        )}
      </div>
      <div className="text-[12.5px]">
        <span className="text-text-2">βγήκαν με τη σειρά: </span>
        <b className="font-mono" data-testid="popped">
          {s.output.map((i) => i.label).join(", ") || "τίποτα ακόμη"}
        </b>
      </div>
    </div>
  );
}

const COSTS: [string, string][] = [
  ["push", "O(1) επιμερισμένο"],
  ["pop / peek / isEmpty", "O(1)"],
  ["αναζήτηση στοιχείου", "O(n) (δεν είναι δουλειά της στοίβας)"],
  ["Java: ArrayDeque", "η σωστή επιλογή"],
  ["Java: Stack", "παλιά, synchronized, πρόσβαση στη μέση"],
  ["Java: LinkedList", "δουλεύει, ένας κόμβος ανά στοιχείο"],
];

export function StackWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, STACK_STEPS.length);
  const def = STACK_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => stackCtx(step.index), [step.index]);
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
      label={`Διάγραμμα στοίβας: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            Στοίβα (LIFO)
          </div>
          <div className="text-text text-[13px] font-medium">
            μπαίνει από πάνω · βγαίνει από πάνω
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
      <StackScene state={s} frames={def.kind === "calls"} />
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
        nextTitle={STACK_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/stacks/theory/" }}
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
        title={def.kind === "recap" ? "Κόστος και επιλογές στη Java" : "Ο πίνακας από κάτω"}
        footer="Από την πραγματική εκτέλεση."
      >
        <div className="grid gap-2 text-[13px]" data-testid="stack-panel">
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
            <StackPanel s={s} />
          )}
          <div className="flex flex-wrap gap-x-4">
            {"ops" in counters && (
              <span data-counter="ops">
                <span className="text-text-2">Πράξεις: </span>
                <b className="font-mono">{counters.ops}</b>
              </span>
            )}
            {"copies" in counters && counters.copies > 0 && (
              <span data-counter="copies">
                <span className="text-text-2">Αντιγραφές: </span>
                <b className="font-mono">{counters.copies}</b>
              </span>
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
          items={STACK_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
