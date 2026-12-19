"use client";

import type { NodeRole } from "@/components/viz/trees/TreeScene";
import type { IsoTone } from "@/components/viz/iso/IsoBlock";
import { Block, KT, ON_SLAB, P, SHEAR, TONES } from "@/components/viz/iso/oblique";
import { Frame, OFF_INK, R, T_OFF, type Chip } from "@/components/viz/iso/shelf";
import { DARK, pts, T_SLAB } from "@/components/viz/linked-lists/floor";
import {
  GraphShelf,
  SHELF_CAPTION,
  SHELF_FRONT,
  SHELF_GAP,
  SHELF_H,
  SHELF_PITCH,
  type ShelfRow,
} from "./GraphShelf";
import { edgeKey, type Edge, type GraphLayout } from "@/lib/algorithms/graphs/graph";
import type { Pt } from "@/lib/iso/iso";

/** node block: width, depth, height */
const NW = 1.15;
const ND = 0.9;
const NH = 0.8;
/** floor distance between layout units */
const GX = 2.3;
const GY = 2.35;
const PLATE_H = 0.32;
/** store cells: pitch, width, depth, height */
const SW = 1.02;
const CWS = 0.9;
const SD = 0.66;
const SH = 0.42;
/** distance between two rows of the store */
const RS = 1.42;
const SLAB_H = 0.2;
const HEAD_GAP = 1.38;
const MONO = { fontFamily: "var(--font-mono)" };
const MOVE = { transition: "transform 0.55s cubic-bezier(0.35, 0.7, 0.3, 1)" };

export type EdgeTone = "plain" | "hot" | "dim" | "bad" | "now" | "good";
const toneOf = (role: NodeRole): IsoTone =>
  role === "off" ? T_OFF : TONES[role as keyof typeof TONES];
const inkOf = (role: NodeRole) =>
  role === "off" ? OFF_INK : DARK.includes(role as (typeof DARK)[number]) ? "#ffffff" : "#2b2416";
const EDGE_COLOR: Record<EdgeTone, string> = {
  plain: "var(--text-2)",
  hot: "var(--accent)",
  dim: "var(--muted)",
  bad: "var(--viz-swap)",
  now: "var(--iso-hot-top)",
  good: "var(--viz-done)",
};
const THICK: EdgeTone[] = ["hot", "bad", "now", "good"];

export interface StoreCell {
  text: string;
  role: NodeRole;
  /** a 0 of a matrix: a flat tile */
  flat?: boolean;
  /** an entry that should be there and is not */
  missing?: boolean;
}
export interface StoreRow {
  node: string;
  role: NodeRole;
  caption: string;
  cells: StoreCell[];
}
/** the store in front of the graph: a list per node, or a matrix with a header */
export interface StoreTable {
  kind: "list" | "matrix";
  rows: StoreRow[];
  /** columns drawn: the number of nodes, so heads keep their place */
  cols: number;
  /** matrix: the names over the columns, and the one that stands out */
  header?: string[];
  hotCol?: number;
}

export interface GraphChip extends Omit<Chip, "p"> {
  node?: string;
  /** a cell of the store: row node, column */
  cell?: [string, number];
  /** a place on a shelf: shelf id, place */
  slot?: [string, number];
}
/** a tinted strip of the floor, from layout position t0 to t1 */
export interface Band {
  id: string;
  t0: number;
  t1: number;
  text: string;
  on?: boolean;
}

/**
 * GraphScene: the graph on a plate at the back, nodes as blocks and edges on
 * the floor between them (with arrows and weights when the graph has them),
 * and the store in front: one shelf per node, its list of neighbours or its
 * row of the matrix. Built for the whole Graphs section.
 */
export function GraphScene({
  nodes,
  layout,
  edges,
  directed = false,
  weighted = false,
  roleOf,
  edgeTone = () => "plain",
  fresh,
  table,
  shelves,
  bands,
  badgeOf,
  chips = [],
  label,
  data,
  testId = "graph-scene",
}: {
  nodes: string[];
  layout: GraphLayout;
  edges: Edge[];
  directed?: boolean;
  weighted?: boolean;
  roleOf(node: string): NodeRole;
  edgeTone?(key: string): EdgeTone;
  /** the edge just drawn: it grows from u to v */
  fresh?: string;
  table?: StoreTable;
  /** instead of a store: rows of places in front (a queue, a value per node) */
  shelves?: ShelfRow[];
  /** strips of the floor, left to right */
  bands?: Band[];
  /** a short text on the top face of a node: its distance */
  badgeOf?(node: string): string | undefined;
  chips?: GraphChip[];
  label: string;
  data?: Record<`data-${string}`, string>;
  testId?: string;
}) {
  const spots = Object.values(layout);
  const minT = Math.min(...spots.map((s) => s.t), 0);
  const maxT = Math.max(...spots.map((s) => s.t), 1);
  const minD = Math.min(...spots.map((s) => s.d), 0);
  const maxD = Math.max(...spots.map((s) => s.d), 1);
  const midD = (minD + maxD) / 2;
  const at = (n: string) => ({ t: (layout[n].t - minT) * GX, d: (layout[n].d - midD) * GY });
  const back = (minD - midD) * GY - ND / 2 - 0.55;
  const front = (maxD - midD) * GY + ND / 2 + 0.5;
  const width = (maxT - minT) * GX;
  const mid = width / 2;

  const cols = table?.cols ?? 0;
  const tableW = HEAD_GAP + cols * SW;
  const head = mid - tableW / 2 + CWS / 2 + 0.35;
  const colT = (j: number) => head + HEAD_GAP + j * SW;
  const places = Math.max(0, ...(shelves ?? []).map((s) => s.places));
  const place0 = mid - ((places - 1) * SHELF_PITCH) / 2;
  const placeT = (j: number) => place0 + j * SHELF_PITCH;
  const pl0 = table
    ? Math.min(-NW / 2 - 0.75, head - CWS / 2 - 1.75)
    : Math.min(-NW / 2 - 0.75, placeT(0) - SHELF_CAPTION - 0.7);
  const pl1 = table
    ? Math.max(width + NW / 2 + 0.75, colT(cols - 1) + CWS / 2 + 0.45)
    : Math.max(width + NW / 2 + 0.75, placeT(places - 1) + 0.95);
  const shelfRow = (k: number) => front + SHELF_FRONT + k * SHELF_GAP;
  const first = front + (table?.header ? 2.6 : 1.55);
  const rowAt = (k: number) => first + k * RS;
  const rows = table?.rows.length ?? 0;

  /** node footprint centre on the floor */
  const floor = (n: string, z = 0) => R(0, at(n).t, at(n).d, z);
  /** screen outline of a node block */
  const outline = (n: string): Pt[] => {
    const { t, d } = at(n);
    const [a, b, c, e] = [t - NW / 2, t + NW / 2, d - ND / 2, d + ND / 2];
    return [
      R(0, a, c, NH),
      R(0, b, c, NH),
      R(0, b, c, 0),
      R(0, b, e, 0),
      R(0, a, e, 0),
      R(0, a, e, NH),
    ];
  };
  const inside = (p: Pt, poly: Pt[]) => {
    let hit = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [a, b] = [poly[i], poly[j]];
      if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x)
        hit = !hit;
    }
    return hit;
  };
  /** where the segment a → b leaves the outline of b, walking back from b */
  const exit = (a: Pt, b: Pt, poly: Pt[]) => {
    let lo = 0;
    let hi = 1;
    for (let k = 0; k < 24; k++) {
      const m = (lo + hi) / 2;
      const p = { x: b.x + (a.x - b.x) * m, y: b.y + (a.y - b.y) * m };
      if (inside(p, poly)) lo = m;
      else hi = m;
    }
    return { x: b.x + (a.x - b.x) * hi, y: b.y + (a.y - b.y) * hi };
  };

  const keys = new Set(edges.map((e) => edgeKey(e, directed)));
  const segs = edges.map((e) => {
    const key = edgeKey(e, directed);
    let a = floor(e.u);
    let b = floor(e.v);
    if (directed && keys.has(`${e.v}-${e.u}`)) {
      // both ways: two lines side by side
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const o = { x: (-(b.y - a.y) / len) * 0.13, y: ((b.x - a.x) / len) * 0.13 };
      a = { x: a.x + o.x, y: a.y + o.y };
      b = { x: b.x + o.x, y: b.y + o.y };
    }
    const tip = exit(a, b, outline(e.v));
    const tail = exit(b, a, outline(e.u));
    return { e, key, a, b, tip, tail, tone: edgeTone(key) };
  });
  const order = [...nodes].sort((x, y) => at(x).d - at(y).d || at(x).t - at(y).t);

  const plate = (narrow: boolean) => {
    const c = R(0, pl0 + 0.2, front, -PLATE_H / 2);
    return (
      <>
        <Block t0={pl0} t1={pl1} d0={back} d1={front} h={PLATE_H} z0={-PLATE_H} tone={T_SLAB} />
        {!narrow && !bands && (
          <text
            x={c.x}
            y={c.y}
            dominantBaseline="central"
            fontSize={0.27}
            fontWeight={700}
            fill={ON_SLAB}
          >
            {directed ? "γράφος με κατεύθυνση" : "γράφος"}
          </text>
        )}
      </>
    );
  };

  const drawRow = (row: StoreRow, k: number, narrow: boolean) => {
    const r = rowAt(k);
    const t0 = head - CWS / 2 - (narrow ? 0.25 : 1.6);
    const t1 = colT(cols - 1) + CWS / 2 + 0.3;
    const cap = R(r, t0 + 0.16, 0, 0);
    const headRole = row.role;
    const hp = R(r, head, 0);
    const hf = P(0, SD / 2, (SH + 0.1) / 2);
    return (
      <g key={row.node} data-testid={`row-${row.node}`} data-role={headRole}>
        <Block
          t0={t0 + (SHEAR * r) / KT}
          t1={t1 + (SHEAR * r) / KT}
          d0={r - SD / 2 - 0.16}
          d1={r + SD / 2 + 0.16}
          h={SLAB_H}
          z0={-SLAB_H}
          tone={T_SLAB}
        />
        {!narrow && (
          <text
            x={cap.x}
            y={cap.y}
            dominantBaseline="central"
            fontSize={0.3}
            fontWeight={600}
            fill="var(--text-2)"
            style={MONO}
          >
            {row.caption}
          </text>
        )}
        <g style={{ ...MOVE, transform: `translate(${hp.x}px, ${hp.y}px)` }}>
          <Block
            t0={-CWS / 2}
            t1={CWS / 2}
            d0={-SD / 2}
            d1={SD / 2}
            h={SH + 0.1}
            tone={toneOf(headRole)}
            hatch={headRole === "plain"}
          />
          <text
            x={hf.x}
            y={hf.y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={0.42}
            fontWeight={800}
            fill={inkOf(headRole)}
            style={MONO}
          >
            {row.node}
          </text>
        </g>
        {table?.kind === "list" && (
          <line
            x1={R(r, head + CWS / 2 + 0.06, 0, SH / 2).x}
            y1={R(r, head + CWS / 2 + 0.06, 0, SH / 2).y}
            x2={R(r, colT(0) - CWS / 2 - 0.12, 0, SH / 2).x}
            y2={R(r, colT(0) - CWS / 2 - 0.12, 0, SH / 2).y}
            stroke={ON_SLAB}
            strokeWidth={1.6}
            markerEnd="url(#graph-arrow)"
            vectorEffect="non-scaling-stroke"
          />
        )}
        {row.cells.map((cell, j) => {
          const t = colT(j);
          const id = `cell-${row.node}-${j}`;
          if (cell.missing)
            return (
              <g key={id} data-testid={id} data-missing="true">
                <polygon
                  points={pts([
                    R(r, t - CWS / 2, -SD / 2),
                    R(r, t + CWS / 2, -SD / 2),
                    R(r, t + CWS / 2, SD / 2),
                    R(r, t - CWS / 2, SD / 2),
                  ])}
                  fill="var(--viz-swap)"
                  fillOpacity={0.12}
                  stroke="var(--viz-swap)"
                  strokeDasharray="4 3"
                  strokeWidth={1.8}
                  vectorEffect="non-scaling-stroke"
                />
                <text
                  x={R(r, t, 0).x}
                  y={R(r, t, 0).y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={0.36}
                  fontWeight={700}
                  fill="var(--viz-swap)"
                  style={MONO}
                >
                  {cell.text}
                </text>
              </g>
            );
          if (cell.flat) {
            const on = cell.role !== "plain";
            return (
              <g key={id} data-testid={id} data-role={cell.role} data-text={cell.text}>
                <polygon
                  points={pts([
                    R(r, t - CWS / 2, -SD / 2, 0.02),
                    R(r, t + CWS / 2, -SD / 2, 0.02),
                    R(r, t + CWS / 2, SD / 2, 0.02),
                    R(r, t - CWS / 2, SD / 2, 0.02),
                  ])}
                  fill={on ? toneOf(cell.role).top : "var(--surface-2)"}
                  fillOpacity={on ? 0.9 : 0.55}
                  stroke={on ? toneOf(cell.role).left : "var(--iso-ghost)"}
                  strokeWidth={on ? 2 : 1}
                  vectorEffect="non-scaling-stroke"
                />
                <text
                  x={R(r, t, 0).x}
                  y={R(r, t, 0).y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={0.32}
                  fontWeight={on ? 800 : 500}
                  fill={on ? inkOf(cell.role) : "var(--muted)"}
                  style={MONO}
                >
                  {cell.text}
                </text>
              </g>
            );
          }
          const p = R(r, t, 0);
          const f = P(0, SD / 2, SH / 2);
          return (
            <g
              key={id}
              data-testid={id}
              data-role={cell.role}
              data-text={cell.text}
              style={{ transform: `translate(${p.x}px, ${p.y}px)` }}
            >
              <g className="iso-enter">
                <Block
                  t0={-CWS / 2}
                  t1={CWS / 2}
                  d0={-SD / 2}
                  d1={SD / 2}
                  h={SH}
                  tone={toneOf(cell.role)}
                  hatch={cell.role === "plain"}
                />
                <text
                  x={f.x}
                  y={f.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={Math.min(0.38, (CWS * KT - 0.12) / (cell.text.length * 0.6))}
                  fontWeight={800}
                  fill={inkOf(cell.role)}
                  style={MONO}
                >
                  {cell.text}
                </text>
              </g>
            </g>
          );
        })}
      </g>
    );
  };

  const nodeChips: Chip[] = chips.flatMap(({ node, cell, slot, ...c }) => {
    if (node && layout[node]) {
      const { t, d } = at(node);
      // with a number on the top face, the chip hangs from its back edge
      return [{ ...c, p: R(0, t, badgeOf ? d - ND / 2 : d, NH) }];
    }
    if (slot && shelves) {
      const k = shelves.findIndex((x) => x.id === slot[0]);
      if (k < 0) return [];
      return [{ ...c, p: R(shelfRow(k), placeT(slot[1]), 0, SHELF_H) }];
    }
    if (cell && table) {
      const k = table.rows.findIndex((r) => r.node === cell[0]);
      if (k < 0) return [];
      return [{ ...c, p: R(rowAt(k), colT(cell[1]), 0, SH) }];
    }
    return [];
  });

  return (
    <Frame
      testId={testId}
      data={data}
      label={label}
      chips={nodeChips}
      bounds={(narrow) => ({
        minX: R(
          0,
          narrow
            ? Math.min(-NW / 2 - 0.75, shelves ? placeT(0) - 0.95 : head - CWS / 2 - 0.4)
            : pl0,
          front,
        ).x,
        maxX: R(0, pl1, back).x,
        minY: R(0, 0, back, NH + 0.2).y,
        maxY: rows
          ? R(rowAt(rows - 1), 0, SD / 2 + 0.16, -SLAB_H).y
          : shelves?.length
            ? R(shelfRow(shelves.length - 1), 0, 0.6, -0.42).y
            : R(0, 0, front, -PLATE_H).y,
      })}
    >
      {(narrow) => (
        <>
          <defs>
            <marker
              id="graph-arrow"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M0,0 L10,5 L0,10 z" fill={ON_SLAB} />
            </marker>
          </defs>
          {plate(narrow)}
          {bands?.map((b) => {
            const [t0, t1] = [
              Math.max((b.t0 - minT) * GX, pl0 + 0.12),
              Math.min((b.t1 - minT) * GX, pl1 - 0.12),
            ];
            const cap = R(0, (t0 + t1) / 2, front, -PLATE_H / 2);
            return (
              <g key={b.id} data-testid={b.id} data-on={b.on ?? false} className="iso-enter">
                <polygon
                  points={pts([
                    R(0, t0, back + 0.12),
                    R(0, t1 - 0.12, back + 0.12),
                    R(0, t1 - 0.12, front - 0.12),
                    R(0, t0, front - 0.12),
                  ])}
                  fill={b.on ? "var(--iso-hot-top)" : "var(--viz-active)"}
                  fillOpacity={b.on ? 0.26 : 0.14}
                  stroke={b.on ? "var(--iso-hot-top)" : "var(--viz-active)"}
                  strokeOpacity={0.75}
                  strokeWidth={1.2}
                  vectorEffect="non-scaling-stroke"
                />
                <text
                  x={cap.x}
                  y={cap.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={0.28}
                  fontWeight={700}
                  fill={b.on ? "#ffffff" : ON_SLAB}
                >
                  {b.text}
                </text>
              </g>
            );
          })}
          {segs.map(({ key, a, b, tone }) => (
            <line
              key={key}
              data-testid={`edge-${key}`}
              data-tone={tone}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              pathLength={key === fresh ? 1 : undefined}
              className={key === fresh ? "draw-in" : undefined}
              stroke={EDGE_COLOR[tone]}
              strokeOpacity={tone === "dim" ? 0.45 : 1}
              strokeWidth={THICK.includes(tone) ? 3.6 : 2}
              strokeDasharray={tone === "bad" ? "6 4" : undefined}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {order.map((n) => {
            const role = roleOf(n);
            const { t, d } = at(n);
            const p = R(0, t, d);
            const f = P(0, ND / 2, NH / 2);
            const top = P(0, 0, NH);
            const badge = badgeOf?.(n);
            return (
              <g
                key={n}
                data-testid={`node-${n}`}
                data-role={role}
                style={{ ...MOVE, transform: `translate(${p.x}px, ${p.y}px)` }}
              >
                <g className="iso-enter">
                  <Block
                    t0={-NW / 2}
                    t1={NW / 2}
                    d0={-ND / 2}
                    d1={ND / 2}
                    h={NH}
                    tone={toneOf(role)}
                    hatch={role === "plain"}
                  />
                  <text
                    x={f.x}
                    y={f.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={0.56}
                    fontWeight={800}
                    fill={inkOf(role)}
                    style={MONO}
                  >
                    {n}
                  </text>
                  {badge !== undefined && (
                    <text
                      data-testid={`badge-${n}`}
                      x={top.x}
                      y={top.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={0.46}
                      fontWeight={800}
                      fill={inkOf(role)}
                      style={MONO}
                    >
                      {badge}
                    </text>
                  )}
                </g>
              </g>
            );
          })}
          {segs.map(({ key, tip, tail, tone, e }) => {
            const color = EDGE_COLOR[tone];
            const len = Math.hypot(tip.x - tail.x, tip.y - tail.y) || 1;
            const u = { x: (tip.x - tail.x) / len, y: (tip.y - tail.y) / len };
            const s = THICK.includes(tone) ? 0.2 : 0.16;
            const q = { x: tip.x - u.x * s * 1.7, y: tip.y - u.y * s * 1.7 };
            const m = { x: (tip.x + tail.x) / 2, y: (tip.y + tail.y) / 2 };
            const w = e.w === undefined ? "" : String(e.w);
            const half = 0.2 + w.length * 0.14;
            return (
              <g key={`over-${key}`} opacity={tone === "dim" ? 0.5 : 1}>
                {directed && (
                  <polygon
                    data-testid={`arrow-${key}`}
                    points={`${tip.x},${tip.y} ${q.x - u.y * s},${q.y + u.x * s} ${q.x + u.y * s},${q.y - u.x * s}`}
                    fill={color}
                  />
                )}
                {weighted && w && (
                  <g data-testid={`weight-${key}`}>
                    <rect
                      x={m.x - half}
                      y={m.y - 0.26}
                      width={half * 2}
                      height={0.52}
                      rx={0.13}
                      fill={tone === "hot" || tone === "good" ? color : "var(--surface)"}
                      stroke={tone === "hot" || tone === "good" ? color : "var(--border)"}
                      strokeWidth={1.2}
                      vectorEffect="non-scaling-stroke"
                    />
                    <text
                      x={m.x}
                      y={m.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={0.4}
                      fontWeight={800}
                      fill={tone === "hot" || tone === "good" ? "#ffffff" : "var(--text)"}
                      style={MONO}
                    >
                      {w}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
          {table?.header?.map((name, j) => {
            const p = R(first - 1.45, colT(j), 0);
            const on = table.hotCol === j;
            return (
              <text
                key={`col-${name}`}
                data-testid={`col-${name}`}
                data-hot={on}
                x={p.x}
                y={p.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={0.38}
                fontWeight={on ? 800 : 600}
                fill={on ? "var(--accent)" : "var(--text-2)"}
                style={MONO}
              >
                {name}
              </text>
            );
          })}
          {table?.rows.map((row, k) => drawRow(row, k, narrow))}
          {shelves?.map((s, k) => (
            <GraphShelf key={s.id} shelf={s} row={shelfRow(k)} placeT={placeT} narrow={narrow} />
          ))}
        </>
      )}
    </Frame>
  );
}
