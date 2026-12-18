"use client";

import type { CubeRole } from "@/components/viz/arrays/ArrayShelf";
import type { IsoTone } from "@/components/viz/iso/IsoBlock";
import { Block, KD, KT, ON_SLAB, P, SHEAR, TONES } from "@/components/viz/iso/oblique";
import { Frame, OFF_INK, R, T_OFF, type Chip } from "@/components/viz/iso/shelf";
import { DARK, pts, T_SLAB } from "@/components/viz/linked-lists/floor";
import {
  slotCol,
  type Layout,
  type Place,
  type Side,
  type Tree,
} from "@/lib/algorithms/trees/tree";
import type { Pt } from "@/lib/iso/iso";

/**
 * Distance between columns. Two nodes of a level are at least two columns
 * apart, so columns may be narrower than a node; small trees spread out.
 */
const pitch = (cols: number) => Math.max(0.78, Math.min(1.6, 7.6 / cols));
const CW = 1.12;
const CD = 0.9;
const BH = 0.92;
const SLAB_H = 0.4;
/** height of a block in a tray */
const TH = 0.74;
const EDGE = CD / 2 + 0.16;
const MONO = { fontFamily: "var(--font-mono)" };
const MOVE = { transition: "transform 0.55s cubic-bezier(0.35, 0.7, 0.3, 1)" };

export type NodeRole = CubeRole | "off" | "black";
/** the black nodes of a red-black tree: dark in both themes, with light edges */
export const T_BLACK: IsoTone = {
  top: "#4a5164",
  left: "#2b3040",
  right: "#1d212d",
  edge: "#8d95aa",
};
const toneOf = (role: NodeRole) =>
  role === "off" ? T_OFF : role === "black" ? T_BLACK : TONES[role];
const inkOf = (role: NodeRole) =>
  role === "off" ? OFF_INK : role === "black" || DARK.includes(role) ? "#ffffff" : "#2b2416";
/** the wall that sets part of a tray apart */
const T_FENCE: IsoTone = {
  top: "var(--accent)",
  left: "var(--accent)",
  right: "var(--accent-text)",
  edge: "var(--accent-text)",
};
export interface NodeChip extends Omit<Chip, "p"> {
  /** node the chip points at */
  node: string;
}

/** a row of values in front of the tree: what came out, or what is still waiting */
export interface Tray {
  id: string;
  caption: string;
  items: { id: string; text: string; role: NodeRole }[];
  /** places drawn, at least as many as the items */
  cells: number;
  /** put an item under its node's column instead of the next free place */
  aligned?: boolean;
  /** a wall before this place: what lies behind it is set apart */
  fence?: number;
}

/**
 * TreeScene: every depth is a shelf, the root at the back and the leaves in
 * front, so the depth of a node is the shelf it stands on. Pointers run from
 * the foot of a node to the top of its child. Built for the whole Trees
 * section: the caller decides roles, badges and which pointers stand out.
 */
export function TreeScene({
  tree,
  layout,
  roleOf,
  hotEdge,
  badgeOf,
  ghosts,
  nulls,
  empty,
  hole,
  parents,
  spanOf,
  shelfLabel = (k) => `βάθος ${k}`,
  chips = [],
  trays = [],
  onSlot,
  onNode,
  label,
  data,
  testId = "tree-scene",
}: {
  tree: Tree;
  layout: Layout;
  roleOf(id: string): NodeRole;
  /** the pointer that leads to this node stands out */
  hotEdge?(child: string): boolean;
  /** small text on the corner of a node, e.g. what its call returned; quiet: nothing to report, bad: a problem */
  badgeOf?(id: string): string | { text: string; quiet?: boolean; bad?: boolean } | undefined;
  /** outline the places of a perfect tree that are empty */
  ghosts?: boolean;
  /** draw the pointers that are null */
  nulls?: boolean;
  /** the null pointer being followed */
  empty?: { parent: string; side: Side };
  /** outline empty places: where a node would have been, or was */
  hole?: Place | Place[];
  /** child → parent, for trees whose nodes have any number of children */
  parents?: Record<string, string>;
  /** a bracket on the front of the shelf under a node: the columns it stands for */
  spanOf?(id: string): { from: number; to: number; text: string; hot?: boolean } | undefined;
  /** text on the left of every shelf */
  shelfLabel?(depth: number): string;
  chips?: NodeChip[];
  trays?: Tray[];
  /** make empty places clickable (needs `ghosts`): returns nothing where no node can stand */
  onSlot?(depth: number, pos: number): (() => void) | undefined;
  /** make nodes clickable; returns the action's name, or nothing when there is none */
  onNode?(id: string): { name: string; run(): void } | undefined;
  label: string;
  data?: Record<`data-${string}`, string>;
  testId?: string;
}) {
  const { cols, rows, at } = layout;
  /** many levels stand closer together */
  const air = rows > 5 ? 0.28 : rows + trays.length > 5 ? 0.34 : 0.62;
  const GAP = (BH + SLAB_H + air) / KD + EDGE + CD / 2;
  const sp = pitch(cols);
  const width = Math.max(cols * sp, 5.4);
  const t = (col: number) => width / 2 + (col - (cols - 1) / 2) * sp;
  const t0 = (narrow: boolean) => -(narrow ? 0.25 : 1.75);
  const t1 = width + 0.35;
  const depths = Array.from({ length: rows }, (_, k) => k);
  const trayGap = (TH + SLAB_H + (rows + trays.length > 5 ? 0.14 : 0.34)) / KD + EDGE + CD / 2;
  const trayRow = (i: number) => (rows - 1) * GAP + (i + 1) * trayGap;

  const foot = (id: string, side?: Side) =>
    R(
      at[id].depth * GAP,
      t(at[id].col) + (side ? (side === "left" ? -0.26 : 0.26) : 0),
      CD / 2,
      0.02,
    );
  const head = (id: string) => R(at[id].depth * GAP, t(at[id].col), -CD / 2 + 0.16, BH);

  const arrow = (a: Pt, b: Pt, hot: boolean, key: string) => {
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const u = { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
    const q = { x: b.x - u.x * 0.26, y: b.y - u.y * 0.26 };
    const color = hot ? "var(--accent)" : "var(--text-2)";
    return (
      <g key={key} data-testid={key} data-hot={hot}>
        <line
          x1={a.x}
          y1={a.y}
          x2={q.x}
          y2={q.y}
          stroke={color}
          strokeWidth={hot ? 3.4 : 1.8}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        <polygon
          points={`${b.x},${b.y} ${q.x - u.y * 0.13},${q.y + u.x * 0.13} ${q.x + u.y * 0.13},${q.y - u.x * 0.13}`}
          fill={color}
        />
      </g>
    );
  };
  /** a pointer that leads nowhere: a short wire with an end plate */
  const stub = (id: string, side: Side) => {
    const a = foot(id, side);
    const b = { x: a.x + (side === "left" ? -0.12 : 0.12), y: a.y + 0.62 };
    const hot = empty?.parent === id && empty.side === side;
    const color = hot ? "var(--viz-swap)" : "var(--muted)";
    return (
      <g key={`null-${id}-${side}`} data-testid={`null-${id}-${side}`} data-hot={hot}>
        <line
          x1={a.x}
          y1={a.y}
          x2={b.x}
          y2={b.y}
          stroke={color}
          strokeWidth={hot ? 3 : 1.6}
          vectorEffect="non-scaling-stroke"
        />
        <line
          x1={b.x - 0.17}
          y1={b.y}
          x2={b.x + 0.17}
          y2={b.y}
          stroke={color}
          strokeWidth={hot ? 3.4 : 2.2}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </g>
    );
  };
  const press = (run: () => void) => ({
    role: "button",
    tabIndex: 0,
    "data-press": "",
    onClick: run,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      e.stopPropagation();
      run();
    },
    style: { cursor: "pointer" },
  });

  const ids = Object.keys(tree.nodes).filter((id) => at[id]);
  const byDepth = (k: number) =>
    ids.filter((id) => at[id].depth === k).sort((a, b) => at[a].col - at[b].col);
  const taken = new Set(ids.map((id) => `${at[id].depth}:${at[id].col}`));
  const holes = hole === undefined ? [] : Array.isArray(hole) ? hole : [hole];
  const parentOf = (
    parents
      ? Object.fromEntries(Object.entries(parents).map(([child, id]) => [child, { id }]))
      : Object.fromEntries(
          ids.flatMap((id) =>
            (["left", "right"] as const).flatMap((side) => {
              const child = tree.nodes[id][side];
              return child ? [[child, { id, side }]] : [];
            }),
          ),
        )
  ) as Record<string, { id: string; side?: Side } | undefined>;

  const drawTray = (tray: Tray, row: number, narrow: boolean) => {
    const off = (SHEAR * row) / KT;
    const c = R(row, t0(narrow) + 0.18, EDGE, -SLAB_H / 2);
    const step = Math.min(1.36, (width + 0.2) / tray.cells);
    const place = (i: number) => width / 2 + (i - (tray.cells - 1) / 2) * step;
    const w = Math.min(CW, (tray.aligned ? sp : step) * 0.86);
    const x = (i: number, id?: string) =>
      tray.aligned && id !== undefined && at[id] ? t(at[id].col) : place(i);
    return (
      <g key={tray.id} data-testid={`tray-${tray.id}`}>
        <Block
          t0={t0(narrow) + off}
          t1={t1 + off}
          d0={row - EDGE}
          d1={row + EDGE}
          h={SLAB_H}
          z0={-SLAB_H}
          tone={T_SLAB}
        />
        {!narrow && (
          <text
            x={c.x}
            y={c.y}
            dominantBaseline="central"
            fontSize={0.29}
            fontWeight={700}
            fill="#ffffff"
          >
            {tray.caption}
          </text>
        )}
        {!tray.aligned &&
          Array.from({ length: tray.cells }, (_, k) => (
            <polygon
              key={k}
              points={pts([
                R(row, place(k) - w / 2, -CD / 2),
                R(row, place(k) + w / 2, -CD / 2),
                R(row, place(k) + w / 2, CD / 2),
                R(row, place(k) - w / 2, CD / 2),
              ])}
              fill="none"
              stroke="var(--iso-ghost)"
              strokeDasharray="4 4"
              strokeWidth={1.1}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        {!tray.aligned && tray.fence !== undefined && tray.fence > 0 && tray.fence < tray.cells && (
          <g
            style={{
              ...MOVE,
              transform: `translate(${R(row, (place(tray.fence - 1) + place(tray.fence)) / 2, 0).x}px, ${R(row, (place(tray.fence - 1) + place(tray.fence)) / 2, 0).y}px)`,
            }}
            data-testid={`fence-${tray.id}`}
            data-at={tray.fence}
          >
            <Block
              t0={-0.06}
              t1={0.06}
              d0={-CD / 2 - 0.14}
              d1={CD / 2 + 0.14}
              h={TH + 0.62}
              tone={T_FENCE}
            />
          </g>
        )}
        {tray.items.map((item, k) => {
          const p = R(row, x(k, item.id), 0);
          const f = P(0, CD / 2, TH / 2);
          return (
            <g
              key={item.id}
              style={{ ...MOVE, transform: `translate(${p.x}px, ${p.y}px)` }}
              data-role={item.role}
            >
              <g className="iso-enter">
                <Block
                  t0={-w / 2}
                  t1={w / 2}
                  d0={-CD / 2}
                  d1={CD / 2}
                  h={TH}
                  tone={toneOf(item.role)}
                  hatch={item.role === "plain"}
                />
                <text
                  x={f.x}
                  y={f.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={Math.min(0.54, (w * KT - 0.1) / (item.text.length * 0.62))}
                  fontWeight={700}
                  fill={inkOf(item.role)}
                  style={MONO}
                >
                  {item.text}
                </text>
              </g>
            </g>
          );
        })}
      </g>
    );
  };

  return (
    <Frame
      testId={testId}
      data={data}
      label={label}
      chips={chips
        .filter((c) => at[c.node])
        .map(({ node, ...c }) => ({
          ...c,
          p: R(at[node].depth * GAP, t(at[node].col), 0, BH),
        }))}
      bounds={(narrow) => ({
        minX: P(t0(narrow), EDGE).x,
        maxX: P(t1, -EDGE).x,
        minY: P(0, -CD / 2, BH).y,
        maxY:
          R(trays.length ? trayRow(trays.length - 1) : (rows - 1) * GAP, 0, EDGE, -SLAB_H).y +
          (nulls ? 0.4 : 0),
      })}
    >
      {(narrow) => (
        <>
          {depths.map((k) => {
            const row = k * GAP;
            const off = (SHEAR * row) / KT;
            const c = R(row, t0(narrow) + 0.18, EDGE, -SLAB_H / 2);
            return (
              <g key={k}>
                <Block
                  t0={t0(narrow) + off}
                  t1={t1 + off}
                  d0={row - EDGE}
                  d1={row + EDGE}
                  h={SLAB_H}
                  z0={-SLAB_H}
                  tone={T_SLAB}
                />
                {!narrow && (
                  <text
                    x={c.x}
                    y={c.y}
                    dominantBaseline="central"
                    fontSize={rows > 5 ? 0.37 : 0.29}
                    fontWeight={700}
                    fill={ON_SLAB}
                  >
                    {shelfLabel(k)}
                  </text>
                )}
                {spanOf &&
                  byDepth(k).map((id) => {
                    const sp0 = spanOf(id);
                    if (!sp0) return null;
                    const half = Math.min(sp * 0.92, CW / 2 + 0.05);
                    const [a, b] = [t(sp0.from) - half, t(sp0.to) + half];
                    const color = sp0.hot ? "var(--accent)" : ON_SLAB;
                    const top = (x: number) => R(row, x, EDGE, -0.04);
                    const low = (x: number) => R(row, x, EDGE, -0.13);
                    const mid = R(row, t(at[id].col), EDGE, -0.255);
                    return (
                      <g key={`span-${id}`} data-testid={`span-${id}`} data-hot={!!sp0.hot}>
                        <polyline
                          points={pts([low(a), top(a), top(b), low(b)])}
                          fill="none"
                          stroke={color}
                          strokeWidth={sp0.hot ? 2.4 : 1.3}
                          vectorEffect="non-scaling-stroke"
                        />
                        <text
                          x={mid.x}
                          y={mid.y}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize={0.25}
                          fontWeight={700}
                          fill={color}
                          style={MONO}
                        >
                          {sp0.text}
                        </text>
                      </g>
                    );
                  })}
                {ghosts &&
                  Array.from({ length: 2 ** k }, (_, pos) => {
                    const col = slotCol(rows - 1, k, pos);
                    if (taken.has(`${k}:${col}`)) return null;
                    const x = t(col);
                    const add = onSlot?.(k, pos);
                    const free = add !== undefined;
                    return (
                      <polygon
                        key={pos}
                        points={pts([
                          R(row, x - CW / 2, -CD / 2),
                          R(row, x + CW / 2, -CD / 2),
                          R(row, x + CW / 2, CD / 2),
                          R(row, x - CW / 2, CD / 2),
                        ])}
                        fill={free ? "var(--accent)" : "none"}
                        fillOpacity={free ? 0.12 : undefined}
                        stroke={free ? "var(--accent)" : "var(--iso-ghost)"}
                        strokeDasharray="4 4"
                        strokeWidth={1.3}
                        vectorEffect="non-scaling-stroke"
                        data-testid={`slot-${k}-${pos}`}
                        {...(free && {
                          ...press(add),
                          "aria-label": `Άδεια θέση: βάθος ${k}, θέση ${pos + 1}`,
                        })}
                      />
                    );
                  })}
                {holes
                  .filter((h) => h.depth === k)
                  .map((h) => (
                    <polygon
                      key={h.col}
                      points={pts([
                        R(row, t(h.col) - CW / 2, -CD / 2),
                        R(row, t(h.col) + CW / 2, -CD / 2),
                        R(row, t(h.col) + CW / 2, CD / 2),
                        R(row, t(h.col) - CW / 2, CD / 2),
                      ])}
                      fill="var(--viz-swap)"
                      fillOpacity={0.14}
                      stroke="var(--viz-swap)"
                      strokeDasharray="5 4"
                      strokeWidth={2}
                      vectorEffect="non-scaling-stroke"
                      data-testid="hole"
                    />
                  ))}
                {byDepth(k).map((id) => {
                  const parent = parentOf[id];
                  return parent && at[parent.id].depth === k - 1
                    ? arrow(foot(parent.id, parent.side), head(id), !!hotEdge?.(id), `edge-${id}`)
                    : null;
                })}
                {byDepth(k).map((id) => {
                  const n = tree.nodes[id];
                  const role = roleOf(id);
                  const note = badgeOf?.(id);
                  const badge = typeof note === "object" ? note.text : note;
                  const paint =
                    typeof note === "object" && note.bad
                      ? "#b3263d"
                      : typeof note === "object" && note.quiet
                        ? "#5d6470"
                        : "#1f7a3c";
                  const p = R(row, t(at[id].col), 0);
                  const f = P(0, CD / 2, BH / 2);
                  const b = P(0.4, -CD / 4, BH);
                  const action = onNode?.(id);
                  return (
                    <g
                      key={id}
                      style={{ ...MOVE, transform: `translate(${p.x}px, ${p.y}px)` }}
                      data-testid={`node-${id}`}
                      data-role={role}
                    >
                      <g
                        className="iso-enter"
                        {...(action && { ...press(action.run), "aria-label": action.name })}
                      >
                        <Block
                          t0={-CW / 2}
                          t1={CW / 2}
                          d0={-CD / 2}
                          d1={CD / 2}
                          h={BH}
                          tone={toneOf(role)}
                          hatch={role === "plain"}
                        />
                        <text
                          x={f.x}
                          y={f.y}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize={Math.min(0.62, (CW * KT - 0.14) / (n.value.length * 0.62))}
                          fontWeight={700}
                          fill={inkOf(role)}
                          style={MONO}
                        >
                          {n.value}
                        </text>
                        {badge !== undefined && (
                          <g data-testid={`badge-${id}`}>
                            <circle
                              cx={b.x}
                              cy={b.y}
                              r={0.31}
                              fill={paint}
                              stroke="var(--surface)"
                              strokeWidth={1.6}
                              vectorEffect="non-scaling-stroke"
                            />
                            <text
                              x={b.x}
                              y={b.y}
                              textAnchor="middle"
                              dominantBaseline="central"
                              fontSize={badge.length > 1 ? 0.32 : 0.4}
                              fontWeight={700}
                              fill="#ffffff"
                              style={MONO}
                            >
                              {badge}
                            </text>
                          </g>
                        )}
                      </g>
                    </g>
                  );
                })}
                {byDepth(k).flatMap((id) =>
                  (["left", "right"] as const)
                    .filter(
                      (side) =>
                        tree.nodes[id][side] === null &&
                        (nulls || (empty?.parent === id && empty.side === side)),
                    )
                    .map((side) => stub(id, side)),
                )}
              </g>
            );
          })}
          {trays.map((tray, i) => drawTray(tray, trayRow(i), narrow))}
        </>
      )}
    </Frame>
  );
}
