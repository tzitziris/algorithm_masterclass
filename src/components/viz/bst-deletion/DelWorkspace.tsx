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
  dec,
  DEL_STEPS,
  delCtx,
  MANY,
  prefixOf,
  START,
  type DelKind,
} from "@/content/visual/bst-deletion";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { childCount, valuesOf, type DelState } from "@/lib/algorithms/bst-deletion/deletion";
import type { HighlightedSample } from "@/lib/code/types";
import { DelScene } from "./DelScene";

const LESSON = "bst-deletion";

const DELETES: DelKind[] = ["leaf", "one", "swap", "near", "prev"];
const LEGEND: { role: CubeRole; text: string; kinds: DelKind[] }[] = [
  { role: "read", text: "κανένα παιδί", kinds: ["cases"] },
  { role: "compare", text: "ένα παιδί", kinds: ["cases"] },
  { role: "move", text: "δύο παιδιά", kinds: ["cases"] },
  {
    role: "write",
    text: "τώρα",
    kinds: ["cases", "leaf", "one", "heir", "swap", "near", "prev", "mark"],
  },
  { role: "moved", text: "δρόμος", kinds: ["cut", "heir", ...DELETES, "mark"] },
  {
    role: "over",
    text: "να φύγει",
    kinds: ["leaf", "one", "heir", "swap", "near", "prev", "root"],
  },
  { role: "over", text: "χάθηκαν", kinds: ["cut"] },
  { role: "read", text: "αντικαταστάτης", kinds: ["heir", "near", "prev"] },
  { role: "found", text: "άλλαξε", kinds: ["one", "swap", "near", "prev", "root"] },
  { role: "found", text: "υπάρχει", kinds: ["mark"] },
  { role: "over", text: "σημαδεμένο", kinds: ["mark"] },
  { role: "over", text: "με σημάδι", kinds: ["cost"] },
  { role: "read", text: "με αφαίρεση", kinds: ["cost"] },
  { role: "write", text: `μετά από ${MANY} διαγραφές`, kinds: ["cost"] },
];

const TOOLBAR: Record<DelKind, string> = {
  cut: "το 20, με έναν δείκτη σε null",
  cases: "πόσα παιδιά έχει κάθε κόμβος",
  leaf: "διαγραφή του 9",
  one: "διαγραφή του 58",
  heir: "διαγραφή του 44: αντικαταστάτης",
  swap: "διαγραφή του 44: αντιγραφή",
  near: "διαγραφή του 71",
  prev: "διαγραφή του 44, από αριστερά",
  root: "διαγραφή της ρίζας",
  mark: "το 44 με σημάδι",
  cost: `${START} τιμές, κόμβοι ανά αναζήτηση`,
};
const CASES = ["κανένα παιδί", "ένα παιδί", "δύο παιδιά"];

/** The question, what the run knows so far, and what is left in the tree. */
export function DelPanel({ s, line, count }: { s: DelState; line: string; count: number }) {
  const prefix = prefixOf(line);
  const rows: [string, string, string][] = [];
  if (s.asked !== undefined) rows.push(["Αναζήτηση", String(s.asked), "question"]);
  else if (s.x !== undefined) rows.push(["Διαγραφή", String(s.x), "question"]);
  if (prefix === "cs")
    CASES.forEach((name, k) =>
      rows.push([
        name[0].toUpperCase() + name.slice(1),
        Object.keys(s.counts)
          .filter((id) => s.counts[id] === k)
          .join(" ") || "–",
        `case-${k}`,
      ]),
    );
  if ((prefix === "de" || prefix === "pd") && s.x !== undefined) {
    const id = String(s.x);
    rows.push([
      "Περίπτωση",
      s.base.nodes[id] ? CASES[childCount(s.base, id)] : "δεν υπάρχει",
      "case",
    ]);
    if (s.base.nodes[id] && childCount(s.base, id) === 2)
      rows.push([
        "Αντικαταστάτης",
        (s.heir && s.tree.nodes[s.heir]?.value) ??
          (s.filled && s.tree.nodes[s.filled]?.value) ??
          "–",
        "heir",
      ]);
  }
  if (s.lost.length) rows.push(["Χάθηκαν", s.lost.join(" "), "lost"]);
  if (s.handle !== undefined)
    rows.push(["Η root δείχνει", s.handle === null ? "null" : `στο ${s.handle}`, "handle"]);
  if (s.ignored !== undefined) rows.push(["Αγνοήθηκε", String(s.ignored), "ignored"]);
  if (s.dead.length) rows.push(["Σημαδεμένοι", s.dead.join(" "), "dead"]);
  if (s.asked !== undefined)
    rows.push(["Απάντηση", s.answer === undefined ? "–" : String(s.answer), "answer"]);
  if (prefix !== "ct" && prefix !== "rt")
    rows.push(["Κόμβοι που διαβάστηκαν", String(count), "count"]);
  if (prefix !== "cs") rows.push(["Στο δέντρο", valuesOf(s.tree).join(" ") || "–", "values"]);
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12.5px]">
      {rows.map(([name, value, id]) => (
        <div key={id} className="contents">
          <dt className="text-text-2">{name}</dt>
          <dd className="font-mono font-semibold" data-testid={`del-${id}`}>
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function CostTable() {
  const rows = [
    ["Φύλλο, ένα παιδί", "O(h)", "αλλάζει ένας δείκτης"],
    ["Δύο παιδιά", "O(h)", "μία τιμή, ένας δείκτης"],
    ["Με σημάδι", "O(h)", "τίποτα, το δέντρο δεν μικραίνει"],
  ];
  return (
    <table className="w-full text-[12.5px]" data-testid="cost-table">
      <thead>
        <tr className="text-text-2 text-left">
          <th className="font-normal">διαγραφή</th>
          <th className="px-3 font-normal">χρόνος</th>
          <th className="font-normal">τι αλλάζει</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, time, change]) => (
          <tr key={name}>
            <th className="text-left font-semibold">{name}</th>
            <td className="px-3 font-mono">{time}</td>
            <td className="text-text-2">{change}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Average reads per search while values leave, with marks and with removal. */
function CostScene() {
  const { removed, marked } = COSTS;
  return (
    <BarRows
      testId="cost-scene"
      data={{ "data-removed": dec(removed[MANY]), "data-marked": dec(marked[MANY]) }}
      scale={Math.max(...marked) * 1.15}
      front={6.4}
      every={5}
      label={`Κόμβοι που διαβάζει μια αναζήτηση κατά μέσο όρο, μετά από 0 ως ${START - 1} διαγραφές. Μετά από ${MANY}: ${dec(marked[MANY])} με σημάδι, ${dec(removed[MANY])} με αφαίρεση.`}
      rows={[
        { caption: "ΣΗΜΑΔΙ", values: marked, roleOf: (k) => (k === MANY ? "write" : "over") },
        { caption: "ΑΦΑΙΡΕΣΗ", values: removed, roleOf: (k) => (k === MANY ? "write" : "read") },
      ]}
    />
  );
}

export function DelWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, DEL_STEPS.length);
  const def = DEL_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => delCtx(step.index), [step.index]);
  const view = def.view(ctx);
  const run = useMicroRun(ctx.micro.length, speed, `${step.index}`, 900);
  const micro = run.started ? ctx.micro[run.index] : undefined;
  const s = micro?.state ?? ctx.idle;
  const line = micro?.line ?? ctx.line;
  const prefix = prefixOf(line);
  const message = micro?.message ?? ctx.note;
  const cost = def.kind === "cost";
  const count = (micro ?? ctx).counters?.looked ?? 0;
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
      label={`Διάγραμμα διαγραφής: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            {cost ? "Κόστος" : "Διαγραφή"}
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
      {cost ? <CostScene /> : <DelScene state={s} />}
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
        nextTitle={DEL_STEPS[step.index + 1]?.title}
        finish={{
          label: "Συνέχεια: Αναλυτική θεωρία",
          href: "/learn/bst-deletion/theory/",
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
        title={cost ? "Τι κοστίζει κάθε πράξη" : "Πού βρισκόμαστε"}
        footer={cost ? "h = ύψος του δέντρου." : "Από την πραγματική εκτέλεση."}
      >
        <div className="grid gap-2 text-[13px]" data-testid="del-panel">
          {cost ? <CostTable /> : <DelPanel s={s} line={line} count={count} />}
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
          items={DEL_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
