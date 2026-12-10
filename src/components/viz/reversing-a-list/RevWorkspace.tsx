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
import { CODE_PREFIX, revCtx, REV_STEPS, type RevKind } from "@/content/visual/reversing-a-list";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { valuesFrom, type RevState } from "@/lib/algorithms/reversing-a-list/reverse";
import type { HighlightedSample } from "@/lib/code/types";
import { RevScene } from "./RevScene";

const LESSON = "reversing-a-list";

const LEGEND: { role: CubeRole; text: string; kinds?: RevKind[] }[] = [
  { role: "read", text: "δεν έχει αγγιχτεί" },
  { role: "compare", text: "cur", kinds: ["reverse", "broken"] },
  { role: "found", text: "δείκτης γυρισμένος", kinds: ["reverse", "broken", "recap"] },
  { role: "write", text: "δείκτης που γράφτηκε", kinds: ["reverse", "broken"] },
  { role: "over", text: "χάθηκε", kinds: ["broken"] },
];

/** The two pieces during the reversal: what prev holds and what cur holds. */
export function Halves({ s }: { s: RevState }) {
  const busy = s.cur !== undefined;
  const row = (label: string, text: string, testId: string, cls = "") => (
    <div className="flex items-baseline gap-2">
      <span className="text-text-2 w-[8.5rem] shrink-0 text-[12.5px]">{label}</span>
      <b className={`font-mono text-[12.5px] ${cls}`} data-testid={testId}>
        {text}
      </b>
    </div>
  );
  return (
    <div className="grid gap-1" data-testid="halves">
      {busy &&
        row(
          "γυρισμένα (από prev)",
          valuesFrom(s, s.prev).join(" → ") || "τίποτα ακόμη",
          "turned",
          "text-[var(--viz-done)]",
        )}
      {busy && row("απομένουν (από cur)", valuesFrom(s, s.cur).join(" → ") || "τίποτα", "todo")}
      {row("από το head", valuesFrom(s, s.head).join(" → ") || "κενή", "from-head")}
      {s.lost &&
        s.lost.length > 0 &&
        row(
          "χαμένοι κόμβοι",
          s.nodes
            .filter((n) => s.lost!.includes(n.id))
            .map((n) => n.v)
            .join(", "),
          "lost",
          "text-[var(--viz-swap)]",
        )}
    </div>
  );
}

const COSTS: [string, string, string][] = [
  ["τρεις δείκτες (επί τόπου)", "O(n)", "O(1)"],
  ["αναδρομή", "O(n)", "O(n) στοίβα"],
  ["αντιγραφή σε πίνακα ή στοίβα", "O(n)", "O(n)"],
];

export function RevWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, REV_STEPS.length);
  const def = REV_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => revCtx(step.index), [step.index]);
  const view = def.view(ctx);
  const run = useMicroRun(ctx.micro.length, speed, `${step.index}`, 900);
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

  const stage = (
    <VisualizationStage
      label={`Διάγραμμα αντιστροφής λίστας: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            Αντιστροφή επί τόπου
          </div>
          <div className="text-text text-[13px] font-medium">
            <span className="text-text-2">μπροστά →</span> ψηλά ·{" "}
            <span className="text-[var(--viz-pointer)]">← γυρισμένοι</span> από πάνω-πίσω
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
      <RevScene state={s} />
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
        nextTitle={REV_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/reversing-a-list/theory/" }}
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
        title={def.kind === "recap" ? "Τρεις τρόποι αντιστροφής" : "Δύο κομμάτια"}
        footer="Από την πραγματική εκτέλεση."
      >
        <div className="grid gap-2 text-[13px]" data-testid="rev-panel">
          {def.kind === "recap" && (
            <table className="w-full text-[12.5px]" data-testid="cost-table">
              <thead>
                <tr className="text-muted text-left text-[10.5px] tracking-[0.06em] uppercase">
                  <th className="font-semibold">τρόπος</th>
                  <th className="font-semibold">χρόνος</th>
                  <th className="font-semibold">μνήμη</th>
                </tr>
              </thead>
              <tbody>
                {COSTS.map(([w, t, m]) => (
                  <tr key={w}>
                    <td className="text-text-2 py-0.5 pr-2">{w}</td>
                    <td className="font-mono">{t}</td>
                    <td className="font-mono font-semibold">{m}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <Halves s={s} />
          {"writes" in counters && (
            <span data-counter="writes">
              <span className="text-text-2">Εγγραφές δεικτών: </span>
              <b className="font-mono">{counters.writes}</b>
            </span>
          )}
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
          items={REV_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
