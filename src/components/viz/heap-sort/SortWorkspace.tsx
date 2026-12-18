"use client";

import { useCallback, useMemo } from "react";
import { CodeView } from "@/components/lesson/CodeView";
import { ARR_TONES, type CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { BarRows } from "@/components/viz/iso/BarRows";
import { CubeIcon } from "@/components/viz/iso/CubeIcon";
import { LessonTimeline } from "@/components/workspace/LessonTimeline";
import { LessonWorkspace } from "@/components/workspace/LessonWorkspace";
import { LiveStatePanel } from "@/components/workspace/LiveStatePanel";
import { RunControls } from "@/components/workspace/RunControls";
import { StepExplanationPanel } from "@/components/workspace/StepExplanationPanel";
import { useLessonStep } from "@/components/workspace/useLessonStep";
import { VisualizationStage } from "@/components/workspace/VisualizationStage";
import {
  BIG,
  COSTS,
  decimal,
  K,
  prefixOf,
  SORT_STEPS,
  sortCtx,
  thousands,
  type SortKind,
} from "@/content/visual/heap-sort";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import type { HeapState } from "@/lib/algorithms/binary-heaps/heap";
import type { HighlightedSample } from "@/lib/code/types";
import { SortScene } from "./SortScene";

const LESSON = "heap-sort";

const RUNS: SortKind[] = [
  "build",
  "swap",
  "fix",
  "again",
  "rest",
  "long",
  "stable",
  "sorted",
  "topk",
];
const LEGEND: { role: CubeRole | "off"; text: string; kinds: SortKind[] }[] = [
  { role: "write", text: "τώρα", kinds: [...RUNS, "fence"] },
  { role: "compare", text: "συγκρίνεται", kinds: RUNS },
  { role: "read", text: "κορυφή", kinds: RUNS },
  { role: "found", text: "ταξινομημένο ✓", kinds: [...RUNS, "fence"] },
  { role: "over", text: "χαλασμένο", kinds: ["fence"] },
  { role: "over", text: "heap sort, ταξινομημένη", kinds: ["cost"] },
  { role: "compare", text: "heap sort, τυχαία", kinds: ["cost"] },
  { role: "read", text: "merge sort, τυχαία", kinds: ["cost"] },
];

const TOOLBAR: Record<SortKind, string> = {
  build: "buildHeap(a): max-heap",
  swap: "swap(a, 0, end)",
  fix: "siftDown(a, 0, end)",
  again: "end = 5",
  rest: "end = 4, 3, 2, 1",
  long: "heapSort: 15 τιμές",
  fence: "siftDown(a, 0, a.length) ✗",
  stable: "heapSort([5α, 2, 5β, 4])",
  sorted: "heapSort([1, 2, …, 15])",
  topk: `largestK(a, ${K})`,
  cost: `συγκρίσεις ανά στοιχείο, ως ${thousands(BIG.n)} στοιχεία`,
};

/** Where the run is: the heap, the sorted part, the counts. */
export function SortPanel({
  s,
  counters,
  tags,
}: {
  s: HeapState;
  counters: Record<string, number>;
  tags?: Record<string, string>;
}) {
  const n = s.items.length;
  const end = s.end ?? n;
  const named = s.items.map((x) => `${x.value}${tags?.[x.id] ?? ""}`);
  const rows: [string, string, string][] = [
    ["Heap", end ? `a[0..${end - 1}]: ${named.slice(0, end).join(" ")}` : "άδειος", "heap"],
    [
      "Ταξινομημένα",
      end < n ? `a[${end}..${n - 1}]: ${named.slice(end).join(" ")}` : "κανένα ακόμη",
      "sorted",
    ],
    ["Φράχτης", end < n ? `end = ${end}` : "–", "end"],
    ["Γύρος", s.round ? `${s.round} από ${n - 1}` : "κατασκευή", "round"],
    ["Συγκρίσεις", String(counters.compares ?? 0), "compares"],
    ["Ανταλλαγές", String(counters.swaps ?? 0), "swaps"],
  ];
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12.5px]">
      {rows.map(([name, value, id]) => (
        <div key={id} className="contents">
          <dt className="text-text-2">{name}</dt>
          <dd className="font-mono font-semibold break-words" data-testid={`sort-${id}`}>
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function CostTable() {
  const rows = [
    ["Χρόνος, κάθε είσοδος", "O(n log n)", "O(n log n)"],
    ["Επιπλέον μνήμη", "O(1)", "O(n)"],
    ["Σταθερός (ίσα στη σειρά)", "όχι", "ναι"],
    ["Ταξινομημένη είσοδος", "καμία έκπτωση", "καμία έκπτωση"],
  ];
  return (
    <table className="w-full text-[12.5px]" data-testid="cost-table">
      <thead>
        <tr className="text-text-2 text-left">
          <th className="font-normal"></th>
          <th className="px-1.5 font-normal">heap sort</th>
          <th className="font-normal">merge sort</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, heap, merge]) => (
          <tr key={name}>
            <th className="text-left font-semibold">{name}</th>
            <td className="px-1.5">{heap}</td>
            <td className="text-text-2">{merge}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Comparisons per item, for growing n. */
function CostScene() {
  return (
    <BarRows
      testId="cost-scene"
      data={{ "data-heap": BIG.heap, "data-sorted": BIG.sorted, "data-merge": BIG.merge }}
      scale={Math.max(BIG.heap, BIG.sorted) * 1.15}
      front={3}
      first={1}
      every={5}
      label={`Συγκρίσεις ανά στοιχείο σε 100 ως ${thousands(BIG.n)} στοιχεία: heap sort σε ταξινομημένη σειρά ${decimal(BIG.sorted)}, σε τυχαία ${decimal(BIG.heap)}, merge sort ${decimal(BIG.merge)}.`}
      rows={[
        {
          caption: "HEAP, ΤΑΞΙΝ.",
          values: COSTS.map((c) => c.sorted),
          roleOf: () => "over",
          tip: `${decimal(BIG.sorted)} ανά στοιχείο`,
          tipId: "sorted-chip",
        },
        {
          caption: "HEAP, ΤΥΧΑΙΑ",
          values: COSTS.map((c) => c.heap),
          roleOf: () => "compare",
          tip: `${decimal(BIG.heap)} ανά στοιχείο`,
          tipId: "heap-chip",
        },
        {
          caption: "MERGE SORT",
          values: COSTS.map((c) => c.merge),
          roleOf: () => "read",
          tip: `${decimal(BIG.merge)} ανά στοιχείο`,
          tipId: "merge-chip",
        },
      ]}
    />
  );
}

export function SortWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, SORT_STEPS.length);
  const def = SORT_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => sortCtx(step.index), [step.index]);
  const view = def.view(ctx);
  const run = useMicroRun(ctx.micro.length, speed, `${step.index}`, 900);
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const s = micro?.state ?? ctx.idle;
  const line = micro?.line ?? ctx.line;
  const prefix = prefixOf(line);
  const message = micro?.message ?? ctx.note;
  const cost = def.kind === "cost";
  const counters = (micro ?? ctx).counters ?? {};
  const size = ctx.micro.length;

  const onKey = useCallback(
    (e: KeyboardEvent, ui: { toggleFullscreen(): void }) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        step.next();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        step.prev();
      } else if (e.key === " " && size) {
        if ((e.target as HTMLElement).tagName === "BUTTON") return;
        e.preventDefault();
        run.toggle();
      } else if (e.key === "f") ui.toggleFullscreen();
    },
    [step, size, run],
  );

  const stage = (
    <VisualizationStage
      label={`Διάγραμμα heap sort: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            {cost ? "Κόστος" : def.kind === "fence" ? "Παγίδα" : "Heap sort"}
          </div>
          <div className="text-text text-[13px] font-medium" data-testid="sort-toolbar">
            {TOOLBAR[def.kind]}
          </div>
        </div>
      }
      legend={
        <ul
          className="border-border bg-surface/90 text-text-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-2.5 py-1.5 text-[12px] backdrop-blur max-sm:hidden"
          aria-label="Υπόμνημα"
        >
          {LEGEND.filter((l) => l.kinds.includes(def.kind)).map((l) => {
            const t = ARR_TONES[l.role as CubeRole];
            return (
              <li key={l.text} className="flex items-center gap-1.5">
                <CubeIcon top={t.top} left={t.left} right={t.right} /> {l.text}
              </li>
            );
          })}
          {!cost && (
            <li className="flex items-center gap-1.5">
              <span className="bg-accent inline-block h-3.5 w-1 rounded-sm" aria-hidden /> φράχτης
            </li>
          )}
        </ul>
      }
      controls={
        size > 0 && (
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
      {cost ? <CostScene /> : <SortScene state={s} leaky={ctx.leaky} tags={ctx.tags} />}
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
        nextTitle={SORT_STEPS[step.index + 1]?.title}
        finish={{ label: "Συνέχεια: Αναλυτική θεωρία", href: "/learn/heap-sort/theory/" }}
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
        title={cost ? "Heap sort και merge sort" : "Πού βρισκόμαστε"}
        footer={cost ? "Για n στοιχεία." : "Από την πραγματική εκτέλεση."}
      >
        <div className="grid gap-2 text-[13px]" data-testid="sort-panel">
          {cost ? <CostTable /> : <SortPanel s={s} counters={counters} tags={ctx.tags} />}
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
          items={SORT_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
