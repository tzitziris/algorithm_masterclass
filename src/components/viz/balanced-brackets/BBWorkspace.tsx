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
import { BB_STEPS, bbCtx, countsOf, type BBKind } from "@/content/visual/balanced-brackets";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { CLOSER, type BBState, type Verdict } from "@/lib/algorithms/balanced-brackets/brackets";
import type { HighlightedSample } from "@/lib/code/types";
import { cn } from "@/lib/utils";
import { BBScene } from "./BBScene";

const LESSON = "balanced-brackets";

const LEGEND: { role: CubeRole; text: string; kinds?: BBKind[] }[] = [
  {
    role: "plain",
    text: "αδιάβαστη",
    kinds: ["intro", "push", "match", "wrong", "none", "left", "real", "recap"],
  },
  {
    role: "write",
    text: "ανοίγει",
    kinds: ["push", "match", "wrong", "none", "left", "real"],
  },
  {
    role: "read",
    text: "ανοιχτή",
    kinds: ["push", "match", "ok", "wrong", "none", "left", "real", "recap"],
  },
  { role: "compare", text: "σύγκριση", kinds: ["match", "ok", "none", "left", "real"] },
  { role: "found", text: "ζευγάρι", kinds: ["match", "ok", "none", "left", "real"] },
  { role: "over", text: "λάθος", kinds: ["wrong", "none", "left"] },
];

const VERDICT: Record<Verdict, string> = {
  ok: "true: ισορροπημένο",
  wrong: "false: άλλο είδος στην κορυφή",
  none: "false: κλειστή με άδεια στοίβα",
  left: "false: έμεινε ανοιχτή στο τέλος",
};

/** The text as it is read, and what is still owed, newest first. */
export function BBPanel({ s }: { s: BBState }) {
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-1 font-mono text-[13px]" data-testid="reading">
        {[...s.text].map((c, i) => (
          <span
            key={i}
            className={cn(
              "grid h-7 min-w-7 place-items-center rounded-md border px-1",
              i === s.i
                ? "border-[var(--accent)] bg-[var(--accent)]/15 font-bold"
                : i < s.read
                  ? "border-border bg-surface-2 text-text-2"
                  : "border-border border-dashed",
            )}
            data-state={i === s.i ? "now" : i < s.read ? "read" : "next"}
          >
            {c}
          </span>
        ))}
      </div>
      <div className="flex flex-wrap gap-x-4 text-[12.5px]">
        <span>
          <span className="text-text-2">στοίβα: </span>
          <b className="font-mono" data-testid="stack-value">
            {s.stack.map((i) => s.text[i]).join(" ") || "άδεια"}
          </b>
        </span>
        <span>
          <span className="text-text-2">πρέπει να κλείσουν: </span>
          <b className="font-mono" data-testid="owed">
            {[...s.stack]
              .reverse()
              .map((i) => CLOSER[s.text[i]])
              .join(" ") || "—"}
          </b>
        </span>
      </div>
      {s.verdict && (
        <div className="text-[12.5px]">
          <span className="text-text-2">αποτέλεσμα: </span>
          <b data-testid="verdict">{VERDICT[s.verdict]}</b>
        </div>
      )}
    </div>
  );
}

/** What a plain counter would conclude about the same text. */
function CountsTable({ text }: { text: string }) {
  const rows = countsOf(text);
  return (
    <div
      className="border-border rounded-md border border-dashed px-2.5 py-1.5 text-[12.5px]"
      data-testid="counts"
    >
      <span className="text-text-2">Αν απλώς μετρούσες: </span>
      {rows.map((r) => (
        <span key={r.open} className="mr-3 font-mono">
          «{r.open}» ×{r.opens}, «{CLOSER[r.open]}» ×{r.closes}
        </span>
      ))}
      <span>
        {rows.every((r) => r.opens === r.closes)
          ? "→ ίσα, άρα «σωστό». Λάθος συμπέρασμα."
          : "→ άνισα, άρα λάθος."}
      </span>
    </div>
  );
}

const COSTS: [string, string][] = [
  ["χρόνος", "O(n): ένα πέρασμα"],
  ["μνήμη", "O(βάθος), το πολύ O(n)"],
  ["κλειστή, άδεια στοίβα", "false"],
  ["κλειστή, άλλο είδος στην κορυφή", "false"],
  ["τέλος, μη άδεια στοίβα", "false"],
  ["τέλος, άδεια στοίβα", "true"],
];

export function BBWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, BB_STEPS.length);
  const def = BB_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => bbCtx(step.index), [step.index]);
  const view = def.view(ctx);
  const run = useMicroRun(ctx.micro.length, speed, `${step.index}`, 900);
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const s = micro ? micro.state : ctx.idle;
  const counters = micro?.counters ?? ctx.counters;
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
      label={`Διάγραμμα παρενθέσεων: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            Κείμενο
          </div>
          <div className="text-text font-mono text-[15px] font-semibold tracking-[0.12em]">
            {s.text}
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
      <BBScene state={s} levels={ctx.run.depth} />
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
        nextTitle={BB_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/balanced-brackets/theory/" }}
      />

      <section
        className="flex h-[250px] min-h-0 shrink-0 flex-col"
        aria-label="Συγχρονισμένος κώδικας"
      >
        <CodeView
          sample={code}
          activeLabel={line}
          focus={{ from: "bb-begin", to: "bb-end" }}
          fill
          compact
          className="h-full"
        />
      </section>

      <LiveStatePanel
        title={def.kind === "recap" ? "Κόστος και έλεγχοι" : "Διαβάζοντας"}
        footer="Από την πραγματική εκτέλεση."
      >
        <div className="grid gap-2 text-[13px]" data-testid="bb-panel">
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
              <BBPanel s={s} />
              {def.kind === "wrong" && <CountsTable text={s.text} />}
            </>
          )}
          <div className="flex flex-wrap gap-x-4">
            {(
              [
                ["read", "Διαβάστηκαν"],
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
          items={BB_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
