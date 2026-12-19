"use client";

import { useMemo, useState } from "react";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import {
  distances,
  parseGrid,
  ringLayout,
  ringSizes,
  routeOf,
  traceBfs,
  traceGrid,
  tracePath,
  wrongOf,
  type GridInput,
  type Mode,
} from "@/lib/algorithms/breadth-first-search/bfs";
import { parseGraph } from "@/lib/algorithms/graphs/graph";
import { MAZE } from "@/content/visual/breadth-first-search";
import { BfsPanel, GridPanel } from "./BfsWorkspace";
import { BfsScene } from "./BfsScene";
import { WaveGrid } from "./WaveGrid";

const chip =
  "border-border hover:bg-surface-2 aria-pressed:border-accent rounded-md border px-2 py-0.5 disabled:opacity-50";
const figure = "not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border";
const eyebrow = "text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase";
const group = (x: number) => Math.round(x).toLocaleString("el-GR");

const EXAMPLES: [string, string][] = [
  ["του μαθήματος", "A-B, A-C, B-D, B-E, C-F, E-F"],
  ["κύκλος", "A-B, B-C, C-D, D-E, E-F, F-A"],
  ["σκάλα", "A-B, A-C, B-D, C-D, D-E, D-F, E-G, F-G"],
  ["με κατεύθυνση", "A>B, A>C, B>D, B>E, C>F, F>E"],
  ["δύο κομμάτια", "A-B, B-C, C-A, D-E, E-F"],
  ["αστέρι", "A-B, A-C, A-D, A-E, A-F"],
];
type Version = Mode | "path";
const VERSIONS: [Version, string][] = [
  ["queue", "ουρά (BFS)"],
  ["path", "διαδρομή ως τον t"],
  ["stack", "στοίβα"],
  ["late", "αργό σημάδι"],
];

/** Your own graph: search it from any start, with a queue, a stack, or the late mark. */
export function BfsLab() {
  const [text, setText] = useState(EXAMPLES[0][1]);
  const [version, setVersion] = useState<Version>("queue");
  const [start, setStart] = useState("A");
  const [second, setSecond] = useState("");
  const [goal, setGoal] = useState("F");
  const speed = useStudyState().prefs.speed;
  const parsed = useMemo(() => parseGraph(text), [text]);
  const graph = parsed.ok && parsed.graph.nodes.length ? parsed.graph : undefined;
  const nodes = useMemo(() => graph?.nodes ?? [], [graph]);
  const s = nodes.includes(start) ? start : nodes[0];
  const s2 = version === "queue" && nodes.includes(second) && second !== s ? second : undefined;
  const t = nodes.includes(goal) ? goal : nodes.at(-1);
  const run = useMemo(() => {
    if (!graph || !s || !t) return undefined;
    if (version === "path") return tracePath(traceBfs(graph, [s]).after, t);
    return traceBfs(graph, s2 ? [s, s2] : [s], version);
  }, [graph, s, s2, t, version]);
  const starts = useMemo(() => (s2 ? [s, s2] : s ? [s] : []), [s, s2]);
  const layout = useMemo(() => (graph ? ringLayout(graph, starts) : {}), [graph, starts]);
  const trace = run?.trace ?? [];
  const places = Math.max(nodes.length, ...trace.map((x) => x.state.queue.length));
  const m = useMicroRun(trace.length, speed, `${text}|${version}|${s}|${s2}|${t}`, 700);
  const frame = trace[m.started ? m.index : trace.length - 1];

  const verdict = () => {
    if (!parsed.ok) return parsed.error;
    if (!graph || !run) return "Γράψε τουλάχιστον μία ακμή.";
    const real = distances(graph, starts);
    const far = Math.max(...Object.values(real));
    const lost = nodes.filter((n) => real[n] === undefined);
    const base = `Από ${starts.join(" και ")}: ${nodes.length - lost.length} από ${nodes.length} κόμβους, ο πιο μακρινός σε απόσταση ${far}.`;
    const entries = trace.at(-1)?.counters?.enqueued ?? 0;
    if (version === "path") {
      const route = routeOf(run.after);
      return route.length
        ? `${base} Διαδρομή: ${route.join(" → ")}.`
        : `${base} Ο ${t} δεν βρίσκεται από τον ${s}.`;
    }
    if (version === "late")
      return `${base} Είσοδοι στην ουρά: ${entries}, ενώ με σημάδι στην είσοδο ${nodes.length - lost.length}.`;
    if (version === "stack") {
      const w = wrongOf(run.after);
      return `${base} Η στοίβα έγραψε ${w.length ? `λάθος απόσταση σε: ${w.map((x) => `${x.node} (${x.got} αντί για ${x.want})`).join(", ")}.` : "σωστές αποστάσεις, αυτή τη φορά."}`;
    }
    return `${base} Είσοδοι στην ουρά: ${entries}.`;
  };
  const picker = (
    label: string,
    value: string | undefined,
    set: (x: string) => void,
    none?: string,
  ) => (
    <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
      <span className="text-muted">{label}</span>
      {none && (
        <button type="button" className={chip} aria-pressed={!value} onClick={() => set("")}>
          {none}
        </button>
      )}
      {nodes.map((n) => (
        <button
          key={n}
          type="button"
          className={`${chip} font-mono`}
          aria-pressed={value === n}
          aria-label={`${label} ${n}`}
          disabled={Boolean(none) && n === s}
          onClick={() => set(n)}
        >
          {n}
        </button>
      ))}
    </div>
  );

  return (
    <figure className={figure} data-testid="bfs-lab">
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className={eyebrow}>Εργαστήριο: ο δικός σου γράφος</span>
        <p className="text-text-2 text-[13px]">
          Γράψε ακμές (<code>A-B</code>, ή <code>A&gt;B</code> με κατεύθυνση) και διάλεξε αφετηρία.
          Οι κόμβοι στήνονται μόνοι τους σε στήλες, μία για κάθε απόσταση.
        </p>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label="Ακμές"
            aria-invalid={!parsed.ok}
            className="border-border bg-surface-2 w-80 max-w-full rounded-md border px-2 py-0.5 font-mono"
            data-testid="bfs-input"
          />
          {EXAMPLES.map(([name, edges]) => (
            <button key={name} type="button" className={chip} onClick={() => setText(edges)}>
              {name}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <span className="text-muted">Εκδοχή:</span>
          {VERSIONS.map(([k, name]) => (
            <button
              key={k}
              type="button"
              className={chip}
              aria-pressed={version === k}
              onClick={() => setVersion(k)}
            >
              {name}
            </button>
          ))}
        </div>
        {graph && picker("αφετηρία", s, setStart)}
        {graph && version === "queue" && picker("δεύτερη αφετηρία", s2, setSecond, "καμία")}
        {graph && version === "path" && picker("στόχος t", t, setGoal)}
        <p className="text-muted text-[12.5px]" data-testid="bfs-verdict">
          {verdict()}
        </p>
      </figcaption>
      <div className="stage-grid relative h-[540px] max-sm:h-[420px]">
        {frame && (
          <BfsScene testId="bfs-lab-scene" state={frame.state} layout={layout} places={places} />
        )}
        {trace.length > 0 && (
          <div className="absolute right-3 bottom-3">
            <RunControls
              started={m.started}
              playing={m.playing}
              index={m.index}
              length={m.length}
              speed={speed}
              onToggle={m.toggle}
              onPrev={m.prev}
              onNext={m.next}
            />
          </div>
        )}
      </div>
      <div className="border-border text-text-2 grid gap-3 border-t p-4 text-[13.5px] sm:grid-cols-2">
        <p aria-live="polite" data-testid="lab-message">
          <RichText text={frame?.message ?? "Γράψε ακμές για να ξεκινήσεις."} />
        </p>
        {frame && <BfsPanel s={frame.state} counters={frame.counters ?? {}} />}
      </div>
    </figure>
  );
}

const MAPS: [string, string[]][] = [
  ["του μαθήματος", MAZE],
  [
    "ανοιχτό",
    [
      "..........",
      "..........",
      "..........",
      "S........T",
      "..........",
      "..........",
      "..........",
      "..........",
    ],
  ],
  [
    "φίδι",
    [
      "S.........",
      "#########.",
      "..........",
      ".#########",
      "..........",
      "#########.",
      "..........",
      "T#########",
    ],
  ],
  [
    "κλειστός στόχος",
    [
      "..........",
      "......###.",
      "S.....#T#.",
      "......###.",
      "..........",
      "..........",
      "..........",
      "..........",
    ],
  ],
];
type Tool = "wall" | "start" | "target";

/** A grid to draw on: walls, one or more starts, a target. */
export function GridLab() {
  const [grid, setGrid] = useState<GridInput>(() => parseGrid(MAZE));
  const [tool, setTool] = useState<Tool>("wall");
  const speed = useStudyState().prefs.speed;
  const run = useMemo(() => traceGrid(grid), [grid]);
  const key = `${[...grid.walls].join()}|${grid.starts.join()}|${grid.target}`;
  const m = useMicroRun(run.trace.length, speed, key, 420);
  const frame = run.trace[m.started ? m.index : run.trace.length - 1];

  const onCell = (id: number) => {
    const walls = new Set(grid.walls);
    let { starts, target } = grid;
    if (tool === "wall") {
      if (starts.includes(id) || target === id) return;
      if (!walls.delete(id)) walls.add(id);
    } else {
      walls.delete(id);
      if (tool === "target") {
        if (starts.includes(id)) return;
        target = target === id ? undefined : id;
      } else {
        if (target === id) return;
        if (!starts.includes(id)) starts = [...starts, id];
        else if (starts.length > 1) starts = starts.filter((x) => x !== id);
      }
    }
    setGrid({ ...grid, walls, starts, target });
  };

  return (
    <figure className={figure} data-testid="grid-lab">
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className={eyebrow}>Εργαστήριο: κύμα σε πλέγμα</span>
        <p className="text-text-2 text-[13px]">
          Πάτα κελιά για να βάλεις ή να βγάλεις τείχη. Με «αφετηρία» προσθέτεις κι άλλα S: όλα
          ξεκινούν μαζί. Χωρίς στόχο το κύμα απλώνεται παντού.
        </p>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <span className="text-muted">Πάτημα βάζει:</span>
          {(
            [
              ["wall", "τείχος"],
              ["start", "αφετηρία S"],
              ["target", "στόχο T"],
            ] as const
          ).map(([k, name]) => (
            <button
              key={k}
              type="button"
              className={chip}
              aria-pressed={tool === k}
              onClick={() => setTool(k)}
            >
              {name}
            </button>
          ))}
          <span className="text-muted ml-2">Χάρτης:</span>
          {MAPS.map(([name, lines]) => (
            <button
              key={name}
              type="button"
              className={chip}
              onClick={() => setGrid(parseGrid(lines))}
            >
              {name}
            </button>
          ))}
          <button
            type="button"
            className={chip}
            disabled={grid.target === undefined}
            onClick={() => setGrid({ ...grid, target: undefined })}
          >
            χωρίς στόχο
          </button>
        </div>
      </figcaption>
      <div className="stage-grid relative h-[520px] max-sm:h-[380px]">
        <WaveGrid testId="grid-lab-scene" state={frame.state} onCell={onCell} />
        <div className="absolute right-3 bottom-3">
          <RunControls
            started={m.started}
            playing={m.playing}
            index={m.index}
            length={m.length}
            speed={speed}
            onToggle={m.toggle}
            onPrev={m.prev}
            onNext={m.next}
          />
        </div>
      </div>
      <div className="border-border text-text-2 grid gap-3 border-t p-4 text-[13.5px] sm:grid-cols-2">
        <p aria-live="polite" data-testid="grid-message">
          <RichText text={frame.message} />
        </p>
        <GridPanel s={frame.state} counters={frame.counters ?? {}} />
      </div>
    </figure>
  );
}

const SIZES = [100, 1000, 10_000, 100_000, 1_000_000];
const DEGREES = [2, 4, 10, 50];

/** How many rings a big random graph has, and how many nodes fall in each. */
export function RingsLab() {
  const [v, setV] = useState(10_000);
  const [k, setK] = useState(10);
  // a million nodes with 50 neighbours each would need 50 million entries
  const heavy = v * k > 10_000_000;
  const res = useMemo(() => (heavy ? undefined : ringSizes(v, k)), [heavy, v, k]);
  const most = res ? Math.max(...res.rings) : 1;
  return (
    <figure className={figure} data-testid="rings-lab">
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className={eyebrow}>Εργαστήριο: πόσοι δακτύλιοι;</span>
        <p className="text-text-2 text-[13px]">
          Ένας τυχαίος γράφος χωρίς κατεύθυνση. Ο BFS ξεκινά από τον κόμβο 0 και μετρά πόσοι κόμβοι
          βρίσκονται σε κάθε απόσταση.
        </p>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <span className="text-muted">Κόμβοι:</span>
          {SIZES.map((n) => (
            <button
              key={n}
              type="button"
              className={chip}
              aria-pressed={v === n}
              onClick={() => setV(n)}
            >
              {group(n)}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <span className="text-muted">Γείτονες ανά κόμβο, κατά μέσο όρο:</span>
          {DEGREES.map((n) => (
            <button
              key={n}
              type="button"
              className={chip}
              aria-pressed={k === n}
              onClick={() => setK(n)}
            >
              {n}
            </button>
          ))}
        </div>
      </figcaption>
      <div className="p-4">
        {res ? (
          <>
            <p className="text-text-2 mb-3 text-[13.5px]" data-testid="rings-verdict">
              {group(res.e)} ακμές. Βρέθηκαν {group(res.reached)} από {group(v)} κόμβους
              {res.reached < v ? " (οι υπόλοιποι δεν συνδέονται με τον 0)" : ""}, σε{" "}
              {res.rings.length} δακτυλίους, με {group(res.reads)} αναγνώσεις γειτόνων.
            </p>
            <ol
              className="grid max-h-[420px] gap-1 overflow-y-auto text-[12.5px]"
              data-testid="rings-list"
            >
              {res.rings.map((size, d) => (
                <li key={d} className="grid grid-cols-[92px_1fr_84px] items-center gap-2">
                  <span className="text-text-2">απόσταση {d}</span>
                  <span className="bg-surface-2 block h-3.5 rounded-sm">
                    <span
                      className="block h-full rounded-sm bg-[var(--viz-active)]"
                      style={{ width: `${Math.max((size / most) * 100, 0.4)}%` }}
                    />
                  </span>
                  <span className="text-right font-mono">{group(size)}</span>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <p className="text-text-2 text-[13.5px]" data-testid="rings-verdict">
            {group(v)} κόμβοι με {k} γείτονες θέλουν {group(v * k)} εγγραφές: πολύ για τον browser.
            Διάλεξε λιγότερους γείτονες ή κόμβους.
          </p>
        )}
      </div>
    </figure>
  );
}
