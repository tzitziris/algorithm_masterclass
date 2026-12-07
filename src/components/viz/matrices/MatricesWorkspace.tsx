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
import { CODE_PREFIX, mxCtx, MX_STEPS, type MXKind } from "@/content/visual/matrices";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { addressOf, flatIndex, type GridState } from "@/lib/algorithms/matrices/matrix";
import type { HighlightedSample } from "@/lib/code/types";
import { cn } from "@/lib/utils";
import { GridScene } from "./GridScene";

const LESSON = "matrices";

const LEGEND: Record<MXKind, { role: CubeRole; text: string }[]> = {
  intro: [{ role: "plain", text: "κελί" }],
  access: [{ role: "compare", text: "κελί που διαβάζεται" }],
  memory: [{ role: "compare", text: "το ίδιο κελί στις δύο όψεις" }],
  rows: [
    { role: "compare", text: "τώρα" },
    { role: "read", text: "επισκέφθηκε" },
  ],
  cols: [
    { role: "compare", text: "τώρα" },
    { role: "read", text: "επισκέφθηκε" },
  ],
  nb: [
    { role: "write", text: "κέντρο" },
    { role: "found", text: "γείτονας" },
  ],
  edge: [
    { role: "write", text: "κέντρο" },
    { role: "found", text: "γείτονας" },
  ],
  rotate: [
    { role: "read", text: "αρχική γραμμή 0" },
    { role: "move", text: "αρχική γραμμή 1" },
    { role: "found", text: "αρχική γραμμή 2" },
  ],
};

/** Code label of a state shown when nothing is running. */
export function mxIdleLine(kind: MXKind, s: GridState): string {
  if (kind === "intro") return "begin";
  if (kind === "access" || kind === "memory") return "read";
  if (kind === "rotate") return s.phase === "start" ? "start" : (s.phase ?? "start");
  return "done";
}

/** The resulting matrix as a small table (rotation). */
function MiniMatrix({ s }: { s: GridState }) {
  const grid = Array.from({ length: s.rows }, () => new Array<number | null>(s.cols).fill(null));
  for (const x of s.cells) grid[x.r][x.c] = x.v;
  return (
    <div
      className="inline-grid gap-[3px] font-mono text-[12px]"
      style={{ gridTemplateColumns: `repeat(${s.cols}, 1.6rem)` }}
      data-testid="mini-matrix"
      data-dims={`${s.rows}x${s.cols}`}
    >
      {grid.flat().map((v, i) => (
        <span key={i} className="bg-surface-2 rounded-[4px] text-center leading-[1.4rem]">
          {v}
        </span>
      ))}
    </div>
  );
}

export function MatricesWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, MX_STEPS.length);
  const def = MX_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => mxCtx(step.index), [step.index]);
  const view = def.view(ctx);
  const run = useMicroRun(ctx.micro.length, speed, `${step.index}`, 700);
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const s = micro ? micro.state : ctx.idle;
  const counters = micro?.counters ?? ctx.counters;
  const prefix = CODE_PREFIX[def.kind];
  const line = micro?.line ?? mxIdleLine(def.kind, s);
  const message = micro?.message ?? ctx.note;
  const focus = s.cells.find((x) => x.id === (s.cur ?? s.focus));
  const walk = def.kind === "rows" || def.kind === "cols";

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
      label={`Διάγραμμα πίνακα δύο διαστάσεων: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            Πίνακας {s.rows}×{s.cols}
          </div>
          <div className="text-text text-[13px] font-medium">
            {s.memory ? "πλέγμα πάνω · μνήμη μπροστά" : "γραμμή r προς τα εσένα · στήλη c δεξιά"}
          </div>
        </div>
      }
      legend={
        <ul
          className="border-border bg-surface/90 text-text-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-2.5 py-1.5 text-[12px] backdrop-blur max-sm:hidden"
          aria-label="Υπόμνημα"
        >
          {LEGEND[def.kind].map((l) => {
            const t = ARR_TONES[l.role];
            return (
              <li key={l.text} className="flex items-center gap-1.5">
                <CubeIcon top={t.top} left={t.left} right={t.right} /> {l.text}
              </li>
            );
          })}
          {walk && (
            <li className="flex items-center gap-1.5">
              <span
                className="border-accent inline-block h-3 w-5 rounded-[3px] border-2"
                aria-hidden
              />
              γραμμή cache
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
      <GridScene state={s} />
    </VisualizationStage>
  );

  const order = s.visited.map((id) => {
    const [r, c] = id.split("-").map(Number);
    return flatIndex(r, c, s.cols);
  });

  const panel = (
    <>
      <StepExplanationPanel
        view={view}
        index={step.index}
        total={step.total}
        onPrev={step.prev}
        onNext={step.next}
        nextTitle={MX_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/matrices/theory/" }}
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

      <LiveStatePanel title="Στον πίνακα" footer="Από την πραγματική εκτέλεση.">
        <div className="grid gap-2 text-[13px]" data-testid="matrix-panel">
          <div className="flex justify-between">
            <span className="text-text-2">Μέγεθος</span>
            <b className="font-mono" data-testid="dims">
              {s.rows} × {s.cols}
            </b>
          </div>
          {focus && !s.probes && def.kind !== "rotate" && (
            <>
              <div className="flex justify-between">
                <span className="text-text-2">Κελί</span>
                <b className="font-mono">
                  ({focus.r}, {focus.c}) = {focus.v}
                </b>
              </div>
              <div
                className="bg-accent-soft/70 flex justify-between rounded px-1"
                data-testid="flat-index"
              >
                <span className="text-text-2">
                  Θέση στη μνήμη <span className="text-muted text-[11.5px]">r × {s.cols} + c</span>
                </span>
                <b className="font-mono">
                  {flatIndex(focus.r, focus.c, s.cols)} · @
                  {addressOf(flatIndex(focus.r, focus.c, s.cols))}
                </b>
              </div>
            </>
          )}
          {walk && (
            <>
              <div className="flex flex-wrap items-center gap-1" data-testid="visit-order">
                <span className="text-text-2 mr-1">Σειρά στη μνήμη:</span>
                {order.map((k, i) => (
                  <span
                    key={i}
                    className={cn(
                      "rounded px-1 font-mono text-[11.5px]",
                      i > 0 && Math.abs(k - order[i - 1]) !== 1
                        ? "bg-[var(--viz-swap)] text-white"
                        : "bg-surface-2",
                    )}
                  >
                    {k}
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap gap-x-4">
                <span data-counter="visits">
                  <span className="text-text-2">Επισκέψεις: </span>
                  <b className="font-mono">{counters.visits ?? 0}</b>
                </span>
                <span data-counter="loads">
                  <span className="text-text-2">Φορτώσεις cache (μοντέλο): </span>
                  <b className="font-mono">{counters.loads ?? 0}</b>
                </span>
              </div>
            </>
          )}
          {s.probes && (
            <ul className="grid gap-0.5 font-mono text-[12.5px]" data-testid="probe-list">
              {s.probes.map((p) => (
                <li key={p.dir} className={p.ok ? "text-text" : "text-[var(--viz-swap)]"}>
                  {p.ok ? "✓" : "✗"} {p.dir}: ({p.r}, {p.c})
                </li>
              ))}
            </ul>
          )}
          {def.kind === "rotate" && <MiniMatrix s={s} />}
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
          items={MX_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
