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
  prefixOf,
  roomFor,
  RUNS,
  thousands,
  TRIE_STEPS,
  trieCtx,
  type TrieKind,
} from "@/content/visual/tries";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { ALPHABET, childrenOf, writtenOut, type TrieState } from "@/lib/algorithms/tries/trie";
import type { HighlightedSample } from "@/lib/code/types";
import { TrieScene } from "./TrieScene";

const LESSON = "tries";

const FOLLOW: TrieKind[] = ["search", "prefix", "miss", "complete", "longest", "delete"];
const LEGEND: { role: CubeRole; text: string; kinds: TrieKind[] }[] = [
  { role: "write", text: "τώρα", kinds: ["letters", "shared", "inside", ...FOLLOW, "slots"] },
  { role: "moved", text: "δρόμος", kinds: ["shared", "inside", ...FOLLOW] },
  { role: "found", text: "νέος", kinds: ["letters", "shared", "inside"] },
  { role: "found", text: "βρέθηκε", kinds: ["search", "complete", "longest"] },
  { role: "read", text: "υποψήφια", kinds: ["longest"] },
  { role: "moved", text: "τον είδαμε", kinds: ["slots"] },
  { role: "found", text: "θέση με παιδί", kinds: ["slots"] },
  { role: "over", text: "χωρίς σημάδι", kinds: ["prefix"] },
  { role: "over", text: "HashSet", kinds: ["cost"] },
  { role: "read", text: "trie", kinds: ["cost"] },
];

const TOOLBAR: Record<TrieKind, string> = {
  letters: "εισαγωγή: ΝΕΟ",
  shared: "εισαγωγή: ΝΕΡΟ",
  inside: "εισαγωγή: ΝΕΟΣ",
  search: "contains(ΠΟΤΕ)",
  prefix: "contains(ΠΟΤ)",
  miss: "contains(ΝΟΤΑ)",
  complete: "λέξεις με πρόθεμα ΝΕ",
  longest: "ποια λέξη είναι στην αρχή του ΝΕΟΣΣΟΣ;",
  delete: "διαγραφή: ΝΕΡΟ",
  slots: "πίνακας παιδιών σε κάθε κόμβο",
  cost: `λέξεις με πρόθεμα ΚΑ, ως ${thousands(BIG.words)} λέξεις`,
};

/** The question, what the run knows so far, and what is stored. */
export function TriePanel({ s, line, count }: { s: TrieState; line: string; count: number }) {
  const prefix = prefixOf(line);
  const rows: [string, string, string][] = [];
  if (s.word) {
    rows.push([
      prefix === "ac" ? "Πρόθεμα" : prefix === "lp" ? "Κείμενο" : "Λέξη",
      s.word,
      "question",
    ]);
    if (prefix !== "ac") rows.push(["Γράμματα που βρέθηκαν", `${s.at} από ${s.word.length}`, "at"]);
  }
  if (s.slots !== undefined) {
    const kids = childrenOf(s, s.slots).length;
    rows.push(["Κόμβος", s.slots, "node"]);
    rows.push(["Γεμάτες θέσεις", `${kids} από ${ALPHABET.length}`, "slots"]);
  } else rows.push(["Κόμβοι που διαβάστηκαν", String(count), "count"]);
  if (prefix === "ac") rows.push(["Βγήκαν", s.out.join(" ") || "–", "out"]);
  if (prefix === "lp") rows.push(["Υποψήφια", s.best ?? "–", "best"]);
  if (prefix === "fd" || prefix === "lp")
    rows.push([
      "Απάντηση",
      s.answer === undefined ? "–" : s.answer === null ? "null" : String(s.answer),
      "answer",
    ]);
  rows.push(["Λέξεις", s.ends.join(" ") || "–", "words"]);
  rows.push(["Κόμβοι και γράμματα", `${s.nodes.length} για ${writtenOut(s)}`, "size"]);
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12.5px]">
      {rows.map(([name, value, id]) => (
        <div key={id} className="contents">
          <dt className="text-text-2">{name}</dt>
          <dd className="font-mono font-semibold" data-testid={`trie-${id}`}>
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function CostTable() {
  const rows = [
    ["Υπάρχει η λέξη;", "O(L)", "O(L) μέσος όρος"],
    ["Εισαγωγή, διαγραφή", "O(L)", "O(L) μέσος όρος"],
    ["Όλες με πρόθεμα", "O(πρόθεμα + υποδέντρο)", "O(n)"],
    ["Αλφαβητικά", "O(κόμβοι)", "θέλει ταξινόμηση"],
  ];
  return (
    <table className="w-full text-[12.5px]" data-testid="cost-table">
      <thead>
        <tr className="text-text-2 text-left">
          <th className="font-normal">πράξη</th>
          <th className="px-2 font-normal">trie</th>
          <th className="font-normal">hash table</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, trie, hash]) => (
          <tr key={name}>
            <th className="text-left font-semibold">{name}</th>
            <td className="px-2">{trie}</td>
            <td className="text-text-2">{hash}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Entries looked at for one prefix question, for growing dictionaries. */
function CostScene() {
  return (
    <BarRows
      testId="cost-scene"
      data={{ "data-set": BIG.set, "data-trie": BIG.trie }}
      scale={BIG.set * 1.15}
      front={4}
      first={1}
      every={5}
      label={`Ερώτηση προθέματος σε 100 ως ${thousands(BIG.words)} λέξεις: το HashSet κοιτάζει ως ${thousands(BIG.set)}, το trie ως ${BIG.trie}.`}
      rows={[
        {
          caption: "HASHSET",
          values: COSTS.map((c) => c.set),
          roleOf: () => "over",
          tip: `${thousands(BIG.set)} λέξεις`,
          tipId: "set-chip",
        },
        {
          caption: "TRIE",
          values: COSTS.map((c) => c.trie),
          roleOf: () => "read",
          tip: `${BIG.trie} κόμβοι`,
          tipId: "trie-chip",
        },
      ]}
    />
  );
}

export function TrieWorkspace({ code }: { code: HighlightedSample }) {
  const step = useLessonStep(LESSON, TRIE_STEPS.length);
  const def = TRIE_STEPS[step.index];
  const speed = useStudyState().prefs.speed;
  const ctx = useMemo(() => trieCtx(step.index), [step.index]);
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
      label={`Διάγραμμα trie: ${view.title}`}
      toolbar={
        <div className="border-border bg-surface/90 rounded-lg border px-3 py-1.5 backdrop-blur max-sm:hidden">
          <div className="text-muted text-[10.5px] font-semibold tracking-[0.08em] uppercase">
            {cost ? "Κόστος" : "Trie"}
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
      {cost ? (
        <CostScene />
      ) : (
        <TrieScene state={s} words={def.kind === "complete" ? roomFor(RUNS.complete) : undefined} />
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
        nextTitle={TRIE_STEPS[step.index + 1]?.title}
        finish={{
          label: "Συνέχεια: Αναλυτική θεωρία",
          href: "/learn/tries/theory/",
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
        title={cost ? "Trie ή hash table" : "Πού βρισκόμαστε"}
        footer={cost ? "L = μήκος λέξης, n = πλήθος λέξεων." : "Από την πραγματική εκτέλεση."}
      >
        <div className="grid gap-2 text-[13px]" data-testid="trie-panel">
          {cost ? <CostTable /> : <TriePanel s={s} line={line} count={count} />}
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
          items={TRIE_STEPS.map((x) => ({ title: x.title }))}
          index={step.index}
          onSelect={step.go}
        />
      }
    />
  );
}
