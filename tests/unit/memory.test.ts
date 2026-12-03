import { describe, expect, it } from "vitest";
import { memoryProgramCode } from "@/content/code/memory";
import { MEMORY_STEPS, memoryCtx } from "@/content/visual/memory";
import {
  addrOf,
  aliasesOf,
  emptyMemory,
  lessonProgram,
  showCell,
  stateAfter,
  traceProgram,
  WORD,
} from "@/lib/algorithms/memory/machine";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

const last = <T>(xs: T[]) => xs[xs.length - 1];
const cellOf = (s: ReturnType<typeof emptyMemory>, name: string) =>
  s.cells.find((c) => c.addr === s.vars[name])!;

describe("memory machine", () => {
  it("starts with 12 empty word-sized cells", () => {
    const m = emptyMemory();
    expect(m.cells).toHaveLength(12);
    expect(m.cells.map((c) => c.addr)).toEqual(
      Array.from({ length: 12 }, (_, k) => 100 + k * WORD),
    );
    expect(m.cells.every((c) => c.kind === "empty")).toBe(true);
  });

  it("variable, pointer, dereference and write-through", () => {
    const p = lessonProgram();
    let s = stateAfter(p, 1);
    expect(cellOf(s, "x")).toMatchObject({ kind: "int", value: 42, addr: addrOf(2) });
    s = stateAfter(p, 2);
    expect(cellOf(s, "p")).toMatchObject({ kind: "ref", value: addrOf(2) });
    // reading *p yields 42 and changes nothing
    const read = traceProgram(p.slice(0, 3));
    expect(last(read.trace).state.result).toBe("42");
    expect(read.after[2].cells).toEqual(read.after[1].cells);
    // writing through p changes x, without mentioning x
    s = stateAfter(p, 4);
    expect(cellOf(s, "x").value).toBe(7);
  });

  it("copying a pointer copies the address (aliasing); null does not touch the target", () => {
    const p = lessonProgram();
    let s = stateAfter(p, 5);
    expect(cellOf(s, "q")).toMatchObject({ kind: "ref", value: addrOf(2) });
    expect(aliasesOf(s, addrOf(2)).sort()).toEqual(["p", "q"]);
    expect(s.cells.filter((c) => c.kind === "int")).toHaveLength(1); // no copy of the data
    s = stateAfter(p, 6);
    expect(cellOf(s, "p").kind).toBe("null");
    expect(aliasesOf(s, addrOf(2))).toEqual(["q"]);
    expect(cellOf(s, "x").value).toBe(7);
  });

  it("arrays are contiguous and a[i] = base + i·4 for every valid i", () => {
    for (let i = 0; i < 4; i++) {
      const pt = traceProgram(lessonProgram(i).slice(0, 8));
      const arr = pt.after[6].cells.filter((c) => c.owner?.startsWith("a["));
      expect(arr.map((c) => c.addr)).toEqual([0, 1, 2, 3].map((j) => addrOf(7) + j * WORD));
      const compute = pt.trace.find((s) => s.state.focus.compute);
      expect(compute!.state.focus.compute!.text).toBe(
        `${addrOf(7)} + ${i} × ${WORD} = ${addrOf(7) + i * WORD}`,
      );
      expect(last(pt.trace).state.result).toBe(String([5, 8, 1, 9][i]));
    }
  });

  it("index out of bounds and null dereference stop the program with an error", () => {
    const oob = traceProgram(lessonProgram(4));
    expect(last(oob.trace).state.focus.error?.text).toMatch(/ArrayIndexOutOfBounds/);
    expect(oob.after).toHaveLength(8); // stopped at instruction 7
    const full = traceProgram(lessonProgram());
    expect(last(full.trace).state.focus.error?.text).toBe("NullPointerException");
    expect(full.after).toHaveLength(11);
  });

  it("aliasing through b changes a[0]", () => {
    const s = stateAfter(lessonProgram(), 10);
    expect(s.cells.find((c) => c.owner === "a[0]")!.value).toBe(99);
    expect(cellOf(s, "b").value).toBe(cellOf(s, "a").value);
  });

  it("counts reads, writes and hops exactly", () => {
    const deref = traceProgram(lessonProgram().slice(0, 3));
    expect(last(deref.trace).counters).toEqual({ reads: 2, writes: 2, hops: 1 });
    const idx = traceProgram(lessonProgram(1).slice(0, 8));
    // reads: load 2 + store 1 + copy 1 + index 2 = 6 · writes: x, p, *p, q, p=null, 4 array cells, a = 10
    // hops: load, store, index = 3
    expect(last(idx.trace).counters).toEqual({ reads: 6, writes: 10, hops: 3 });
  });

  it("showCell formats every kind", () => {
    expect(showCell({ addr: 100, kind: "int", value: 5 })).toBe("5");
    expect(showCell({ addr: 100, kind: "ref", value: 108 })).toBe("→ 108");
    expect(showCell({ addr: 100, kind: "null", value: null })).toBe("null");
    expect(showCell({ addr: 100, kind: "empty", value: null })).toBe("—");
  });
});

describe("Memory visual story", () => {
  it("steps execute increasing, contiguous slices of the program", () => {
    let prev = 0;
    for (const s of MEMORY_STEPS) {
      expect(s.upTo).toBeGreaterThanOrEqual(prev);
      prev = s.upTo;
    }
    expect(prev).toBe(lessonProgram().length);
    expect(MEMORY_STEPS).toHaveLength(9);
  });

  it("text has no NaN/undefined for every step and every index the learner can pick", () => {
    MEMORY_STEPS.forEach((step, k) => {
      for (let i = 0; i <= 4; i++) {
        const v = step.view(memoryCtx(k, i));
        const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
          .filter(Boolean)
          .join(" ");
        expect(all, `${step.id} i=${i}`).not.toMatch(/NaN|undefined|Infinity|\[object/);
      }
    });
  });

  it("each step's micro-run ends in the state the board shows when idle", () => {
    MEMORY_STEPS.forEach((step, k) => {
      const ctx = memoryCtx(k);
      if (ctx.micro.length === 0) return;
      expect(last(ctx.micro).state.cells).toEqual(ctx.after.cells);
    });
  });

  it("quotes the machine's addresses and values", () => {
    const ptr = MEMORY_STEPS[2].view(memoryCtx(2));
    expect(ptr.body.join(" ")).toContain(String(addrOf(5)));
    expect(ptr.body.join(" ")).toContain(String(addrOf(2)));
    const arr = MEMORY_STEPS[7].view(memoryCtx(7, 3));
    expect(arr.body.join(" ")).toContain("128 + 3 × 4 = **140**");
    expect(arr.body.join(" ")).toContain("τιμή **9**");
    const oob = MEMORY_STEPS[7].view(memoryCtx(7, 4));
    expect(oob.body.join(" ")).toContain("ArrayIndexOutOfBoundsException");
  });

  it("step counters are relative to the step (base counters subtracted)", () => {
    const ctx = memoryCtx(3); // follow the pointer
    const end = last(ctx.micro).counters!;
    expect({
      reads: end.reads - ctx.baseCounters.reads,
      hops: end.hops - ctx.baseCounters.hops,
    }).toEqual({ reads: 2, hops: 1 });
  });

  it("every program line marker exists in all four languages", () => {
    const n = lessonProgram().length;
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(memoryProgramCode[lang]!);
      expect(labels.head, `${lang} head`).toBeDefined();
      for (let k = 0; k < n; k++) expect(labels[`L${k}`], `${lang} L${k}`).toBeDefined();
    }
    for (const s of traceProgram(lessonProgram()).trace) expect(s.line).toMatch(/^L\d+$/);
  });
});
