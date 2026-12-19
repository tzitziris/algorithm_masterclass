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
  BIG,
  decimal,
  LAYOUT,
  prefixOf,
  REP_STEPS,
  repCtx,
  SPACE,
  type RepKind,
} from "@/content/visual/graph-representation";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { entriesOf, type RepState } from "@/lib/algorithms/graph-representation/represent";
import type { HighlightedSample } from "@/lib/code/types";
import { RepScene } from "./RepScene";

const LESSON = "graph-representation";

const ALL: RepKind[] = [
  "nodes",
  "edges",
  "neighbours",
  "list",
  "matrix",
  "row",
  "ask",
  "trap",
  "directed",
  "weights",
];
const LEGEND: { role: CubeRole | "off"; text: string; kinds: RepKind[] }[] = [
  { role: "write", text: "τώρα", kinds: ALL },
  { role: "read", text: "γείτονας", kinds: ["edges", "neighbours", "list", "row", "directed"] },
  { role: "compare", text: "ζητούμενος", kinds: ["ask"] },
  { role: "off", text: "διαβάστηκε, όχι", kinds: ["row", "ask", "neighbours", "list"] },
  { role: "found", text: "ναι ✓", kinds: ["matrix"] },
  { role: "found", text: "φθηνότερη ✓", kinds: ["weights"] },
  { role: "over", text: "όχι", kinds: ["matrix", "ask"] },
  { role: "over", text: "πίνακας", kinds: ["cost"] },
  { role: "compare", text: "λίστα, πυκνός", kinds: ["cost"] },
  { role: "read", text: "λίστα, αραιός", kinds: ["cost"] },
];

const TOOLBAR: Record<RepKind, string> = {
  nodes: "graph(6): μία λίστα ανά κόμβο",
  edges: "addEdge(u, v) × 6",
  neighbours: "for (v : adj[B])",
  list: "for (v : adj[E])",
  matrix: "m[C][F], m[C][D]",
  row: "for (v = 0; v < n; v++) m[E][v]",
  ask: "hasEdge(B, C)",
  trap: "brokenAddEdge(u, v) ✗",
  directed: "addArc(u, v), μετά adj[B]",
  weights: "cheapest(B)",
  cost: `κελιά ανά κόμβο, ως ${BIG.v} κόμβους`,
};

/** Where the run is: the graph, the store, what is read. */
export function RepPanel({ s, counters }: { s: RepState; counters: Record<string, number> }) {
  const g = s.graph;
  const v = s.nodes.length;
  const entries = entriesOf(s.list);
  const index = (n: string) => g.nodes.indexOf(n);
  const store =
    s.store === "list"
      ? `λίστα: ${v} λίστες + ${entries} εγγραφές = ${v + entries} κελιά`
      : `πίνακας: ${g.nodes.length} × ${g.nodes.length} = ${g.nodes.length ** 2} κελιά`;
  const row = s.at
    ? s.store === "list"
      ? `adj[${index(s.at)}] (${s.at}): ${(s.list[s.at] ?? []).map((x) => (x.w === undefined ? x.to : `${x.to} ${x.w}`)).join(" ") || "άδεια"}`
      : `m[${index(s.at)}] (γραμμή ${s.at})${s.target ? `, στήλη ${s.target}` : ""}`
    : "–";
  const rows: [string, string, string][] = [
    ["Κόμβοι", `${v}${g.directed ? ", με κατεύθυνση" : ""}`, "nodes"],
    ["Ακμές", String(s.edges.length), "edges"],
    ["Αποθήκευση", store, "store"],
    ["Τώρα", row, "row"],
    ["Βρέθηκαν", s.found.join(", ") || "–", "found"],
    ["Αναγνώσεις", String(counters.reads ?? 0), "reads"],
  ];
  if (s.missing.length)
    rows.push(["Λείπουν", s.missing.map((m) => `${m.to} από ${m.row}`).join(", "), "missing"]);
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12.5px]">
      {rows.map(([name, value, id]) => (
        <div key={id} className="contents">
          <dt className="text-text-2">{name}</dt>
          <dd className="font-mono font-semibold break-words" data-testid={`rep-${id}`}>
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function CostTable() {
  const rows = [
    ["Χώρος", "V + E", "V²", "E"],
    ["Γείτονες του u", "βαθμός(u)", "V", "E"],
    ["Υπάρχει u–v;", "βαθμός(u)", "1", "E"],
    ["Νέα ακμή", "1", "1", "1"],
  ];
  return (
    <table className="w-full text-[12.5px]" data-testid="cost-table">
      <thead>
        <tr className="text-text-2 text-left">
          <th className="font-normal">O(…)</th>
          <th className="px-1 font-normal">λίστα</th>
          <th className="px-1 font-normal">πίνακας</th>
          <th className="font-normal">ακμές</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, list, matrix, edges]) => (
          <tr key={name}>
            <th className="text-left font-semibold">{name}</th>
            <td className="px-1">{list}</td>
            <td className="px-1">{matrix}</td>
            <td className="text-text-2">{edges}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Cells per node, for growing graphs. */
function CostScene() {
  return (
    <BarRows
      testId="cost-scene"
      data={{ "data-matrix": BIG.matrix, "data-dense": BIG.dense, "data-sparse": BIG.sparse }}
      scale={BIG.matrix * 1.12}
      front={3}
      first={1}
      every={5}
      label={`Κελιά ανά κόμβο για 4 ως ${BIG.v} κόμβους: πίνακας ${decimal(BIG.matrix)}, λίστα πυκνού γράφου ${decimal(BIG.dense)}, λίστα αραιού γράφου ${decimal(BIG.sparse)}.`}
      rows={[
        {
          caption: "ΠΙΝΑΚΑΣ",
          values: SPACE.map((c) => c.matrix),
          roleOf: () => "over",
          tip: `${decimal(BIG.matrix)} ανά κόμβο`,
          tipId: "matrix-chip",
        },
        {
          caption: "ΠΥΚΝΟΣ",
          values: SPACE.map((c) => c.dense),
          roleOf: () => "compare",
          tip: `${decimal(BIG.dense)} ανά κόμβο`,
          tipId: "dense-chip",
        },
        {
          caption: "ΑΡΑΙΟΣ",
          values: SPACE.map((c) => c.sparse),
          roleOf: () => "read",
          tip: `${decimal(BIG.sparse)} ανά κόμβο`,
          tipId: "sparse-chip",
        },
      ]}
    />
  );
}

export function RepWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, REP_STEPS.length);
  const def = REP_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => repCtx(step.index), [step.index]);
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
      label={`Διάγραμμα αναπαράστασης γράφου: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            {cost
              ? "Κόστος"
              : def.kind === "trap"
                ? "Παγίδα"
                : s.store === "matrix"
                  ? "Πίνακας γειτνίασης"
                  : "Λίστα γειτνίασης"}
          </div>
          <div className="text-text text-[13px] font-medium" data-testid="rep-toolbar">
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
          {def.kind === "trap" && (
            <li className="flex items-center gap-1.5">
              <span
                className="inline-block h-3 w-4 rounded-sm border-2 border-dashed border-[var(--viz-swap)]"
                aria-hidden
              />{" "}
              λείπει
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
      {cost ? <CostScene /> : <RepScene state={s} layout={LAYOUT} />}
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
        nextTitle={REP_STEPS[step.index + 1]?.title}
        finish={{
          label: "Συνέχεια: Αναλυτική θεωρία",
          href: "/learn/graph-representation/theory/",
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
        title={cost ? "Λίστα, πίνακας, λίστα ακμών" : "Πού βρισκόμαστε"}
        footer={cost ? "V κόμβοι, E ακμές." : "Από την πραγματική εκτέλεση."}
      >
        <div className="grid gap-2 text-[13px]" data-testid="rep-panel">
          {cost ? <CostTable /> : <RepPanel s={s} counters={counters} />}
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
          items={REP_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
