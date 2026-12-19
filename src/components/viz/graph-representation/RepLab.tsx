"use client";

import { useMemo, useState } from "react";
import { RichText } from "@/components/ui/RichText";
import { RunControls } from "@/components/workspace/RunControls";
import { LAYOUT, NODES } from "@/content/visual/graph-representation";
import { useMicroRun } from "@/hooks/useMicroRun";
import { useStudyState } from "@/hooks/useStudyState";
import { cellsOf, parseGraph, readsOf, zigzagLayout } from "@/lib/algorithms/graphs/graph";
import {
  cellsFor,
  scanCosts,
  storedState,
  traceCheapest,
  traceHasEdgeList,
  traceHasEdgeMatrix,
  traceNeighbours,
  traceRow,
  type Store,
} from "@/lib/algorithms/graph-representation/represent";
import { RepPanel } from "./RepWorkspace";
import { RepScene } from "./RepScene";

const chip =
  "border-border hover:bg-surface-2 aria-pressed:border-accent rounded-md border px-2 py-0.5 disabled:opacity-50";
const EXAMPLES: [string, string][] = [
  ["του μαθήματος", "A-B, A-C, B-D, B-E, C-F, E-F"],
  ["με κατεύθυνση", "A>B, A>C, B>D, B>E, C>F, F>E"],
  ["με βάρη", "A-B:4, A-C:2, B-D:5, B-E:3, C-F:6, E-F:1"],
  ["αστέρι", "A-B, A-C, A-D, A-E, A-F"],
  ["πλήρης", "A-B, A-C, A-D, A-E, B-C, B-D, B-E, C-D, C-E, D-E"],
  ["αλυσίδα", "A-B, B-C, C-D, D-E, E-F, F-G"],
];
type Op = "neighbours" | "has" | "cheapest";

/** Your own graph, in a list or a matrix: list a node's neighbours, or ask about one edge. */
export function GraphLab() {
  const [text, setText] = useState(EXAMPLES[0][1]);
  const [store, setStore] = useState<Store>("list");
  const [op, setOp] = useState<Op>("neighbours");
  const [u, setU] = useState("B");
  const [v, setV] = useState("C");
  const speed = useStudyState().prefs.speed;
  const parsed = useMemo(() => parseGraph(text), [text]);
  const graph = parsed.ok ? parsed.graph : undefined;
  const weighted = parsed.ok && parsed.weighted;
  const nodes = useMemo(() => graph?.nodes ?? [], [graph]);
  const from = nodes.includes(u) ? u : nodes[0];
  const to = nodes.includes(v) && v !== from ? v : nodes.find((n) => n !== from);
  const kind: Op = op === "cheapest" && !weighted ? "neighbours" : op;
  const run = useMemo(() => {
    if (!graph || !from) return undefined;
    const s = storedState(graph, kind === "cheapest" ? "list" : store, { weighted });
    if (kind === "cheapest") return traceCheapest(s, from);
    if (kind === "has" && to)
      return store === "list" ? traceHasEdgeList(s, from, to) : traceHasEdgeMatrix(s, [[from, to]]);
    return store === "list" ? traceNeighbours(s, from) : traceRow(s, from);
  }, [graph, weighted, store, kind, from, to]);
  const layout = useMemo(
    () =>
      nodes.length === NODES.length && nodes.every((n, i) => n === NODES[i])
        ? LAYOUT
        : zigzagLayout(nodes),
    [nodes],
  );
  const trace = run?.trace ?? [];
  const m = useMicroRun(trace.length, speed, `${text}|${store}|${kind}|${from}|${to}`, 600);
  const frame = trace[m.started ? m.index : trace.length - 1];
  const cells = graph ? cellsOf(graph) : undefined;
  const reads = graph && from && to ? readsOf(graph, from, to) : undefined;

  const picker = (
    label: string,
    value: string | undefined,
    set: (x: string) => void,
    not?: string,
  ) => (
    <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
      <span className="text-muted">{label}</span>
      {nodes.map((n) => (
        <button
          key={n}
          type="button"
          className={`${chip} font-mono`}
          aria-pressed={value === n}
          disabled={n === not}
          onClick={() => set(n)}
        >
          {n}
        </button>
      ))}
    </div>
  );

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="graph-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο: ο δικός σου γράφος
        </span>
        <p className="text-text-2 text-[13px]">
          Γράψε τις ακμές: <code>A-B</code> χωρίς κατεύθυνση, <code>A&gt;B</code> με κατεύθυνση,{" "}
          <code>A-B:4</code> με βάρος. Διάλεξε πού αποθηκεύεται και τι ρωτάς, και δες πόσα κελιά
          διαβάζει ο κώδικας.
        </p>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label="Ακμές"
            aria-invalid={!parsed.ok}
            className="border-border bg-surface-2 w-80 max-w-full rounded-md border px-2 py-0.5 font-mono"
            data-testid="graph-input"
          />
          {EXAMPLES.map(([name, edges]) => (
            <button key={name} type="button" className={chip} onClick={() => setText(edges)}>
              {name}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <span className="text-muted">Αποθήκευση:</span>
          {(
            [
              ["list", "λίστα γειτνίασης"],
              ["matrix", "πίνακας γειτνίασης"],
            ] as const
          ).map(([k, name]) => (
            <button
              key={k}
              type="button"
              className={chip}
              aria-pressed={store === k}
              disabled={kind === "cheapest" && k === "matrix"}
              onClick={() => setStore(k)}
            >
              {name}
            </button>
          ))}
          <span className="text-muted ml-2">Ερώτηση:</span>
          {(
            [
              ["neighbours", "γείτονες του u"],
              ["has", "υπάρχει u–v;"],
              ["cheapest", "φθηνότερη ακμή του u"],
            ] as const
          ).map(([k, name]) => (
            <button
              key={k}
              type="button"
              className={chip}
              aria-pressed={kind === k}
              disabled={k === "cheapest" && !weighted}
              onClick={() => setOp(k)}
            >
              {name}
            </button>
          ))}
        </div>
        {graph && picker("u =", from, setU)}
        {graph && kind === "has" && picker("v =", to, setV, from)}
        <p className="text-muted text-[12.5px]" data-testid="graph-verdict">
          {!parsed.ok
            ? parsed.error
            : `${nodes.length} κόμβοι, ${graph!.edges.length} ακμές. Λίστα: ${cells!.list} κελιά (${nodes.length} λίστες + ${cells!.entries} εγγραφές). Πίνακας: ${cells!.matrix} κελιά.${
                reads
                  ? kind === "has"
                    ? ` «${from}–${to};»: λίστα ${reads.has.list}, πίνακας ${reads.has.matrix}, λίστα ακμών ${reads.has.edges} αναγνώσεις.`
                    : ` Γείτονες του ${from}: λίστα ${reads.neighbours.list}, πίνακας ${reads.neighbours.matrix}, λίστα ακμών ${reads.neighbours.edges} αναγνώσεις.`
                  : ""
              }`}
        </p>
      </figcaption>
      <div className="stage-grid relative h-[540px] max-sm:h-[420px]">
        {frame && <RepScene testId="graph-lab-scene" state={frame.state} layout={layout} />}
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
        {frame && <RepPanel s={frame.state} counters={frame.counters ?? {}} />}
      </div>
    </figure>
  );
}

const SIZES = [100, 1000, 3000, 100_000, 1_000_000];
/** stores are built and scanned up to this many nodes; above it, only the formula */
const BUILT = 3000;
type Density = "4" | "20" | "half";
const DENSITIES: [Density, string][] = [
  ["4", "4 γείτονες"],
  ["20", "20 γείτονες"],
  ["half", "μισά ζεύγη (πυκνός)"],
];
const group = (x: number) => Math.round(x).toLocaleString("el-GR");
const bytes = (x: number) => {
  const units = ["bytes", "KB", "MB", "GB", "TB"];
  let k = 0;
  while (x >= 1024 && k < units.length - 1) {
    x /= 1024;
    k++;
  }
  return `${x.toLocaleString("el-GR", { maximumFractionDigits: x < 10 ? 1 : 0 })} ${units[k]}`;
};

/** Big graphs: the cells and memory of each store, and the reads to visit every neighbour. */
export function BigGraphLab() {
  const [v, setV] = useState(1000);
  const [density, setDensity] = useState<Density>("4");
  const dense = density === "half";
  const tooDense = dense && v > 1000;
  const k = dense ? (v - 1) / 2 : Number(density);
  const built = v <= BUILT && !tooDense;
  const res = useMemo(() => (built ? scanCosts(v, k) : undefined), [built, v, k]);
  const e = res?.e ?? Math.round((v * k) / 2);
  const formula = cellsFor(v, e);
  const listBytes = 4 * (v + 1) + 4 * 2 * e;
  const rows: [string, string, string, string][] = [
    ["Κόμβοι, ακμές", `${group(v)}, ${group(e)}`, "", "big-size"],
    [
      "Κελιά",
      group(res?.listCells ?? formula.list),
      group(res?.matrixCells ?? formula.matrix),
      "big-cells",
    ],
    [
      "Μνήμη (int / boolean)",
      bytes(listBytes),
      `${bytes(v * v)} · με bits ${bytes((v * v) / 8)}`,
      "big-memory",
    ],
    [
      "Αναγνώσεις για όλους τους γείτονες",
      group(res?.listReads ?? 2 * e),
      group(res?.matrixReads ?? v * v),
      "big-reads",
    ],
  ];
  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="big-graph-lab"
    >
      <figcaption className="border-border grid gap-2 border-b px-4 py-3">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο: μεγάλοι γράφοι
        </span>
        <p className="text-text-2 text-[13px]">
          Ένας τυχαίος γράφος χωρίς κατεύθυνση. Ως {group(BUILT)} κόμβους φτιάχνονται και οι δύο
          αποθηκεύσεις και μετριούνται οι αναγνώσεις, για μια επίσκεψη σε όλους τους γείτονες όλων
          των κόμβων. Πάνω από αυτό, οι αριθμοί βγαίνουν από τον τύπο.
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
          <span className="text-muted">Ανά κόμβο:</span>
          {DENSITIES.map(([d, name]) => (
            <button
              key={d}
              type="button"
              className={chip}
              aria-pressed={density === d}
              onClick={() => setDensity(d)}
            >
              {name}
            </button>
          ))}
        </div>
      </figcaption>
      <div className="p-4">
        {tooDense ? (
          <p className="text-text-2 text-[13.5px]" data-testid="big-note">
            Πυκνός γράφος με {group(v)} κόμβους έχει {group(e)} ακμές: δεν φτιάχνεται εδώ. Και στις
            δύο αποθηκεύσεις χρειάζεται περίπου V² κελιά, άρα ο πίνακας είναι η φυσική επιλογή.
          </p>
        ) : (
          <table className="w-full text-[13px]" data-testid="big-table">
            <thead>
              <tr className="text-text-2 text-left">
                <th className="font-normal"></th>
                <th className="px-2 font-normal">λίστα</th>
                <th className="font-normal">πίνακας</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([name, list, matrix, id]) => (
                <tr key={id} data-testid={id}>
                  <th className="py-0.5 text-left font-semibold">{name}</th>
                  <td className="px-2 font-mono">{list}</td>
                  <td className="font-mono">{matrix}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="text-muted mt-2 text-[12.5px]" data-testid="big-source">
          {built
            ? `Μετρημένο σε πραγματικό γράφο: και οι δύο βρήκαν ${group(res!.seen)} εγγραφές, δηλαδή 2E ✓.`
            : "Από τον τύπο, όχι μέτρηση: λίστα V + 2E κελιά, πίνακας V × V. Μνήμη: 4 bytes ανά int, 1 byte ανά boolean."}
        </p>
      </div>
    </figure>
  );
}
