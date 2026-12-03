"use client";

import { RotateCcw, Undo2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import {
  addrOf,
  emptyMemory,
  traceProgram,
  type Instr,
  type MemState,
} from "@/lib/algorithms/memory/machine";
import { MemoryBoard } from "./MemoryBoard";

const AT = { x: addrOf(2), y: addrOf(9), p: addrOf(5), q: addrOf(0) } as const;

type OpId =
  | "setX"
  | "setY"
  | "pX"
  | "pY"
  | "qP"
  | "pNull"
  | "qNull"
  | "readP"
  | "readQ"
  | "writeP"
  | "writeQ";

/**
 * Pointer sandbox: apply operations in any order and watch the memory.
 * Every click appends an instruction and the whole program is re-run on
 * the same machine the lesson uses, so errors (null dereference) behave
 * exactly as in the visual lesson.
 */
export function PointerLab() {
  const [program, setProgram] = useState<Instr[]>([]);
  const [value, setValue] = useState(13);
  const { trace, after } = useMemo(() => traceProgram(program), [program]);
  const last = trace[trace.length - 1];
  const state: MemState = last?.state ?? emptyMemory();
  const halted = after.length < program.length || !!last?.state.focus.error;
  const vars = after[after.length - 1]?.vars ?? {};
  const kindOf = (n: string) => {
    const a = vars[n];
    const st = after[after.length - 1];
    return a === undefined || !st ? undefined : st.cells.find((c) => c.addr === a)?.kind;
  };

  const ops: { id: OpId; label: string; instr: () => Instr; enabled: boolean }[] = [
    {
      id: "setX",
      label: `x ← ${value}`,
      instr: () => ({ op: "set", name: "x", at: AT.x, value }),
      enabled: true,
    },
    {
      id: "setY",
      label: `y ← ${value}`,
      instr: () => ({ op: "set", name: "y", at: AT.y, value }),
      enabled: true,
    },
    {
      id: "pX",
      label: "p ← &x",
      instr: () => ({ op: "addressOf", name: "p", at: AT.p, of: "x" }),
      enabled: kindOf("x") === "int",
    },
    {
      id: "pY",
      label: "p ← &y",
      instr: () => ({ op: "addressOf", name: "p", at: AT.p, of: "y" }),
      enabled: kindOf("y") === "int",
    },
    {
      id: "qP",
      label: "q ← p",
      instr: () => ({ op: "copy", name: "q", at: AT.q, from: "p" }),
      enabled: kindOf("p") !== undefined,
    },
    {
      id: "pNull",
      label: "p ← null",
      instr: () => ({ op: "null", name: "p" }),
      enabled: kindOf("p") !== undefined,
    },
    {
      id: "qNull",
      label: "q ← null",
      instr: () => ({ op: "null", name: "q" }),
      enabled: kindOf("q") !== undefined,
    },
    {
      id: "readP",
      label: "διάβασε *p",
      instr: () => ({ op: "load", ptr: "p" }),
      enabled: kindOf("p") !== undefined,
    },
    {
      id: "readQ",
      label: "διάβασε *q",
      instr: () => ({ op: "load", ptr: "q" }),
      enabled: kindOf("q") !== undefined,
    },
    {
      id: "writeP",
      label: `*p ← ${value}`,
      instr: () => ({ op: "store", ptr: "p", value }),
      enabled: kindOf("p") !== undefined,
    },
    {
      id: "writeQ",
      label: `*q ← ${value}`,
      instr: () => ({ op: "store", ptr: "q", value }),
      enabled: kindOf("q") !== undefined,
    },
  ];

  return (
    <figure
      className="not-prose border-border bg-surface my-6 overflow-hidden rounded-2xl border"
      data-testid="pointer-lab"
    >
      <figcaption className="border-border flex flex-wrap items-center gap-2 border-b px-4 py-2.5">
        <span className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
          Εργαστήριο δεικτών
        </span>
        <label className="text-muted ml-auto flex items-center gap-1.5 text-[13px]">
          τιμή
          <input
            type="number"
            value={value}
            onChange={(e) =>
              setValue(Math.max(-99, Math.min(999, Math.round(Number(e.target.value) || 0))))
            }
            className="border-border bg-bg text-text h-8 w-20 rounded-md border px-2 font-mono text-[13px]"
            aria-label="Τιμή για εγγραφή"
          />
        </label>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setProgram((p) => p.slice(0, -1))}
          disabled={program.length === 0}
        >
          <Undo2 size={14} /> Αναίρεση
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setProgram([])}
          disabled={program.length === 0}
        >
          <RotateCcw size={14} /> Reset
        </Button>
      </figcaption>
      <div className="stage-grid relative h-[440px]">
        <MemoryBoard state={state} tick={String(trace.length)} />
      </div>
      <div className="border-border grid gap-3 border-t p-4">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Πράξεις">
          {ops.map((o) => (
            <button
              key={o.id}
              onClick={() => setProgram((p) => [...p, o.instr()])}
              disabled={!o.enabled || halted}
              className="border-border bg-surface-2 text-text hover:border-accent h-8 rounded-lg border px-2.5 font-mono text-[12.5px] disabled:opacity-35"
              data-testid={`op-${o.id}`}
            >
              {o.label}
            </button>
          ))}
        </div>
        <p
          className="text-text-2 min-h-[2.6em] text-[13.5px] leading-relaxed"
          aria-live="polite"
          data-testid="lab-message"
        >
          {last ? (
            <RichText text={last.message} />
          ) : (
            "Ξεκίνα με «x ← τιμή». Μετά φτιάξε δείκτες και δοκίμασε να αλλάξεις το x χωρίς να το γράψεις."
          )}
          {halted && " Πάτα «Αναίρεση» για να συνεχίσεις."}
        </p>
        {program.length > 0 && (
          <div
            className="text-muted flex flex-wrap gap-1 text-[12px]"
            role="list"
            aria-label="Πρόγραμμα"
          >
            {program.map((ins, k) => (
              <span
                key={k}
                role="listitem"
                className="bg-surface-2 rounded px-1.5 py-0.5 font-mono"
              >
                {k + 1}. {describeInstr(ins)}
              </span>
            ))}
          </div>
        )}
      </div>
    </figure>
  );
}

function describeInstr(i: Instr): string {
  switch (i.op) {
    case "set":
      return `${i.name} ← ${i.value}`;
    case "addressOf":
      return `${i.name} ← &${i.of}`;
    case "copy":
      return `${i.name} ← ${i.from}`;
    case "null":
      return `${i.name} ← null`;
    case "load":
      return `*${i.ptr}`;
    case "store":
      return `*${i.ptr} ← ${i.value}`;
    default:
      return i.op;
  }
}
