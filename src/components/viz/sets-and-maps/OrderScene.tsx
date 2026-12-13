"use client";

import { ON_SLAB, P } from "@/components/viz/iso/oblique";
import { BUCKETS } from "@/lib/algorithms/hash-tables/table";
import { entries, type OrderState } from "@/lib/algorithms/sets-and-maps/keyed";
import {
  BH,
  CD,
  chainGap,
  colT,
  EDGE,
  Frame,
  Piece,
  R,
  rowGap,
  Shelf,
  SLAB_H,
  SP,
} from "@/components/viz/iso/shelf";

const ROW = rowGap(BH, 0.4);

/**
 * OrderScene: the same keys in three sets. At the back they stand where their
 * hash sends them, in the middle in the order they arrived, in front sorted.
 * Walking a row from left to right gives its iteration order.
 */
export function OrderScene({
  state: s,
  line,
  testId = "order-scene",
}: {
  state: OrderState;
  /** current trace line: which row is being written */
  line?: string;
  testId?: string;
}) {
  const chain = Math.max(1, ...s.table.map((c) => c.length));
  const step = chainGap(BH);
  const back = (chain - 1) * step;
  const t0 = (narrow: boolean) => -SP / 2 - (narrow ? 0.1 : 3.1);
  const t1 = colT(BUCKETS - 1) + SP / 2 + 0.05;
  const rows = [
    {
      keys: s.linked,
      row: ROW,
      caption: "LinkedHashSet",
      link: "→",
      id: "linked",
      line: "or-link",
    },
    { keys: s.sorted, row: 2 * ROW, caption: "TreeSet", link: "<", id: "sorted", line: "or-tree" },
  ];
  const roleOf = (key: string, at: string) =>
    key === s.key && (line === at || line === "or-same") ? "write" : "plain";
  const hash = entries(s.table).map((e) => e.key);
  return (
    <Frame
      testId={testId}
      data={{
        "data-hash": hash.join(","),
        "data-linked": s.linked.join(","),
        "data-sorted": s.sorted.join(","),
      }}
      label={`Σειρά διάσχισης. HashSet: ${hash.join(", ")}. LinkedHashSet: ${s.linked.join(", ")}. TreeSet: ${s.sorted.join(", ")}.`}
      bounds={(narrow) => ({
        minX: P(t0(narrow), EDGE).x,
        maxX: P(t1, -EDGE - back).x,
        minY: P(0, -CD / 2 - back, BH).y,
        maxY: R(2 * ROW, 0, EDGE, -SLAB_H).y,
      })}
    >
      {(narrow) => (
        <>
          <Shelf
            row={0}
            cells={BUCKETS}
            caption="HashSet"
            narrow={narrow}
            t0={t0(narrow)}
            t1={t1}
            back={back}
            names={String}
          />
          {s.table.flatMap((c, b) =>
            c
              .map((e, j) => ({ e, j }))
              .reverse()
              .map(({ e, j }) => (
                <Piece
                  key={e.key}
                  at={P(colT(b), -j * step)}
                  text={e.key}
                  role={roleOf(e.key, "or-hash")}
                  testId={`hash-${e.key}`}
                />
              )),
          )}
          {rows.map((r) => (
            <g key={r.id}>
              <Shelf
                row={r.row}
                cells={BUCKETS}
                caption={r.caption}
                narrow={narrow}
                t0={t0(narrow)}
                t1={t1}
              />
              {/* DOM order is arrival order, so a block slides when its place changes */}
              {s.linked
                .filter((k) => r.keys.includes(k))
                .map((k) => (
                  <Piece
                    key={k}
                    at={R(r.row, colT(r.keys.indexOf(k)), 0)}
                    text={k}
                    role={roleOf(k, r.line)}
                    testId={`${r.id}-${k}`}
                  />
                ))}
              {r.keys.slice(1).map((k, i) => {
                const p = R(r.row, colT(i + 0.5), EDGE, -SLAB_H / 2);
                return (
                  <text
                    key={k}
                    x={p.x}
                    y={p.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={0.5}
                    fontWeight={700}
                    fill={ON_SLAB}
                  >
                    {r.link}
                  </text>
                );
              })}
            </g>
          ))}
        </>
      )}
    </Frame>
  );
}
