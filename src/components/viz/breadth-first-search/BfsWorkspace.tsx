"use client";

import { useCallback, useMemo } from "react";
import { CodeView } from "@/components/lesson/CodeView";
import { ARR_TONES, type CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { BarRows } from "@/components/viz/iso/BarRows";
import { CubeIcon } from "@/components/viz/iso/CubeIcon";
import { T_OFF } from "@/components/viz/iso/shelf";
import { LessonTimeline } from "@/components/workspace/LessonTimeline";
import { LessonWorkspace } from "@/components/workspace/LessonWorkspace";
import { LiveStatePanel } from "@/components/workspace/LiveStatePanel";
import { RunControls } from "@/components/workspace/RunControls";
import { StepExplanationPanel } from "@/components/workspace/StepExplanationPanel";
import { useLessonStep } from "@/components/workspace/useLessonStep";
import { VisualizationStage } from "@/components/workspace/VisualizationStage";
import {
  BFS_STEPS,
  bfsCtx,
  BIG,
  COSTS,
  decimal,
  LAYOUT,
  prefixOf,
  type BfsKind,
} from "@/content/visual/breadth-first-search";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { routeOf, type BfsState, type GridState } from "@/lib/algorithms/breadth-first-search/bfs";
import type { HighlightedSample } from "@/lib/code/types";
import { BfsScene } from "./BfsScene";
import { WaveGrid } from "./WaveGrid";

const LESSON = "breadth-first-search";

const SEARCH: BfsKind[] = ["first", "order", "seen", "done", "reach"];
const LEGEND: { role: CubeRole | "off"; text: string; kinds: BfsKind[] }[] = [
  { role: "write", text: "τώρα", kinds: [...SEARCH, "late", "stack", "path"] },
  { role: "write", text: "ο νέος δακτύλιος", kinds: ["waves", "grid"] },
  { role: "move", text: "περιμένει", kinds: [...SEARCH, "late", "stack"] },
  { role: "read", text: "τελείωσε", kinds: [...SEARCH, "late", "stack", "waves"] },
  { role: "read", text: "βρέθηκε", kinds: ["grid"] },
  { role: "over", text: "δύο φορές στην ουρά", kinds: ["late"] },
  { role: "over", text: "λάθος απόσταση", kinds: ["stack"] },
  { role: "found", text: "διαδρομή ✓", kinds: ["path", "weights", "grid"] },
  { role: "compare", text: "στόχος T", kinds: ["grid"] },
  { role: "off", text: "δεν βρέθηκε", kinds: ["reach"] },
  { role: "over", text: "πίνακας", kinds: ["cost"] },
  { role: "read", text: "λίστα", kinds: ["cost"] },
  { role: "found", text: "ουρά", kinds: ["cost"] },
];

const EYEBROW: Partial<Record<BfsKind, string>> = {
  waves: "Δακτύλιοι",
  path: "Διαδρομή",
  late: "Παγίδα",
  stack: "Παγίδα",
  weights: "Με βάρη",
  grid: "Πλέγμα",
  cost: "Κόστος",
};
const TOOLBAR: Record<BfsKind, string> = {
  waves: "rings(A)",
  first: "bfs(A): βγαίνει ο A",
  order: "bfs(A): βγαίνει ο B",
  seen: "bfs(A): βγαίνει ο C",
  done: "bfs(A): βγαίνουν οι D, E, F",
  path: "pathTo(F)",
  late: "lateBfs(A) ✗",
  stack: "withStack(A) ✗",
  reach: "bfs(B), με κατεύθυνση",
  weights: "cost(διαδρομή) × 2",
  grid: "shortest(grid, S)",
  cost: `πράξεις ανά κόμβο, ως ${BIG.v} κόμβους`,
};

function Rows({ rows }: { rows: [string, string, string][] }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12.5px]">
      {rows.map(([name, value, id]) => (
        <div key={id} className="contents">
          <dt className="text-text-2">{name}</dt>
          <dd className="font-mono font-semibold break-words" data-testid={`bfs-${id}`}>
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Where the search is: who waits, who is done, what it cost so far. */
export function BfsPanel({ s, counters }: { s: BfsState; counters: Record<string, number> }) {
  const nodes = s.graph.nodes;
  const waiting = s.queue.map((q) => q.node).join(" ") || "άδεια";
  if (s.mode === "weights")
    return (
      <Rows
        rows={[
          ["Διαδρομή", s.path.join(" → "), "path"],
          ["Άθροισμα", String(s.sum ?? 0), "sum"],
          ...(s.routes ?? []).map((r, i): [string, string, string] => [
            i ? "Άλλη" : "BFS",
            `${r.nodes.length - 1} ακμές, κόστος ${r.cost}`,
            `route-${i}`,
          ]),
        ]}
      />
    );
  if (s.mode === "path")
    return (
      <Rows
        rows={[
          ["Στόχος", s.path[0] ?? "–", "target"],
          ["Ανάποδα", s.path.join(" ← ") || "–", "path"],
          ["Διαδρομή", s.finished ? routeOf(s).join(" → ") : "–", "route"],
          ["Γονιοί", nodes.map((n) => `${n}:${s.parent[n] ?? "–"}`).join(" "), "parents"],
        ]}
      />
    );
  return (
    <Rows
      rows={[
        ["Τώρα", s.at ? (s.via ? `${s.at}, γείτονας ${s.via}` : s.at) : "–", "at"],
        [
          s.mode === "stack" ? "Στοίβα" : s.mode === "waves" ? "Δακτύλιος" : "Ουρά",
          s.mode === "waves" && s.finished ? "–" : waiting,
          "queue",
        ],
        ["Τελείωσαν", s.order.join(" ") || "–", "order"],
        s.mode === "late"
          ? ["Σημειωμένοι", s.marked!.join(" ") || "–", "marked"]
          : ["Αποστάσεις", nodes.map((n) => `${n}:${s.dist[n] ?? "−1"}`).join(" "), "dist"],
        [
          "Μετρητές",
          `${counters.enqueued ?? 0} είσοδοι, ${counters.reads ?? 0} γείτονες`,
          "counts",
        ],
      ]}
    />
  );
}

/** The same for a grid: the wave, the cells found, the target. */
export function GridPanel({ s, counters }: { s: GridState; counters: Record<string, number> }) {
  const found = s.dist.filter((d) => d >= 0).length;
  return (
    <Rows
      rows={[
        ["Κύμα", `απόσταση ${s.wave}`, "wave"],
        ["Κελιά", `${found} από ${s.rows * s.cols - s.walls.size} ελεύθερα`, "found"],
        ...(s.target === undefined
          ? []
          : ([
              ["Στόχος T", s.dist[s.target] < 0 ? "−1" : `${s.dist[s.target]} βήματα`, "target"],
            ] as [string, string, string][])),
        [
          "Μετρητές",
          `${counters.enqueued ?? 0} είσοδοι, ${counters.reads ?? 0} γείτονες`,
          "counts",
        ],
      ]}
    />
  );
}

function CostTable() {
  const rows = [
    ["Χρόνος, λίστα", "O(V + E)"],
    ["Χρόνος, πίνακας", "O(V²)"],
    ["Μνήμη", "O(V)"],
    ["Είσοδοι στην ουρά", "V"],
    ["Αναγνώσεις γειτόνων", "2E (με κατεύθυνση E)"],
  ];
  return (
    <table className="w-full text-[12.5px]" data-testid="cost-table">
      <tbody>
        {rows.map(([name, value]) => (
          <tr key={name}>
            <th className="text-left font-semibold">{name}</th>
            <td className="font-mono">{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Work per node, for growing sparse graphs. */
function CostScene() {
  return (
    <BarRows
      testId="cost-scene"
      data={{ "data-matrix": BIG.matrix, "data-list": BIG.list, "data-queue": BIG.queue }}
      scale={BIG.matrix * 1.12}
      front={3}
      first={1}
      every={5}
      label={`Πράξεις ανά κόμβο για 2 ως ${BIG.v} κόμβους: πίνακας ${decimal(BIG.matrix)}, λίστα ${decimal(BIG.list)}, είσοδοι στην ουρά ${decimal(BIG.queue)}.`}
      rows={[
        {
          caption: "ΠΙΝΑΚΑΣ",
          values: COSTS.map((c) => c.matrix),
          roleOf: () => "over",
          tip: `${decimal(BIG.matrix)} κελιά`,
          tipId: "matrix-chip",
        },
        {
          caption: "ΛΙΣΤΑ",
          values: COSTS.map((c) => c.list),
          roleOf: () => "read",
          tip: `${decimal(BIG.list)} γείτονες`,
          tipId: "list-chip",
        },
        {
          caption: "ΟΥΡΑ",
          values: COSTS.map((c) => c.queue),
          roleOf: () => "found",
          tip: `${decimal(BIG.queue)} είσοδος`,
          tipId: "queue-chip",
        },
      ]}
    />
  );
}

export function BfsWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, BFS_STEPS.length);
  const def = BFS_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => bfsCtx(step.index), [step.index]);
  const view = def.view(ctx);
  const size = ctx.micro.length || ctx.grid.length;
  const run = useMicroRun(size, speed, `${step.index}`, 900);
  const onGrid = def.kind === "grid";
  const at = run.started ? run.index : size - 1;
  const micro = run.started ? (ctx.micro[at] ?? ctx.grid[at]) : undefined;
  const s = run.started ? (ctx.micro[at]?.state ?? ctx.idle) : ctx.idle;
  const grid = ctx.grid[at]?.state;
  const line = micro?.line ?? ctx.line;
  const prefix = prefixOf(line);
  const message = micro?.message ?? ctx.note;
  const cost = def.kind === "cost";
  const places = useMemo(
    () => Math.max(6, ...ctx.micro.map((t) => t.state.queue.length)),
    [ctx.micro],
  );
  const counters = (micro ?? ctx).counters ?? {};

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
      label={`Διάγραμμα αναζήτησης κατά πλάτος: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            {EYEBROW[def.kind] ?? "BFS με ουρά"}
          </div>
          <div className="text-text text-[13px] font-medium" data-testid="bfs-toolbar">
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
            const t = l.role === "off" ? T_OFF : ARR_TONES[l.role];
            return (
              <li key={l.text} className="flex items-center gap-1.5">
                <CubeIcon top={t.top} left={t.left} right={t.right} /> {l.text}
              </li>
            );
          })}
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
      {cost ? (
        <CostScene />
      ) : onGrid && grid ? (
        <WaveGrid state={grid} />
      ) : (
        <BfsScene
          state={s}
          layout={LAYOUT}
          rings={def.kind !== "reach" && def.kind !== "weights"}
          places={places}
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
        nextTitle={BFS_STEPS[step.index + 1]?.title}
        finish={{
          label: "Συνέχεια: Αναλυτική θεωρία",
          href: "/learn/breadth-first-search/theory/",
        }}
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
        title={cost ? "Χρόνος και μνήμη" : "Πού βρισκόμαστε"}
        footer={cost ? "V κόμβοι, E ακμές." : "Από την πραγματική εκτέλεση."}
      >
        <div className="grid gap-2 text-[13px]" data-testid="bfs-panel">
          {cost ? (
            <CostTable />
          ) : onGrid && grid ? (
            <GridPanel s={grid} counters={counters} />
          ) : (
            <BfsPanel s={s} counters={counters} />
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
          items={BFS_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
