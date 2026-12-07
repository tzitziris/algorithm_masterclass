/**
 * Merge Intervals lesson, executed for real and recorded:
 *  - merge overlapping closed intervals: sort by start, then one pass that
 *    either stretches the current run or closes it and starts a new one,
 *  - meeting rooms: sweep the start/end events in time order and track how
 *    many intervals are open (ends are processed before starts at equal times).
 */
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export interface Interval {
  id: string;
  s: number;
  e: number;
}

export interface Span {
  s: number;
  e: number;
  /** ids of the intervals this span covers */
  ids: string[];
}

export interface MergeState {
  /** intervals in display order (input order, then sorted) */
  items: Interval[];
  sorted: boolean;
  /** merged spans so far; the last one is the open run while `open` */
  merged: Span[];
  open: boolean;
  /** interval being considered */
  current?: string;
  verdict?: "sort" | "start" | "overlap" | "gap" | "done";
  /** the run's end, compared with the next start */
  sweep?: number;
}

export interface MergeRun {
  trace: Trace<MergeState>;
  merged: Span[];
}

const byStart = (a: Interval, b: Interval) => a.s - b.s || a.e - b.e;

/** Merge overlapping closed intervals ([a, b] and [b, c] touch, so they merge). */
export function traceMerge(input: readonly Interval[]): MergeRun {
  const r = new TraceRecorder<MergeState>(["comparisons"]);
  const items = [...input].sort(byStart);
  const merged: Span[] = [];
  const snap = (p: Partial<MergeState>): MergeState => ({
    items,
    sorted: true,
    merged: merged.map((m) => ({ ...m, ids: [...m.ids] })),
    open: true,
    ...p,
  });
  r.push({
    state: snap({ verdict: "sort", open: false }),
    line: "sort",
    message: `Ταξινόμηση κατά αρχή: ${items.map((it) => `${it.id} ${it.s}`).join(", ")}. Τώρα ό,τι επικαλύπτει ένα διάστημα έρχεται ακριβώς μετά από αυτό.`,
  });
  if (items.length === 0) return { trace: r.steps, merged };
  const first = items[0];
  merged.push({ s: first.s, e: first.e, ids: [first.id] });
  r.push({
    state: snap({ current: first.id, verdict: "start", sweep: first.e }),
    line: "start",
    message: `Το αποτέλεσμα ξεκινά με το πρώτο διάστημα: τρέχον τμήμα [${first.s}, ${first.e}].`,
    vars: { s: first.s, e: first.e },
  });
  for (let k = 1; k < items.length; k++) {
    const it = items[k];
    const run = merged[merged.length - 1];
    r.count("comparisons");
    if (it.s <= run.e) {
      const before = run.e;
      run.e = Math.max(run.e, it.e);
      run.ids.push(it.id);
      r.push({
        state: snap({ current: it.id, verdict: "overlap", sweep: before }),
        line: "overlap",
        message:
          it.s === before
            ? `Το ${it.id} ξεκινά στο ${it.s}, ακριβώς εκεί που τελειώνει το τμήμα: τα κλειστά διαστήματα **ακουμπούν**, άρα συγχωνεύονται. Τέλος → ${run.e}.`
            : `Το ${it.id} ξεκινά στο ${it.s} ≤ ${before} (τέλος του τμήματος): επικάλυψη. Το τμήμα τεντώνεται ως το **${run.e}**.`,
        vars: { start: it.s, runEnd: before },
      });
    } else {
      const done = { ...run };
      merged.push({ s: it.s, e: it.e, ids: [it.id] });
      r.push({
        state: snap({ current: it.id, verdict: "gap", sweep: done.e }),
        line: "gap",
        message: `Το ${it.id} ξεκινά στο ${it.s} > ${done.e}: κενό. Το τμήμα [${done.s}, ${done.e}] κλείνει, και ξεκινά νέο από το ${it.id}: [${it.s}, ${it.e}].`,
        vars: { start: it.s, runEnd: done.e },
      });
    }
  }
  r.push({
    state: snap({ verdict: "done", open: false }),
    line: "done",
    message: `Κρατάμε και το τελευταίο τμήμα. ${items.length} διαστήματα έγιναν **${merged.length}** χωριστά τμήματα: ${merged.map((m) => `[${m.s}, ${m.e}]`).join(", ")}.`,
  });
  return { trace: r.steps, merged };
}

/** Brute force reference: repeatedly merge any two overlapping spans. */
export function mergeBrute(input: readonly Interval[]): { s: number; e: number }[] {
  let spans = input.map((i) => ({ s: i.s, e: i.e }));
  let changed = true;
  while (changed) {
    changed = false;
    outer: for (let i = 0; i < spans.length; i++)
      for (let j = i + 1; j < spans.length; j++) {
        const a = spans[i];
        const b = spans[j];
        if (a.s <= b.e && b.s <= a.e) {
          spans = spans.filter((_, k) => k !== i && k !== j);
          spans.push({ s: Math.min(a.s, b.s), e: Math.max(a.e, b.e) });
          changed = true;
          break outer;
        }
      }
  }
  return spans.sort((a, b) => a.s - b.s);
}

export interface RoomsState {
  items: Interval[];
  /** sweep time */
  t: number | null;
  /** ids of intervals in progress */
  active: string[];
  count: number;
  max: number;
  /** time at which the maximum was first reached */
  maxAt: number | null;
  event?: { id: string; kind: "start" | "end" };
}

/** Minimum rooms = maximum number of overlapping intervals (end before start at equal times). */
export function traceRooms(input: readonly Interval[]): {
  trace: Trace<RoomsState>;
  rooms: number;
} {
  const items = [...input].sort(byStart);
  const events = items
    .flatMap((it) => [
      { t: it.s, kind: "start" as const, id: it.id },
      { t: it.e, kind: "end" as const, id: it.id },
    ])
    .sort((a, b) => a.t - b.t || (a.kind === "end" ? -1 : 1) - (b.kind === "end" ? -1 : 1));
  const r = new TraceRecorder<RoomsState>(["events"]);
  const active: string[] = [];
  let max = 0;
  let maxAt: number | null = null;
  for (const ev of events) {
    r.count("events");
    if (ev.kind === "start") active.push(ev.id);
    else active.splice(active.indexOf(ev.id), 1);
    const reached = active.length > max;
    if (reached) {
      max = active.length;
      maxAt = ev.t;
    }
    r.push({
      state: {
        items,
        t: ev.t,
        active: [...active],
        count: active.length,
        max,
        maxAt,
        event: { id: ev.id, kind: ev.kind },
      },
      line: ev.kind === "start" ? (reached ? "peak" : "open") : "close",
      message:
        ev.kind === "start"
          ? `t = ${ev.t}: ξεκινά το ${ev.id} → σε εξέλιξη ${active.length}.${reached ? ` **Νέο μέγιστο: ${max}** αίθουσες.` : ""}`
          : `t = ${ev.t}: τελειώνει το ${ev.id} → σε εξέλιξη ${active.length}. (Στην ίδια στιγμή, τα τέλη μετρούν πριν από τις αρχές.)`,
      vars: { t: ev.t, count: active.length, max },
    });
  }
  return { trace: r.steps, rooms: max };
}

/** Brute force reference: max overlap at any instant (half-open [s, e) semantics for meetings). */
export function roomsBrute(input: readonly Interval[]): number {
  let best = 0;
  for (const it of input) {
    const t = it.s;
    best = Math.max(best, input.filter((o) => o.s <= t && t < o.e).length);
  }
  return best;
}
