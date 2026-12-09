"use client";

import { useCallback, useMemo } from "react";
import { CodeView } from "@/components/lesson/CodeView";
import type { IsoTone } from "@/components/viz/iso/IsoBlock";
import { CubeIcon } from "@/components/viz/iso/CubeIcon";
import { LessonTimeline } from "@/components/workspace/LessonTimeline";
import { LessonWorkspace } from "@/components/workspace/LessonWorkspace";
import { LiveStatePanel } from "@/components/workspace/LiveStatePanel";
import { RunControls } from "@/components/workspace/RunControls";
import { StepExplanationPanel } from "@/components/workspace/StepExplanationPanel";
import { useLessonStep } from "@/components/workspace/useLessonStep";
import { VisualizationStage } from "@/components/workspace/VisualizationStage";
import { CODE_PREFIX, fsCtx, FS_STEPS, type FSKind } from "@/content/visual/fast-slow";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { shape, valueOf, type FSState } from "@/lib/algorithms/fast-slow/floyd";
import type { HighlightedSample } from "@/lib/code/types";
import { cn } from "@/lib/utils";
import { FSScene, T_FAST, T_HIT, T_NODE, T_SLOW } from "./FSScene";

const LESSON = "fast-slow";

const LEGEND: { tone: IsoTone; text: string; kinds?: FSKind[] }[] = [
  { tone: T_NODE, text: "κόμβος" },
  { tone: T_SLOW, text: "slow · 1 άλμα" },
  { tone: T_FAST, text: "fast · 2 άλματα", kinds: ["intro", "middle", "even", "loop", "cycle"] },
  { tone: T_FAST, text: "fast · 1 άλμα", kinds: ["entry", "recap"] },
  { tone: T_HIT, text: "συνάντηση / αρχή κύκλου", kinds: ["cycle", "entry", "recap"] },
];

/** Where the two cursors stand, and how many hops each has taken. */
export function Cursors({ s }: { s: FSState }) {
  const row = (name: "slow" | "fast", id: string | null, hops: number) => (
    <div
      className={cn(
        "flex items-center gap-2 rounded-md px-2 py-1",
        name === "slow" ? "bg-[var(--viz-pointer)]/12" : "bg-[var(--viz-compare)]/15",
      )}
      data-testid={`${name}-row`}
    >
      <span
        className={cn(
          "font-mono text-[12.5px] font-semibold",
          name === "slow"
            ? "text-[var(--viz-pointer)]"
            : "text-[#9c6305] dark:text-[var(--viz-compare)]",
        )}
      >
        {name}
      </span>
      <span className="text-muted text-[12px]">
        {hops} {hops === 1 ? "άλμα" : "άλματα"}
      </span>
      <b className="ml-auto font-mono text-[13px]" data-testid={`${name}-value`}>
        {valueOf(s, id) ?? "null"}
      </b>
    </div>
  );
  return (
    <div className="grid gap-1">
      {row("slow", s.slow, s.slowHops)}
      {row("fast", s.fast, s.fastHops)}
    </div>
  );
}

/** One row per round: where each cursor landed (and, in the loop, the gap). */
export function RoundsTable({ s }: { s: FSState }) {
  const withGap = s.phase === "cycle";
  return (
    <table className="w-full font-mono text-[12px]" data-testid="rounds-table">
      <thead>
        <tr className="text-muted text-left text-[10.5px] tracking-[0.06em] uppercase">
          <th className="font-semibold">{s.phase === "entry" ? "άλμα" : "γύρος"}</th>
          <th className="font-semibold text-[var(--viz-pointer)]">slow</th>
          <th className="font-semibold">fast</th>
          {withGap && <th className="text-right font-semibold">fast → slow</th>}
        </tr>
      </thead>
      <tbody>
        <tr className="text-muted">
          <td>0</td>
          <td>{valueOf(s, s.head)}</td>
          <td>{s.phase === "entry" ? valueOf(s, s.met ?? null) : valueOf(s, s.head)}</td>
          {withGap && <td className="text-right">—</td>}
        </tr>
        {s.rounds.map((r, i) => {
          const same = r.fast === r.slow;
          return (
            <tr
              key={r.k}
              className={cn(
                i === s.rounds.length - 1 && "font-bold",
                same && "text-[var(--viz-done)]",
              )}
              data-round={r.k}
            >
              <td>{r.k}</td>
              <td>{r.slow}</td>
              <td>{r.fast ?? "null"}</td>
              {withGap && <td className="text-right">{r.gap ?? "—"}</td>}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

const COSTS: [string, string, string][] = [
  ["μέσο της λίστας", "μέτρημα + δεύτερο πέρασμα", "ένα πέρασμα"],
  ["έχει κύκλο;", "HashSet · O(n) μνήμη", "O(1) μνήμη"],
  ["πού αρχίζει ο κύκλος", "HashSet · O(n) μνήμη", "O(1) μνήμη"],
  ["χρόνος", "O(n)", "O(n)"],
];

export function FSWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, FS_STEPS.length);
  const def = FS_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => fsCtx(step.index), [step.index]);
  const view = def.view(ctx);
  const run = useMicroRun(ctx.micro.length, speed, `${step.index}`, 950);
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const s = micro ? micro.state : ctx.idle;
  const prefix = CODE_PREFIX[def.kind];
  const line = micro?.line ?? ctx.line;
  const message = micro?.message ?? ctx.note;
  const sh = shape(s);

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
      label={`Διάγραμμα fast & slow pointers: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            {s.phase === "entry"
              ? "Δεύτερη φάση"
              : s.phase === "cycle"
                ? "Ανίχνευση κύκλου"
                : "Μέσο λίστας"}
          </div>
          <div className="text-text text-[13px] font-medium">
            {sh.lambda ? (
              <span data-testid="shape-text">
                ουρά μ = {sh.mu} · κύκλος λ = {sh.lambda}
              </span>
            ) : (
              <span data-testid="shape-text">{sh.order.length} κόμβοι · τέλος στο null</span>
            )}
          </div>
        </div>
      }
      legend={
        <ul
          className="border-border bg-surface/90 text-text-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-2.5 py-1.5 text-[12px] backdrop-blur max-sm:hidden"
          aria-label="Υπόμνημα"
        >
          {LEGEND.filter((l) => !l.kinds || l.kinds.includes(def.kind)).map((l) => (
            <li key={l.text} className="flex items-center gap-1.5">
              <CubeIcon top={l.tone.top} left={l.tone.left} right={l.tone.right} /> {l.text}
            </li>
          ))}
          {def.kind === "loop" && (
            <li className="flex items-center gap-1.5">
              <span className="inline-block h-[3px] w-4 rounded bg-[var(--viz-swap)]" /> δείκτης του
              bug
            </li>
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
      <FSScene state={s} hotBack={def.kind === "loop"} />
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
        nextTitle={FS_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/fast-slow/theory/" }}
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
        title={def.kind === "recap" ? "HashSet ή δύο δρομείς;" : "Οι δύο δρομείς"}
        footer="Από την πραγματική εκτέλεση."
      >
        <div className="grid gap-2 text-[13px]" data-testid="fs-panel">
          {def.kind === "recap" ? (
            <table className="w-full text-[12.5px]" data-testid="cost-table">
              <thead>
                <tr className="text-muted text-left text-[10.5px] tracking-[0.06em] uppercase">
                  <th className="font-semibold">ερώτηση</th>
                  <th className="font-semibold">απλή λύση</th>
                  <th className="font-semibold">slow / fast</th>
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
            <>
              <Cursors s={s} />
              <RoundsTable s={s} />
            </>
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
          items={FS_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
