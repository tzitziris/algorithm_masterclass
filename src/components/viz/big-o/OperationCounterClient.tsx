"use client";

import { useMemo, useState } from "react";
import { ArrayView } from "@/components/viz/ArrayView";
import { InputBar, parseNumberList, randomList, type ParseResult } from "@/components/viz/InputBar";
import { VizPlayer } from "@/components/viz/VizPlayer";
import {
  isSortedAsc,
  traceBinarySearch,
  traceFirst,
  traceHasDuplicatePair,
  traceSum,
} from "@/lib/algorithms/big-o/counting";
import type { HighlightedSample } from "@/lib/code/types";
import { cn } from "@/lib/utils";

export type AlgoKey = "first" | "binary" | "sum" | "pairs";

interface AlgoDef {
  label: string;
  cls: string;
  presets: { label: string; text: string }[];
  defaultText: string;
  hint: string;
}

const ALGOS: Record<AlgoKey, AlgoDef> = {
  first: {
    label: "first(a)",
    cls: "O(1)",
    defaultText: "7, 3, 9, 4",
    presets: [
      { label: "n = 4", text: "7, 3, 9, 4" },
      { label: "n = 12", text: "5, 8, 1, 9, 2, 6, 3, 7, 4, 0, 11, 10" },
      { label: "κενός", text: "" },
    ],
    hint: "Όσα στοιχεία κι αν δώσεις, ο μετρητής αναγνώσεων μένει 1.",
  },
  binary: {
    label: "binarySearch(a, x)",
    cls: "O(log n)",
    defaultText: "2, 5, 8, 12, 16, 23, 38, 56, 72, 91",
    presets: [
      { label: "n = 10", text: "2, 5, 8, 12, 16, 23, 38, 56, 72, 91" },
      { label: "n = 16", text: "1, 3, 4, 7, 9, 11, 14, 18, 21, 25, 30, 33, 37, 40, 44, 49" },
      { label: "αρνητικοί", text: "-20, -11, -5, -2, 0, 3, 8" },
      { label: "1 στοιχείο", text: "42" },
    ],
    hint: "Ο πίνακας πρέπει να είναι ταξινομημένος σε αύξουσα σειρά. Άλλαξε τον στόχο για να δεις επιτυχή ή αποτυχημένη αναζήτηση.",
  },
  sum: {
    label: "sum(a)",
    cls: "O(n)",
    defaultText: "4, -2, 7, 1, 3",
    presets: [
      { label: "n = 5", text: "4, -2, 7, 1, 3" },
      { label: "n = 10", text: "1, 2, 3, 4, 5, 6, 7, 8, 9, 10" },
      { label: "κενός", text: "" },
    ],
    hint: "Διπλασίασε το n και δες τις προσθέσεις να διπλασιάζονται.",
  },
  pairs: {
    label: "hasDuplicatePair(a)",
    cls: "O(n²)",
    defaultText: "3, 8, 1, 6, 4",
    presets: [
      { label: "χωρίς διπλότυπα", text: "3, 8, 1, 6, 4" },
      { label: "best case", text: "5, 5, 2, 9, 1, 7" },
      { label: "διπλότυπο στο τέλος", text: "2, 9, 4, 7, 1, 4" },
      { label: "n = 8", text: "8, 3, 6, 1, 7, 2, 5, 4" },
    ],
    hint: "Χωρίς διπλότυπα ελέγχονται όλα τα n(n−1)/2 ζεύγη: η χειρότερη περίπτωση.",
  },
};

const LEGEND = {
  first: [{ role: "active" as const, label: "Ανάγνωση" }],
  binary: [
    { role: "compare" as const, label: "Σύγκριση με mid" },
    { role: "done" as const, label: "Βρέθηκε" },
    { role: "dim" as const, label: "Εκτός εύρους (αποκλεισμένα)" },
  ],
  sum: [
    { role: "active" as const, label: "Τρέχον στοιχείο" },
    { role: "done" as const, label: "Ήδη προστέθηκε" },
  ],
  pairs: [
    { role: "active" as const, label: "a[i]" },
    { role: "compare" as const, label: "a[j]" },
    { role: "done" as const, label: "Ίσα (διπλότυπο)" },
  ],
};

export function OperationCounterClient({
  code,
  initial = "sum",
  only,
}: {
  code: Record<AlgoKey, HighlightedSample>;
  initial?: AlgoKey;
  only?: AlgoKey[];
}) {
  const keys = only ?? (Object.keys(ALGOS) as AlgoKey[]);
  const [algo, setAlgo] = useState<AlgoKey>(initial);
  const [texts, setTexts] = useState<Record<AlgoKey, string>>(() => ({
    first: ALGOS.first.defaultText,
    binary: ALGOS.binary.defaultText,
    sum: ALGOS.sum.defaultText,
    pairs: ALGOS.pairs.defaultText,
  }));
  const [target, setTarget] = useState(23);

  const values = useMemo(() => {
    const r = parseNumberList(texts[algo], { max: 16 });
    return r.ok ? r.value : [];
  }, [texts, algo]);

  const trace = useMemo(() => {
    switch (algo) {
      case "first":
        return traceFirst(values);
      case "binary":
        return traceBinarySearch(values, target);
      case "sum":
        return traceSum(values);
      case "pairs":
        return traceHasDuplicatePair(values);
    }
  }, [algo, values, target]);

  const parse = (t: string): ParseResult<number[]> => {
    const r = parseNumberList(t, { max: 16, min: algo === "binary" ? 1 : 0 });
    if (r.ok && algo === "binary" && !isSortedAsc(r.value))
      return {
        ok: false,
        error:
          "Η δυαδική αναζήτηση απαιτεί ταξινομημένο πίνακα (αύξουσα σειρά). Ταξινόμησέ τον πρώτα.",
      };
    return r;
  };

  const random = () => {
    const n = 4 + Math.floor(Math.random() * 9);
    const xs = randomList(n, algo === "pairs" ? 1 : -20, algo === "pairs" ? 12 : 60);
    if (algo === "binary") return [...new Set(xs)].sort((a, b) => a - b).join(", ");
    return xs.join(", ");
  };

  const def = ALGOS[algo];

  return (
    <VizPlayer
      title="Μετρητής πράξεων: τέσσερις αλγόριθμοι, τέσσερις κλάσεις"
      trace={trace}
      traceKey={`${algo}|${texts[algo]}|${target}`}
      code={code[algo]}
      legend={LEGEND[algo]}
      onReset={() => {
        setTexts((t) => ({ ...t, [algo]: def.defaultText }));
        setTarget(23);
      }}
      inputs={
        <div className="grid gap-3">
          {keys.length > 1 && (
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Αλγόριθμος">
              {keys.map((k) => (
                <button
                  key={k}
                  role="tab"
                  aria-selected={k === algo}
                  onClick={() => setAlgo(k)}
                  className={cn(
                    "flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[13px] transition-colors",
                    k === algo
                      ? "border-accent bg-accent-soft text-accent-text"
                      : "border-border bg-surface text-text-2 hover:border-border-strong",
                  )}
                >
                  <span className="font-mono">{ALGOS[k].label}</span>
                  <span className="bg-surface-2 text-muted rounded px-1.5 font-mono text-[11.5px]">
                    {ALGOS[k].cls}
                  </span>
                </button>
              ))}
            </div>
          )}
          <InputBar
            label="a ="
            text={texts[algo]}
            presets={def.presets}
            parse={parse}
            onApply={(_, t) => setTexts((s) => ({ ...s, [algo]: t }))}
            random={random}
            hint={def.hint}
          />
          {algo === "binary" && (
            <label className="text-muted flex items-center gap-2 text-[13px]">
              Στόχος x =
              <input
                type="number"
                value={target}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (Number.isInteger(v)) setTarget(v);
                }}
                className="border-border bg-surface text-text h-8 w-24 rounded-md border px-2 font-mono text-[13px]"
                aria-label="Στόχος αναζήτησης"
              />
            </label>
          )}
        </div>
      }
      render={(step) => <ArrayView state={step.state} />}
    />
  );
}
