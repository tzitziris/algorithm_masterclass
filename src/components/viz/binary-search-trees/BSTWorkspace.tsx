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
  BST_STEPS,
  bstCtx,
  COSTS,
  dec,
  FOUND,
  NEAR,
  NEW,
  prefixOf,
  RANGE,
  size as sizeOf,
  type BSTKind,
} from "@/content/visual/binary-search-trees";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { boundsText, type BSTState } from "@/lib/algorithms/binary-search-trees/bst";
import type { HighlightedSample } from "@/lib/code/types";
import { BSTScene } from "./BSTScene";

const LESSON = "binary-search-trees";

const LEGEND: { role: CubeRole; text: string; kinds: BSTKind[] }[] = [
  {
    role: "write",
    text: "τώρα",
    kinds: ["rule", "search", "miss", "insert", "sorted", "floor", "range", "naive", "bounds"],
  },
  { role: "read", text: "μικρότερα", kinds: ["rule"] },
  { role: "move", text: "μεγαλύτερα", kinds: ["rule"] },
  { role: "moved", text: "διαβάστηκαν", kinds: ["search", "miss", "insert", "floor", "range"] },
  { role: "moved", text: "περιμένουν", kinds: ["sorted"] },
  { role: "moved", text: "δρόμος της τελευταίας", kinds: ["order"] },
  { role: "read", text: "υποψήφιος", kinds: ["floor"] },
  { role: "found", text: "απάντηση", kinds: ["search", "floor"] },
  { role: "found", text: "νέος κόμβος", kinds: ["insert", "order"] },
  { role: "found", text: "βγήκε", kinds: ["sorted", "range"] },
  { role: "found", text: "πέρασε τον έλεγχο", kinds: ["naive", "bounds"] },
  { role: "over", text: "λάθος θέση", kinds: ["naive", "bounds"] },
  { role: "over", text: "ταξινομημένη άφιξη", kinds: ["cost"] },
  { role: "read", text: "τυχαία άφιξη", kinds: ["cost"] },
];

const TOOLBAR: Record<BSTKind, string> = {
  rule: "ο κανόνας σε κάθε κόμβο",
  search: `αναζήτηση του ${FOUND}`,
  miss: `αναζήτηση του ${NEW}, που δεν υπάρχει`,
  insert: `εισαγωγή του ${NEW}`,
  sorted: "διάσχιση in-order",
  floor: `floor(${NEAR})`,
  range: `τιμές από ${RANGE[0]} ως ${RANGE[1]}`,
  naive: "έλεγχος μόνο των παιδιών",
  bounds: "έλεγχος με όρια",
  order: "εισαγωγή σε ταξινομημένη σειρά",
  cost: `1 ως ${BIG.n} τιμές, κόμβοι ανά αναζήτηση`,
};

/** The question, what the run knows so far, and its answer. */
export function BSTPanel({ s, line, count }: { s: BSTState; line: string; count: number }) {
  const prefix = prefixOf(line);
  const left = sizeOf(s.tree) - s.path.length - s.off.length;
  const rows: [string, string, string][] = [];
  if (s.x !== undefined)
    rows.push(["Η τιμή", prefix === "fl" ? `floor(${s.x})` : String(s.x), "question"]);
  if (s.range) rows.push(["Το διάστημα", `από ${s.range[0]} ως ${s.range[1]}`, "question"]);
  if (prefix === "rl") {
    rows.push(["Ο κόμβος", s.current ?? "–", "node"]);
    rows.push(["Αριστερά του", s.smaller.join(" ") || "–", "smaller"]);
    rows.push(["Δεξιά του", s.bigger.join(" ") || "–", "bigger"]);
  } else rows.push(["Κόμβοι που διαβάστηκαν", String(count), "count"]);
  if (prefix === "se") {
    rows.push(["Αποκλείστηκαν", s.off.join(" ") || "–", "off"]);
    if (s.answer === undefined) rows.push(["Μένουν", String(left), "left"]);
  }
  if (prefix === "fl") rows.push(["Υποψήφιος", s.best ?? "–", "best"]);
  if (prefix === "io" || prefix === "rg") rows.push(["Βγήκαν", s.out.join(" ") || "–", "out"]);
  if (prefix === "vb")
    rows.push(["Όρια της θέσης", s.bounds ? boundsText(s.bounds) : "–", "bounds"]);
  if (prefix === "nv" || prefix === "vb")
    rows.push(["Απάντηση", s.verdict === undefined ? "–" : String(s.verdict), "answer"]);
  if (prefix === "se" || prefix === "fl")
    rows.push(["Απάντηση", s.answer === undefined ? "–" : (s.answer ?? "null"), "answer"]);
  if (prefix === "in" || prefix === "bd")
    rows.push(["Τιμές στο δέντρο", String(sizeOf(s.tree)), "size"]);
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12.5px]">
      {rows.map(([name, value, id]) => (
        <div key={id} className="contents">
          <dt className="text-text-2">{name}</dt>
          <dd className="font-mono font-semibold" data-testid={`bst-${id}`}>
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function CostTable() {
  const rows = [
    ["Αναζήτηση, floor", "O(log n)", "O(n)"],
    ["Εισαγωγή", "O(log n)", "O(n)"],
    ["Διάστημα, k τιμές", "O(log n + k)", "O(n)"],
    ["Όλες σε σειρά", "O(n)", "O(n)"],
  ];
  return (
    <table className="w-full text-[12.5px]" data-testid="cost-table">
      <thead>
        <tr className="text-text-2 text-left">
          <th className="font-normal">πράξη</th>
          <th className="font-normal">κοντό δέντρο</th>
          <th className="font-normal">αλυσίδα</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, good, bad]) => (
          <tr key={name}>
            <th className="text-left font-semibold">{name}</th>
            <td className="font-mono">{good}</td>
            <td className="font-mono">{bad}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Average reads per search, for growing numbers of values. */
function CostScene() {
  return (
    <BarRows
      testId="cost-scene"
      data={{ "data-sorted": dec(BIG.sorted), "data-random": dec(BIG.random) }}
      scale={BIG.sorted * 1.15}
      front={4}
      first={1}
      every={5}
      label={`Κόμβοι που διαβάζει μια αναζήτηση κατά μέσο όρο, για 1 ως ${BIG.n} τιμές: ως ${dec(BIG.sorted)} αν ήρθαν ταξινομημένες, περίπου ${dec(BIG.random)} αν ήρθαν τυχαία.`}
      rows={[
        {
          caption: "ΣΕ ΣΕΙΡΑ",
          values: COSTS.map((c) => c.sorted),
          roleOf: () => "over",
          tip: `${dec(BIG.sorted)} κόμβοι`,
          tipId: "sorted-chip",
        },
        {
          caption: "ΤΥΧΑΙΑ",
          values: COSTS.map((c) => c.random),
          roleOf: () => "read",
          tip: `${dec(BIG.random)} κόμβοι`,
          tipId: "random-chip",
        },
      ]}
    />
  );
}

export function BSTWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, BST_STEPS.length);
  const def = BST_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => bstCtx(step.index), [step.index]);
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
      label={`Διάγραμμα δέντρου αναζήτησης: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            {cost ? "Κόστος" : "Δέντρο αναζήτησης"}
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
      {cost ? <CostScene /> : <BSTScene state={s} />}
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
        nextTitle={BST_STEPS[step.index + 1]?.title}
        finish={{
          label: "Συνέχεια: Αναλυτική θεωρία",
          href: "/learn/binary-search-trees/theory/",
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
        footer={
          cost
            ? "Κάθε πράξη, εκτός από την τελευταία, ακολουθεί το ύψος."
            : "Από την πραγματική εκτέλεση."
        }
      >
        <div className="grid gap-2 text-[13px]" data-testid="bst-panel">
          {cost ? <CostTable /> : <BSTPanel s={s} line={line} count={count} />}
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
          items={BST_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
