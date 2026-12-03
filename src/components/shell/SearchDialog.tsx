"use client";

import { FileText, Hash, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { lessonHref } from "@/curriculum/curriculum";
import { prepare, search } from "@/lib/search/query";
import type { SearchDoc } from "@/lib/search/types";
import { cn } from "@/lib/utils";
import { Kbd } from "@/components/ui/Button";

let indexPromise: Promise<SearchDoc[]> | null = null;
function loadIndex(): Promise<SearchDoc[]> {
  indexPromise ??= fetch("/search-index.json")
    .then((r) => (r.ok ? r.json() : []))
    .catch(() => {
      indexPromise = null;
      return [];
    });
  return indexPromise;
}

export function SearchDialog({ open, onClose }: { open: boolean; onClose(): void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [docs, setDocs] = useState<SearchDoc[]>([]);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      inputRef.current?.select();
      void loadIndex().then(setDocs);
    } else if (!open && d.open) d.close();
  }, [open]);

  const prepared = useMemo(() => prepare(docs), [docs]);
  const hits = useMemo(() => search(prepared, q, 30), [prepared, q]);

  function go(i: number) {
    const h = hits[i];
    if (!h) return;
    onClose();
    router.push(lessonHref(h.doc.lessonId, h.doc.anchor || undefined));
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="border-border bg-surface text-text m-auto mt-[10vh] w-[min(640px,calc(100vw-24px))] rounded-2xl border p-0 shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-[2px]"
      aria-label="Αναζήτηση"
    >
      <div className="border-border flex items-center gap-2.5 border-b px-4">
        <Search size={18} className="text-muted" aria-hidden />
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setSel(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setSel((s) => Math.min(hits.length - 1, s + 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setSel((s) => Math.max(0, s - 1));
            } else if (e.key === "Enter") {
              e.preventDefault();
              go(sel);
            }
          }}
          placeholder="Αναζήτηση: αλγόριθμοι, έννοιες, δομές… (ελληνικά ή αγγλικά)"
          className="placeholder:text-muted h-13 flex-1 bg-transparent text-[15px] outline-none"
          aria-label="Όρος αναζήτησης"
          aria-controls="search-results"
          aria-activedescendant={hits[sel] ? `sr-${sel}` : undefined}
          role="combobox"
          aria-expanded={hits.length > 0}
          data-testid="search-input"
        />
        <Kbd>Esc</Kbd>
      </div>
      <ul
        id="search-results"
        role="listbox"
        className="max-h-[56vh] overflow-y-auto p-2"
        data-testid="search-results"
      >
        {q.trim() === "" && (
          <li className="text-muted px-3 py-6 text-center text-[13.5px]">
            Γράψε για να αναζητήσεις σε όλα τα διαθέσιμα μαθήματα.
          </li>
        )}
        {q.trim() !== "" && hits.length === 0 && (
          <li className="text-muted px-3 py-6 text-center text-[13.5px]">
            Δεν βρέθηκαν αποτελέσματα για «{q}».
          </li>
        )}
        {hits.map((h, i) => (
          <li
            key={h.doc.id}
            id={`sr-${i}`}
            role="option"
            aria-selected={i === sel}
            onMouseEnter={() => setSel(i)}
            onClick={() => go(i)}
            className={cn(
              "flex cursor-pointer gap-3 rounded-lg px-3 py-2.5",
              i === sel && "bg-accent-soft",
            )}
          >
            {h.doc.heading ? (
              <Hash size={16} className="text-muted mt-0.5 shrink-0" />
            ) : (
              <FileText size={16} className="text-muted mt-0.5 shrink-0" />
            )}
            <div className="min-w-0">
              <div className="text-text text-[14px] font-medium">
                {h.doc.lessonTitle}
                {h.doc.heading && <span className="text-muted"> › {h.doc.heading}</span>}
              </div>
              <div className="text-muted line-clamp-2 text-[12.5px]">{h.snippet}</div>
            </div>
            <span className="text-muted ml-auto shrink-0 self-start text-[11px]">
              {h.doc.sectionTitle}
            </span>
          </li>
        ))}
      </ul>
    </dialog>
  );
}
