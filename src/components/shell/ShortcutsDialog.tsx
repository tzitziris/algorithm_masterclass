"use client";

import { useEffect, useRef } from "react";
import { Kbd } from "@/components/ui/Button";

const GROUPS: { title: string; items: [string[], string][] }[] = [
  {
    title: "Γενικά",
    items: [
      [["⌘", "K"], "Αναζήτηση (ή Ctrl K)"],
      [["/"], "Αναζήτηση"],
      [["["], "Προηγούμενο μάθημα"],
      [["]"], "Επόμενο μάθημα"],
      [["?"], "Αυτή η λίστα"],
      [["\\"], "Απόκρυψη / εμφάνιση ύλης"],
    ],
  },
  {
    title: "Οπτική εκμάθηση (χώρος μαθήματος)",
    items: [
      [["←"], "Προηγούμενο βήμα του μαθήματος"],
      [["→"], "Επόμενο βήμα του μαθήματος"],
      [["Space"], "Εκτέλεση / παύση αλγορίθμου"],
      [["+"], "Διπλασιασμός του n"],
      [["−"], "Υποδιπλασιασμός του n"],
      [["F"], "Πλήρης οθόνη"],
    ],
  },
  {
    title: "Εργαστήριο (όταν η οπτικοποίηση έχει focus)",
    items: [
      [["Space"], "Play / Pause"],
      [["←"], "Προηγούμενο βήμα"],
      [["→"], "Επόμενο βήμα"],
      [["Home"], "Πρώτο βήμα"],
      [["End"], "Τελευταίο βήμα"],
      [["R"], "Restart"],
      [["F"], "Πλήρης οθόνη"],
    ],
  },
];

export function ShortcutsDialog({ open, onClose }: { open: boolean; onClose(): void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    else if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="border-border bg-surface text-text m-auto w-[min(480px,calc(100vw-24px))] rounded-2xl border p-5 shadow-2xl backdrop:bg-black/40"
      aria-label="Συντομεύσεις πληκτρολογίου"
    >
      <h2 className="mb-3 text-[16px] font-semibold">Συντομεύσεις πληκτρολογίου</h2>
      {GROUPS.map((g) => (
        <div key={g.title} className="mb-4">
          <div className="text-muted mb-1.5 text-[12px] font-semibold tracking-wide uppercase">
            {g.title}
          </div>
          <ul className="grid gap-1.5">
            {g.items.map(([keys, label]) => (
              <li key={label} className="flex items-center justify-between text-[13.5px]">
                <span className="text-text-2">{label}</span>
                <span className="flex gap-1">
                  {keys.map((k) => (
                    <Kbd key={k}>{k}</Kbd>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <form method="dialog" className="text-right">
        <button className="border-border hover:bg-surface-2 h-8 rounded-md border px-3 text-[13px]">
          Κλείσιμο
        </button>
      </form>
    </dialog>
  );
}
