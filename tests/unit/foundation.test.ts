import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import {
  CONTENT_TABS,
  getNeighbors,
  LESSONS,
  lessonHref,
  READY_LESSONS,
  SECTIONS,
} from "@/curriculum/curriculum";
import { VISUAL_SEARCH } from "@/content/visual/search";
import { parseMarkers } from "@/lib/code/markers";
import { extractToc, mdxToText, splitSections } from "@/lib/search/mdx-text";
import { prepare, search } from "@/lib/search/query";
import type { SearchDoc } from "@/lib/search/types";
import { defaultState, parseImport, progressOf, sanitize, toExport } from "@/lib/storage/schema";
import { initPlayback, playbackReducer, stepDelay } from "@/lib/trace/playback";
import { normalize, slugify } from "@/lib/utils";

describe("curriculum", () => {
  it("has unique lesson ids and 86 lessons in 14 sections", () => {
    const ids = LESSONS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(LESSONS).toHaveLength(86);
    expect(SECTIONS).toHaveLength(14);
  });
  it("every ready lesson has a visual workspace and all study tabs (no placeholder routes)", () => {
    const registry = readFileSync(
      path.join(process.cwd(), "src/content/visual/registry.tsx"),
      "utf8",
    );
    for (const l of READY_LESSONS) {
      expect(registry, `${l.id} has no visual workspace`).toMatch(new RegExp(`\\s"?${l.id}"?: `));
      expect(VISUAL_SEARCH[l.id], `${l.id} visual steps are not searchable`).toBeTypeOf("function");
      for (const tab of CONTENT_TABS) {
        const file = path.join(process.cwd(), "src/content/lessons", l.id, `${tab}.mdx`);
        expect(existsSync(file), `${l.id}/${tab}.mdx missing`).toBe(true);
      }
      expect(
        readFileSync(path.join(process.cwd(), "src/content/lessons", l.id, "theory.mdx"), "utf8")
          .length,
      ).toBeGreaterThan(2000);
    }
  });
  it("lessonHref maps anchors to the right study tab", () => {
    expect(lessonHref("big-o")).toBe("/learn/big-o/");
    expect(lessonHref("big-o", "step-3")).toBe("/learn/big-o/#step-3");
    expect(lessonHref("big-o", "notes")).toBe("/learn/big-o/notes/");
    expect(lessonHref("big-o", "practice")).toBe("/learn/big-o/practice/");
    expect(lessonHref("big-o", "theory/space-complexity")).toBe(
      "/learn/big-o/theory/#space-complexity",
    );
    expect(lessonHref("big-o", "space-complexity")).toBe("/learn/big-o/theory/#space-complexity");
  });
  it("neighbors skip planned lessons", () => {
    const first = READY_LESSONS[0];
    expect(getNeighbors(first.id).prev).toBeUndefined();
    expect(getNeighbors("does-not-exist")).toEqual({});
  });
});

describe("code markers", () => {
  it("strips markers and maps labels to lines", () => {
    const m = parseMarkers("\nint a = 0; //@init\nfor (x : xs) { //@loop,body\n  a += x;\n}\n");
    expect(m.code).toBe("int a = 0;\nfor (x : xs) {\n  a += x;\n}");
    expect(m.labels).toEqual({ init: 1, loop: 2, body: 2 });
  });
  it("supports python comments and rejects duplicates", () => {
    expect(parseMarkers("x = 1  #@a").labels).toEqual({ a: 1 });
    expect(() => parseMarkers("a //@x\nb //@x")).toThrow(/Duplicate/);
  });
  it("does not treat URLs or // inside code as markers", () => {
    expect(parseMarkers('String u = "http://x"; // note').labels).toEqual({});
  });
});

describe("playback reducer", () => {
  it("steps within bounds", () => {
    let s = initPlayback(3);
    s = playbackReducer(s, { type: "prev" });
    expect(s.index).toBe(0);
    s = playbackReducer(playbackReducer(playbackReducer(s, { type: "next" }), { type: "next" }), {
      type: "next",
    });
    expect(s.index).toBe(2);
  });
  it("auto-play stops at the end and play at end restarts", () => {
    let s = playbackReducer(initPlayback(3), { type: "play" });
    s = playbackReducer(s, { type: "tick" });
    s = playbackReducer(s, { type: "tick" });
    expect(s).toMatchObject({ index: 2, playing: false });
    s = playbackReducer(s, { type: "play" });
    expect(s).toMatchObject({ index: 0, playing: true });
  });
  it("manual stepping pauses; seek clamps; load rewinds", () => {
    let s = playbackReducer(initPlayback(5), { type: "play" });
    s = playbackReducer(s, { type: "next" });
    expect(s.playing).toBe(false);
    expect(playbackReducer(s, { type: "seek", index: 99 }).index).toBe(4);
    expect(playbackReducer(s, { type: "load", length: 2 })).toEqual({
      index: 0,
      length: 2,
      playing: false,
    });
    expect(playbackReducer(initPlayback(1), { type: "play" }).playing).toBe(false);
  });
  it("speed maps to delay", () => {
    expect(stepDelay(1)).toBe(1100);
    expect(stepDelay(2)).toBe(550);
    expect(stepDelay(100)).toBe(stepDelay(4));
  });
});

describe("storage schema", () => {
  it("sanitizes garbage into defaults", () => {
    expect(sanitize(null)).toEqual(defaultState());
    expect(
      sanitize({
        completed: { a: "x", b: 5 },
        prefs: { theme: "neon", speed: 99, codeLang: "cobol" },
      }),
    ).toMatchObject({
      completed: { b: 5 },
      prefs: { theme: "system", speed: 4, codeLang: "java" },
    });
  });
  it("round-trips export/import", () => {
    const s = {
      ...defaultState(),
      completed: { "big-o": 1 },
      notes: { "big-o": "σημείωση" },
      favorites: ["big-o"],
    };
    const r = parseImport(JSON.stringify(toExport(s)));
    expect(r.ok && r.state).toEqual(s);
  });
  it("rejects invalid imports with a Greek message", () => {
    expect(parseImport("{nope")).toMatchObject({ ok: false });
    expect(parseImport(JSON.stringify({ app: "other", state: {} }))).toMatchObject({ ok: false });
    expect(
      parseImport(JSON.stringify({ app: "algorithm-masterclass", state: { version: 999 } })),
    ).toMatchObject({ ok: false });
  });
  it("computes progress over given ids only", () => {
    const s = { ...defaultState(), completed: { a: 1, z: 2 } };
    expect(progressOf(s, ["a", "b"])).toEqual({ done: 1, total: 2, percent: 50 });
    expect(progressOf(s, [])).toEqual({ done: 0, total: 0, percent: 0 });
  });
});

describe("store (localStorage)", () => {
  beforeEach(() => {
    const mem = new Map<string, string>();
    (globalThis as unknown as { window: unknown }).window = {
      localStorage: {
        getItem: (k: string) => mem.get(k) ?? null,
        setItem: (k: string, v: string) => void mem.set(k, v),
      },
      addEventListener() {},
      removeEventListener() {},
    };
  });
  it("persists actions and survives a reload", async () => {
    const store = await import("@/lib/storage/store");
    store.__resetForTests();
    store.actions.toggleComplete("big-o");
    store.actions.setNote("big-o", "hello");
    store.actions.setPrefs({ codeLang: "python" });
    store.__resetForTests(); // simulate app restart
    const s = store.getState();
    expect(s.completed["big-o"]).toBeTypeOf("number");
    expect(s.notes["big-o"]).toBe("hello");
    expect(s.prefs.codeLang).toBe("python");
    store.actions.toggleComplete("big-o");
    store.actions.setNote("big-o", "  ");
    expect(store.getState().completed).toEqual({});
    expect(store.getState().notes).toEqual({});
  });
});

describe("search", () => {
  const docs: SearchDoc[] = [
    {
      id: "big-o",
      lessonId: "big-o",
      lessonTitle: "Big-O Notation",
      sectionTitle: "Foundations",
      heading: "",
      anchor: "",
      text: "Πώς μετράμε πολυπλοκότητα",
      keywords: ["πολυπλοκότητα", "complexity"],
    },
    {
      id: "big-o#x",
      lessonId: "big-o",
      lessonTitle: "Big-O Notation",
      sectionTitle: "Foundations",
      heading: "Χωρική πολυπλοκότητα",
      anchor: "x",
      text: "Space complexity και μνήμη",
      keywords: [],
    },
    {
      id: "sort",
      lessonId: "merge-sort",
      lessonTitle: "Merge Sort",
      sectionTitle: "Sorting",
      heading: "",
      anchor: "",
      text: "Ταξινόμηση",
      keywords: ["ταξινόμηση"],
    },
  ];
  const p = prepare(docs);
  it("is accent- and case-insensitive for Greek", () => {
    expect(normalize("Πολυπλοκότητας")).toBe("πολυπλοκοτητασ");
    expect(search(p, "ΠΟΛΥΠΛΟΚΟΤΗΤΑ").map((h) => h.doc.id)).toContain("big-o");
  });
  it("supports English terms and ranks titles first", () => {
    expect(search(p, "complexity")[0].doc.id).toBe("big-o");
    expect(search(p, "merge")[0].doc.id).toBe("sort");
  });
  it("requires all terms and handles empty queries", () => {
    expect(search(p, "")).toEqual([]);
    expect(search(p, "merge πολυπλοκότητα")).toEqual([]);
  });
});

describe("mdx text extraction", () => {
  const src = `import X from "y"\n\nIntro **bold**.\n\n## Πρώτη ενότητα\n\nText <Callout kind="tip" title="Τίτλος">inside</Callout>\n\n\`\`\`java\n## not a heading\n\`\`\`\n\n### Υπο-ενότητα\n\n| a | b |\n|---|---|\n| 1 | 2 |\n`;
  it("extracts toc ignoring code fences", () => {
    expect(extractToc(src)).toEqual([
      { level: 2, text: "Πρώτη ενότητα", id: "proti-enotita" },
      { level: 3, text: "Υπο-ενότητα", id: "ypo-enotita" },
    ]);
  });
  it("produces plain text", () => {
    expect(mdxToText('Hello **world** <Foo title="Τίτλος" />')).toBe("Hello world Τίτλος");
    expect(splitSections(src).map((s) => s.heading)).toEqual(["", "Πρώτη ενότητα", "Υπο-ενότητα"]);
  });
  it("slugify transliterates Greek", () => {
    expect(slugify("Ανάλυση πολυπλοκότητας O(n²)")).toBe("analysi-polyplokotitas-o-n");
  });
});
