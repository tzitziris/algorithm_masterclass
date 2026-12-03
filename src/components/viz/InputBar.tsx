"use client";

import { Dices } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export type ParseResult<T> = { ok: true; value: T } | { ok: false; error: string };

interface Props<T> {
  label: string;
  /** Current input as text (controlled by the parent). */
  text: string;
  presets: { label: string; text: string }[];
  parse(text: string): ParseResult<T>;
  onApply(value: T, text: string): void;
  random?: () => string;
  hint?: string;
}

/** Preset / custom / random input selector shared by all visualisations. */
export function InputBar<T>({ label, text, presets, parse, onApply, random, hint }: Props<T>) {
  const [draft, setDraft] = useState(text);
  const [syncedText, setSyncedText] = useState(text);
  const [error, setError] = useState<string | null>(null);

  // Parent changed the input (preset / reset) -> refresh the draft.
  if (syncedText !== text) {
    setSyncedText(text);
    setDraft(text);
    setError(null);
  }

  function apply(t: string) {
    const r = parse(t);
    if (r.ok) {
      setError(null);
      onApply(r.value, t);
    } else setError(r.error);
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-muted mr-1 text-[12px] font-semibold tracking-wide uppercase">
          Είσοδος
        </span>
        {presets.map((p) => (
          <button
            key={p.label}
            onClick={() => apply(p.text)}
            className={cn(
              "h-7 rounded-full border px-2.5 text-[12.5px] transition-colors",
              p.text === text
                ? "border-accent bg-accent-soft text-accent-text"
                : "border-border bg-surface text-text-2 hover:border-border-strong",
            )}
          >
            {p.label}
          </button>
        ))}
        {random && (
          <Button size="sm" variant="ghost" onClick={() => apply(random())} title="Τυχαία είσοδος">
            <Dices size={14} /> Τυχαίο
          </Button>
        )}
      </div>
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          apply(draft);
        }}
      >
        <label className="text-muted flex min-w-0 flex-1 items-center gap-2 text-[13px]">
          <span className="shrink-0">{label}</span>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className={cn(
              "bg-surface text-text h-8 min-w-0 flex-1 rounded-md border px-2 font-mono text-[13px]",
              error ? "border-[var(--c-mistake)]" : "border-border",
            )}
            aria-invalid={!!error}
            aria-describedby={error ? "input-error" : undefined}
            spellCheck={false}
          />
        </label>
        <Button size="sm" variant="secondary" type="submit">
          Εφαρμογή
        </Button>
      </form>
      {error ? (
        <p id="input-error" role="alert" className="text-[12.5px] text-[var(--c-mistake)]">
          {error}
        </p>
      ) : (
        hint && <p className="text-muted text-[12px]">{hint}</p>
      )}
    </div>
  );
}

/** Parse "3, 1, 4" into numbers with validation. */
export function parseNumberList(
  text: string,
  {
    min = 0,
    max = 20,
    lo = -999,
    hi = 999,
  }: { min?: number; max?: number; lo?: number; hi?: number } = {},
): ParseResult<number[]> {
  const t = text.trim();
  if (t === "")
    return min === 0
      ? { ok: true, value: [] }
      : { ok: false, error: `Δώσε τουλάχιστον ${min} αριθμούς.` };
  const parts = t.split(/[\s,;]+/).filter(Boolean);
  const nums = parts.map(Number);
  const bad = parts.find((p, i) => !Number.isInteger(nums[i]));
  if (bad !== undefined) return { ok: false, error: `Το «${bad}» δεν είναι ακέραιος αριθμός.` };
  if (nums.length < min) return { ok: false, error: `Δώσε τουλάχιστον ${min} αριθμούς.` };
  if (nums.length > max)
    return { ok: false, error: `Έως ${max} αριθμοί για να χωρά η οπτικοποίηση.` };
  const out = nums.find((n) => n < lo || n > hi);
  if (out !== undefined)
    return { ok: false, error: `Οι τιμές πρέπει να είναι από ${lo} έως ${hi}.` };
  return { ok: true, value: nums };
}

/** Deterministic-per-call random integers (UI only; traces stay deterministic for a given input). */
export function randomList(n: number, lo: number, hi: number): number[] {
  return Array.from({ length: n }, () => lo + Math.floor(Math.random() * (hi - lo + 1)));
}
