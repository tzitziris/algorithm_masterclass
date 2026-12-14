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
  COSTS,
  layoutOf,
  LCA_STEPS,
  lcaCtx,
  prefixOf,
  type LCAKind,
} from "@/content/visual/lowest-common-ancestor";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import type { LCAState } from "@/lib/algorithms/lowest-common-ancestor/lca";
import type { HighlightedSample } from "@/lib/code/types";
import { LCAScene } from "./LCAScene";

const LESSON = "lowest-common-ancestor";

/** steps that run on recursion */
const CALLS: LCAKind[] = ["report", "above", "missing", "safe"];
const LEGEND: { role: CubeRole; text: string; kinds: LCAKind[] }[] = [
  {
    role: "move",
    text: "p και q",
    kinds: ["problem", "first", "climb", "down", ...CALLS, "search"],
  },
  { role: "move", text: "p", kinds: ["ancestors"] },
  { role: "write", text: "τώρα", kinds: ["ancestors", "first", "down", ...CALLS, "search"] },
  { role: "read", text: "πρόγονος του p", kinds: ["ancestors", "first"] },
  { role: "moved", text: "πέρασαν", kinds: ["climb"] },
  { role: "moved", text: "περιμένει", kinds: CALLS },
  { role: "read", text: "βρήκε κάτι", kinds: ["report", "above", "safe"] },
  {
    role: "found",
    text: "απάντηση",
    kinds: ["first", "climb", "down", "report", "above", "search"],
  },
  { role: "over", text: "λάθος απάντηση", kinds: ["missing"] },
  { role: "over", text: "μία αναδρομή", kinds: ["cost"] },
  { role: "read", text: "δέντρο αναζήτησης", kinds: ["cost"] },
];

const TOOLBAR: Record<LCAKind, string> = {
  problem: "ποιος είναι ο χαμηλότερος κοινός πρόγονος;",
  ancestors: "από τον κόμβο ως τη ρίζα",
  first: "σύνολο προγόνων",
  climb: "δύο δείκτες που ανεβαίνουν",
  down: "από τη ρίζα προς τα κάτω",
  report: "μία αναδρομή",
  above: "p πρόγονος του q",
  missing: "q = Ω, που δεν υπάρχει",
  safe: "q = Ω, αναδρομή με μετρητή",
  search: "δυαδικό δέντρο αναζήτησης",
  cost: "γεμάτα δέντρα, ύψος 1 ως 7",
};

/** What the recorded counter means for each way. */
const COUNTS: Partial<Record<string, string>> = {
  cl: "Ανεβάσματα",
  fc: "Αναγνώσεις κόμβων",
  tp: "Αναγνώσεις κόμβων",
};

/** The question, what the run knows so far, and its answer. */
export function LCAPanel({ s, line, count }: { s: LCAState; line: string; count?: number }) {
  const prefix = prefixOf(line);
  const calls = prefix === "rc" || prefix === "sf";
  const show = (id: string) => (s.tree.nodes[id] ? id : `${id} (δεν υπάρχει)`);
  const rows: [string, string, string][] = [
    ["Η ερώτηση", s.q ? `p = ${show(s.p)}, q = ${show(s.q)}` : `p = ${s.p}`, "question"],
  ];
  if (s.at) rows.push(["Οι δείκτες", `p → ${s.at.p}, q → ${s.at.q}`, "pointers"]);
  if (s.ancestors) rows.push(["Πρόγονοι του p", s.ancestors.join(" ") || "–", "ancestors"]);
  if (calls) rows.push(["Ανοιχτές κλήσεις", s.path.join(" ") || "–", "calls"]);
  if (s.found !== undefined) rows.push(["Βρέθηκαν", `${s.found} από 2`, "found"]);
  if (count !== undefined)
    rows.push([COUNTS[prefix] ?? "Κόμβοι που διαβάστηκαν", String(count), "count"]);
  rows.push([
    "Κοινός πρόγονος",
    s.answer === undefined ? "–" : (s.answer ?? "null (δεν υπάρχει)"),
    "answer",
  ]);
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12.5px]">
      {rows.map(([name, value, id]) => (
        <div key={id} className="contents">
          <dt className="text-text-2">{name}</dt>
          <dd className="font-mono font-semibold" data-testid={`lca-${id}`}>
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function CostTable() {
  const rows = [
    ["Σύνολο προγόνων", "parent", "O(h)", "O(h)"],
    ["Ανεβαίνουν μαζί", "parent", "O(h)", "O(1)"],
    ["Μία αναδρομή", "τίποτα", "O(n)", "O(h)"],
    ["Δέντρο αναζήτησης", "σειρά τιμών", "O(h)", "O(1)"],
  ];
  return (
    <table className="w-full text-[12.5px]" data-testid="cost-table">
      <thead>
        <tr className="text-text-2 text-left">
          <th className="font-normal">τρόπος</th>
          <th className="font-normal">χρειάζεται</th>
          <th className="font-normal">χρόνος</th>
          <th className="font-normal">μνήμη</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, needs, time, memory]) => (
          <tr key={name}>
            <th className="text-left font-semibold">{name}</th>
            <td className="text-text-2">{needs}</td>
            <td className="font-mono">{time}</td>
            <td className="font-mono">{memory}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Nodes read for the two last leaves, in perfect trees of growing height. */
function CostScene() {
  const walk = COSTS.map((c) => c.walk);
  const search = COSTS.map((c) => c.search);
  const most = (xs: number[]) => Math.max(...xs);
  return (
    <BarRows
      testId="cost-scene"
      data={{ "data-walk": most(walk), "data-search": most(search) }}
      scale={most(walk) * 1.15}
      front={4}
      first={1}
      every={1}
      label={`Κόμβοι που διαβάζονται, για ύψος 1 ως ${COSTS.length}: ως ${most(walk)} με την αναδρομή, ως ${most(search)} σε δέντρο αναζήτησης.`}
      rows={[
        {
          caption: "ΑΝΑΔΡΟΜΗ",
          values: walk,
          roleOf: () => "over",
          tip: `${most(walk)} κόμβοι`,
          tipId: "walk-chip",
        },
        {
          caption: "ΑΝΑΖΗΤΗΣΗ",
          values: search,
          roleOf: () => "read",
          tip: `${most(search)} κόμβοι`,
          tipId: "search-chip",
        },
      ]}
    />
  );
}

export function LCAWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, LCA_STEPS.length);
  const def = LCA_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => lcaCtx(step.index), [step.index]);
  const view = def.view(ctx);
  const run = useMicroRun(ctx.micro.length, speed, `${step.index}`, 900);
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const s = micro?.state ?? ctx.idle;
  const line = micro?.line ?? ctx.line;
  const prefix = prefixOf(line);
  const message = micro?.message ?? ctx.note;
  const cost = def.kind === "cost";
  const count = def.line
    ? undefined
    : (micro ?? ctx).counters?.[prefix === "cl" ? "moves" : "looked"];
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
      label={`Διάγραμμα κοινού προγόνου: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            {cost ? "Κόστος" : "Κοινός πρόγονος"}
          </div>
          <div className="text-text text-[13px] font-medium">{TOOLBAR[def.kind]}</div>
        </div>
      }
      legend={
        <ul
          className="border-border bg-surface/90 text-text-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-2.5 py-1.5 text-[12px] backdrop-blur max-sm:hidden"
          aria-label="Υπόμνημα"
        >
          {LEGEND.filter((l) => l.kinds.includes(def.kind)).map((l) => {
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
      {cost ? <CostScene /> : <LCAScene state={s} layout={layoutOf(s)} />}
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
        nextTitle={LCA_STEPS[step.index + 1]?.title}
        finish={{
          label: "Συνέχεια: Αναλυτική θεωρία",
          href: "/learn/lowest-common-ancestor/theory/",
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
        title={cost ? "Τι χρειάζεται και τι κοστίζει" : "Πού βρισκόμαστε"}
        footer={cost ? "h = ύψος, n = πλήθος κόμβων." : "Από την πραγματική εκτέλεση."}
      >
        <div className="grid gap-2 text-[13px]" data-testid="lca-panel">
          {cost ? <CostTable /> : <LCAPanel s={s} line={line} count={count} />}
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
          items={LCA_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
