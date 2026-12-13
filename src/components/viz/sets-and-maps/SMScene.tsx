"use client";

import type { CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { KD, KT, P } from "@/components/viz/iso/oblique";
import { BUCKETS } from "@/lib/algorithms/hash-tables/table";
import {
  entries,
  modText,
  type Entry,
  type ItemStatus,
  type SMState,
} from "@/lib/algorithms/sets-and-maps/keyed";
import {
  BH,
  CD,
  chainGap,
  CW,
  colT,
  EDGE,
  Frame,
  Piece,
  R,
  rowGap,
  Shelf,
  SLAB_H,
  SP,
  type Chip,
} from "@/components/viz/iso/shelf";

/** air between a stored entry and the block that asks about it */
const HOVER = 0.6;
const PLATE = 0.56;
const FRONT = rowGap(BH, 0.75);

/** height of the value that stands on a key */
const valueH = (e: Entry) =>
  e.value === null
    ? 0
    : Array.isArray(e.value)
      ? PLATE * e.value.length
      : 0.6 + Math.min(1.6, 0.3 * Math.max(0, e.value - 1));
const heightOf = (e: Entry, pair: boolean) => BH + (pair ? PLATE : valueH(e));

const INPUT_ROLE: Record<ItemStatus, CubeRole> = {
  wait: "plain",
  now: "write",
  new: "read",
  old: "plain",
  hit: "found",
  miss: "plain",
};

/**
 * SMScene: the input passes in front, the table stands behind. The item being
 * served leaves its place as a block, hovers over the one bucket it can be in,
 * and either finds its key there or becomes a new entry. A set holds bare
 * keys; in a map a violet value stands on every key.
 */
export function SMScene({
  state: s,
  fit = s,
  testId = "sm-scene",
}: {
  state: SMState;
  /** state with the tallest table of the run, so that the camera stays still */
  fit?: SMState;
  testId?: string;
}) {
  const pair = s.mode === "pair";
  const group = s.mode === "group";
  const tallest = Math.max(BH, ...entries(fit.table).map((e) => heightOf(e, pair)));
  const chain = Math.max(1, ...fit.table.map((c) => c.length));
  /** a chain runs away from the viewer, far enough for each key to show */
  const step = chainGap(tallest);
  const back = (chain - 1) * step;
  const n = s.input.length;
  const sp = Math.min(SP, ((BUCKETS - 1) * SP) / Math.max(1, n - 1));
  const width = (sp / SP) * CW;
  const inT = (k: number) => colT((BUCKETS - 1) / 2) + (k - (n - 1) / 2) * sp;
  const t0 = (narrow: boolean) => -SP / 2 - (narrow ? 0.1 : 1.85);
  const t1 = colT(BUCKETS - 1) + SP / 2 + 0.05;

  const place = (b: number, j: number, z = 0) => P(colT(b), -j * step, z);
  const item = s.at === undefined ? undefined : s.input[s.at];
  const asking = s.key !== undefined && s.bucket !== undefined && !s.wrote;
  const chainOf = s.bucket === undefined ? [] : s.table[s.bucket];
  const foundAt = chainOf.findIndex((e) => e.key === s.key);
  const target = foundAt >= 0 ? chainOf[foundAt] : undefined;
  const hoverJ = Math.max(0, foundAt);
  const under = target ?? chainOf[0];
  const hoverZ = (under ? heightOf(under, pair) : 0) + HOVER;
  /** the item is out of its place while it is being looked up */
  const away = item?.status === "now" || (asking && item?.status !== "old");
  const probe =
    item && away
      ? asking
        ? { at: place(s.bucket!, hoverJ, hoverZ), text: s.key! }
        : { at: R(FRONT, inT(s.at!), 0, 0.4), text: item.text }
      : undefined;
  const probeRole: CubeRole =
    item?.status === "hit" ? "found" : item?.status === "miss" ? "over" : "write";

  const chips: Chip[] = [];
  if (probe) {
    const over = { x: probe.at.x, y: probe.at.y - BH };
    const key = s.key ?? "";
    chips.push({
      id: "probe-chip",
      p: over,
      text: !asking
        ? pair && s.at !== undefined
          ? `θέση ${s.at}`
          : "επόμενο"
        : item!.status === "hit"
          ? s.mode === "count"
            ? `τιμή ${target?.value}`
            : "υπάρχει"
          : item!.status === "miss"
            ? "δεν υπάρχει"
            : modText(key, s.mode),
      tone: !asking
        ? "muted"
        : item!.status === "hit"
          ? "done"
          : item!.status === "miss"
            ? "compare"
            : "hot",
    });
  }
  if (s.wrote) {
    s.table.forEach((c, b) =>
      c.forEach((e, j) => {
        if (e.key === s.wrote)
          chips.push({
            id: "wrote-chip",
            p: place(b, j, heightOf(e, pair)),
            text:
              s.mode === "set"
                ? "νέο κλειδί"
                : s.mode === "count"
                  ? item?.status === "new"
                    ? "νέο, τιμή 1"
                    : `${(e.value as number) - 1} → ${e.value}`
                  : pair
                    ? `${e.key} → θέση ${e.value}`
                    : item?.status === "new"
                      ? "νέα ομάδα"
                      : `${(e.value as string[]).length} λέξεις`,
            tone: "hot",
          });
      }),
    );
  }
  if (!probe && item?.status === "old" && s.mode === "set" && s.bucket !== undefined)
    chips.push({
      id: "skip-chip",
      p: place(s.bucket, hoverJ, BH),
      text: "ήδη μέσα",
      tone: "muted",
    });

  const show = (e: Entry) =>
    e.value === null ? e.key : `${e.key}=${Array.isArray(e.value) ? e.value.join("+") : e.value}`;

  return (
    <Frame
      testId={testId}
      data={{
        "data-table": s.table.map((c) => c.map(show).join(">")).join(","),
        "data-input": s.input.map((x) => `${x.text}:${x.status}`).join(","),
        "data-out": s.out.join(","),
      }}
      label={`${s.mode === "set" ? "Set" : "Map"} με ${entries(s.table).length} κλειδιά σε ${BUCKETS} κάδους: ${entries(s.table).map(show).join(", ") || "άδειο"}. Είσοδος: ${s.input.map((x) => x.text).join(", ")}.`}
      chips={chips}
      bounds={(narrow) => ({
        minX: P(t0(narrow), EDGE).x,
        maxX: P(t1, -EDGE - back).x,
        minY: P(0, -CD / 2 - back, tallest + HOVER + BH).y,
        maxY: R(FRONT, 0, EDGE, -SLAB_H).y,
      })}
    >
      {(narrow) => (
        <>
          <Shelf
            row={0}
            cells={BUCKETS}
            caption={s.mode === "set" ? "SET" : "MAP"}
            narrow={narrow}
            t0={t0(narrow)}
            t1={t1}
            back={back}
            hot={asking || s.wrote ? (s.bucket ?? undefined) : undefined}
            names={String}
          />
          {s.table.flatMap((c, b) =>
            c
              .map((e, j) => ({ e, j }))
              .reverse()
              .map(({ e, j }) => {
                const wrote = e.key === s.wrote;
                const match = asking && e.key === s.key;
                const answer = match && item?.status === "hit";
                const plates = Array.isArray(e.value)
                  ? e.value
                  : e.value === null
                    ? []
                    : [pair ? `θέση ${e.value}` : String(e.value)];
                const h = pair || group ? PLATE : valueH(e);
                const fresh = wrote && item?.status === "new";
                return (
                  <Piece
                    key={e.key}
                    at={place(b, j)}
                    text={e.key}
                    role={fresh ? "write" : answer ? "found" : match ? "read" : "plain"}
                    testId={`entry-${e.key}`}
                  >
                    {plates.map((v, i) => (
                      <Piece
                        key={group ? v + i : "v"}
                        at={{ x: 0, y: 0 }}
                        text={v}
                        z0={BH + i * PLATE}
                        h={h}
                        size={pair ? 0.34 : group ? 0.42 : 0.56}
                        role={
                          wrote && (!group || i === plates.length - 1)
                            ? "write"
                            : answer
                              ? "found"
                              : "moved"
                        }
                        testId={`value-${e.key}`}
                      />
                    ))}
                  </Piece>
                );
              }),
          )}
          {probe && asking && (
            <line
              x1={probe.at.x}
              x2={probe.at.x}
              y1={probe.at.y + KD * (CD / 2)}
              y2={probe.at.y + KD * (CD / 2) + HOVER}
              stroke="var(--accent)"
              strokeWidth={2.4}
              strokeDasharray="4 4"
              vectorEffect="non-scaling-stroke"
            />
          )}
          <Shelf
            row={FRONT}
            cells={n}
            caption="ΕΙΣΟΔΟΣ"
            narrow={narrow}
            t0={t0(narrow)}
            t1={t1}
            colOf={inT}
            width={width}
            names={pair ? String : undefined}
          />
          {s.input.map((x, k) =>
            k === s.at && probe?.text === x.text ? null : (
              <Piece
                key={k}
                at={{ x: KT * inT(k), y: KD * FRONT }}
                text={x.text}
                role={INPUT_ROLE[x.status]}
                dim={x.status === "old" || x.status === "miss"}
                width={width}
                testId={`input-${k}`}
              />
            ),
          )}
          {probe && (
            <Piece
              key={`probe-${s.at}`}
              at={probe.at}
              text={probe.text}
              role={probeRole}
              testId="probe"
            />
          )}
        </>
      )}
    </Frame>
  );
}
