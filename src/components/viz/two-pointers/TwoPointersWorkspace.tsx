"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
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
  CODE_PREFIX,
  TARGET,
  TARGETS,
  tpCtx,
  TP_STEPS,
  type TPKind,
  type TPState,
} from "@/content/visual/two-pointers";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import type { HighlightedSample } from "@/lib/code/types";
import { cn } from "@/lib/utils";
import { PairGridIso, PairGridMini } from "./PairGrid";
import { PointerShelf, type ShelfCell, type ShelfPointer } from "./PointerShelf";

const LESSON = "two-pointers";

const LEGEND: Record<TPKind, { role: CubeRole; text: string }[]> = {
  intro: [{ role: "plain", text: "ύψος ∝ τιμή" }],
  look: [
    { role: "compare", text: "το ζεύγος που κοιτάμε" },
    { role: "scanned", text: "αποκλείστηκε" },
  ],
  found: [
    { role: "compare", text: "το ζεύγος που κοιτάμε" },
    { role: "found", text: "βρέθηκε" },
    { role: "scanned", text: "αποκλείστηκε" },
  ],
  grid: [
    { role: "plain", text: "ζεύγος ακόμη πιθανό" },
    { role: "compare", text: "το ζεύγος που κοιτάμε" },
    { role: "found", text: "λύση" },
  ],
  reverse: [
    { role: "move", text: "ανταλλάσσονται" },
    { role: "moved", text: "στη θέση τους" },
  ],
  dedupe: [
    { role: "read", text: "μοναδικά (αποτέλεσμα)" },
    { role: "write", text: "μόλις γράφτηκε" },
    { role: "compare", text: "read" },
  ],
};

/** Map a lesson state to what the shelf draws. */
export function shelfOf(t: TPState) {
  if (t.mode === "pair") {
    const s = t.s;
    const cells: ShelfCell[] = s.values.map((_, k) => {
      if (s.out.includes(k)) return { role: "scanned", sunk: true };
      if (s.found && (s.found[0] === k || s.found[1] === k)) return { role: "found" };
      if (s.verdict && (k === s.left || k === s.right)) return { role: "compare" };
      return { role: "plain" };
    });
    const pointers: ShelfPointer[] =
      s.left < 0
        ? []
        : [
            { name: "left", index: s.left, tone: "accent" },
            { name: "right", index: s.right, tone: "hot" },
          ];
    const chip =
      s.sum !== undefined
        ? {
            from: s.left,
            to: s.right,
            text: `${s.values[s.left]} + ${s.values[s.right]} = ${s.sum}${s.verdict === "hit" ? " ✓" : s.verdict === "big" ? " · πολύ μεγάλο" : " · πολύ μικρό"}`,
            tone: (s.verdict === "hit" ? "accent" : "ink") as "accent" | "ink",
          }
        : s.done
          ? { from: s.left, to: s.left, text: "συναντήθηκαν: δεν υπάρχει", tone: "danger" as const }
          : undefined;
    return { values: s.values, cells, pointers, chip, boundary: undefined };
  }
  if (t.mode === "swap") {
    const s = t.s;
    const cells: ShelfCell[] = s.values.map((_, k) => ({
      role: s.swapped?.includes(k) ? "move" : s.settled.includes(k) ? "moved" : "plain",
    }));
    const pointers: ShelfPointer[] = s.done
      ? []
      : [
          { name: "left", index: s.left, tone: "accent" },
          { name: "right", index: s.right, tone: "hot" },
        ];
    const chip = s.swapped
      ? {
          from: s.swapped[0],
          to: s.swapped[1],
          text: `a[${s.swapped[0]}] ↔ a[${s.swapped[1]}]`,
          tone: "ink" as const,
        }
      : undefined;
    return { values: s.values, cells, pointers, chip, boundary: undefined };
  }
  const s = t.s;
  const cells: ShelfCell[] = s.values.map((_, k) => {
    if (s.action === "keep" && k === s.write - 1) return { role: "write" };
    if (!s.done && k === s.read) return { role: "compare" };
    if (k < s.write) return { role: "read" };
    if (k < s.read || s.done) return { role: "scanned", sunk: true };
    return { role: "plain" };
  });
  const pointers: ShelfPointer[] = [
    { name: "write", index: Math.min(s.write, s.values.length - 1), tone: "accent" },
    ...(s.done ? [] : [{ name: "read", index: s.read, tone: "hot" as const }]),
  ];
  return {
    values: s.values,
    cells,
    pointers,
    chip: undefined,
    boundary: { at: s.write, label: `μοναδικά: ${s.write}` },
  };
}

export function TwoPointersWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, TP_STEPS.length);
  const def = TP_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const [ti, setTi] = useState<number>(TARGETS.indexOf(TARGET as (typeof TARGETS)[number]));
  const target = TARGETS[ti];

  const ctx = useMemo(() => tpCtx(step.index, target), [step.index, target]);
  const view = def.view(ctx);
  const runKey = `${step.index}:${target}`;
  const run = useMicroRun(ctx.micro.length, speed, runKey, 900);
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const shown = micro ? micro.state : ctx.idle;
  const counters = micro?.counters ?? ctx.counters;
  const prefix = CODE_PREFIX[def.kind];
  const lastLine = def.kind === "look" ? undefined : ctx.micro[ctx.micro.length - 1]?.line;
  const lookLine =
    def.kind === "look" && shown.mode === "pair"
      ? shown.s.verdict === "big"
        ? "right"
        : shown.s.verdict === "small"
          ? "left"
          : "found"
      : undefined;
  const line = micro?.line ?? lookLine ?? lastLine;
  const activeLabel = def.kind === "intro" || !line ? undefined : `${prefix}-${line}`;
  const message = (micro ?? ctx.micro[ctx.micro.length - 1])?.message;
  const shelf = shelfOf(shown);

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
      else if (def.kind === "found" && (e.key === "+" || e.key === "="))
        setTi((v) => Math.min(TARGETS.length - 1, v + 1));
      else if (def.kind === "found" && e.key === "-") setTi((v) => Math.max(0, v - 1));
    },
    [step, ctx.micro.length, run, def.kind],
  );

  const pairMode = shown.mode === "pair";
  const stage = (
    <VisualizationStage
      label={`Διάγραμμα δύο δεικτών: ${view.title}`}
      toolbar={
        <>
          <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
            <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
              {def.kind === "reverse"
                ? "Αντιστροφή επί τόπου"
                : def.kind === "dedupe"
                  ? "Αφαίρεση διπλοτύπων"
                  : "Ζεύγος με άθροισμα"}
            </div>
            <div className="text-text text-[13px] font-medium">
              {def.kind === "grid"
                ? "πλακίδιο (i, j) = το ζεύγος a[i] + a[j]"
                : def.kind === "reverse" || def.kind === "dedupe"
                  ? "ύψος κύβου ∝ τιμή"
                  : `στόχος ${ctx.target} · ύψος κύβου ∝ τιμή`}
            </div>
          </div>
          {def.kind === "found" && (
            <div
              className="border-border bg-surface/90 flex items-center gap-1 rounded-lg border p-1 backdrop-blur"
              role="group"
              aria-label="Στόχος"
            >
              <button
                onClick={() => setTi(Math.max(0, ti - 1))}
                disabled={ti <= 0}
                className="text-text-2 hover:bg-surface-2 inline-flex h-7 w-7 items-center justify-center rounded-md disabled:opacity-35"
                aria-label="Προηγούμενος στόχος"
                data-testid="target-prev"
              >
                <ChevronLeft size={14} />
              </button>
              <span
                className="tabular text-text px-1.5 font-mono text-[13px] font-semibold"
                data-testid="target-value"
              >
                στόχος = {target}
              </span>
              <button
                onClick={() => setTi(Math.min(TARGETS.length - 1, ti + 1))}
                disabled={ti >= TARGETS.length - 1}
                className="text-text-2 hover:bg-surface-2 inline-flex h-7 w-7 items-center justify-center rounded-md disabled:opacity-35"
                aria-label="Επόμενος στόχος"
                data-testid="target-next"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          )}
        </>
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
      {def.kind === "grid" && shown.mode === "pair" ? (
        <PairGridIso state={shown.s} />
      ) : (
        <PointerShelf
          values={shelf.values}
          cells={shelf.cells}
          pointers={shelf.pointers}
          chip={shelf.chip}
          boundary={shelf.boundary}
        />
      )}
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
        nextTitle={TP_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/two-pointers/theory/" }}
      />

      <section
        className="flex h-[250px] min-h-0 shrink-0 flex-col"
        aria-label="Συγχρονισμένος κώδικας"
      >
        <CodeView
          sample={code}
          activeLabel={activeLabel}
          focus={{ from: `${prefix}-begin`, to: `${prefix}-end` }}
          fill
          compact
          className="h-full"
        />
      </section>

      <LiveStatePanel
        title={pairMode ? "Πόσες ματιές" : "Μετρητές"}
        footer="Όλα από την πραγματική εκτέλεση της τρέχουσας είσοδου."
      >
        <div className="mb-2 flex flex-wrap gap-1.5" data-testid="counters">
          {pairMode ? (
            <>
              <Chip label="Ματιές μέχρι τώρα" value={counters.looks ?? 0} k="looks" hot />
              <Chip label="Ζεύγη συνολικά" value={ctx.pairs} k="pairs" />
              {def.kind === "found" && <Chip label="Διπλό for" value={ctx.brute} k="brute" />}
            </>
          ) : (
            Object.entries(counters).map(([k, v]) => (
              <Chip
                key={k}
                label={k === "swaps" ? "Ανταλλαγές" : k === "reads" ? "Αναγνώσεις" : "Εγγραφές"}
                value={v}
                k={k}
                hot
              />
            ))
          )}
        </div>
        {pairMode && def.kind !== "grid" && shown.mode === "pair" && (
          <PairGridMini state={shown.s} />
        )}
        {message && def.kind !== "intro" && (
          <p
            className={cn("text-text-2 text-[13px] leading-snug", pairMode && "mt-2")}
            data-testid="run-message"
          >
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
          items={TP_STEPS.map((s) => ({ title: s.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}

function Chip({
  label,
  value,
  k,
  hot,
}: {
  label: string;
  value: number;
  k: string;
  hot?: boolean;
}) {
  return (
    <span
      className={cn(
        "rounded-md border px-2 py-0.5 text-[12px]",
        hot
          ? "border-accent/30 bg-accent-soft text-accent-text"
          : "border-border bg-surface-2 text-text-2",
      )}
      data-counter={k}
    >
      {label}: <b className="tabular font-mono">{value}</b>
    </span>
  );
}
