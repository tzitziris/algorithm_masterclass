"use client";

import { Bookmark, Download, NotebookPen, RotateCcw, Star, Upload, X } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { SPEEDS } from "@/components/viz/PlaybackControls";
import { getLesson, lessonHref, READY_LESSONS, SECTIONS } from "@/curriculum/curriculum";
import { useStudyState } from "@/hooks/useStudyState";
import {
  CODE_LANG_LABEL,
  CODE_LANGS,
  parseImport,
  progressOf,
  toExport,
  type CodeLang,
  type ThemePref,
} from "@/lib/storage/schema";
import { actions, replaceState, resetState } from "@/lib/storage/store";

function Card({
  title,
  icon,
  children,
}: {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="border-border bg-surface rounded-2xl border p-5">
      <h2 className="text-text mb-3 flex items-center gap-2 text-[15px] font-semibold">
        {icon}
        {title}
      </h2>
      {children}
    </section>
  );
}

export function MyStudy() {
  const s = useStudyState();
  const fileRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLDialogElement>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  function exportJson() {
    const blob = new Blob([JSON.stringify(toExport(s), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `algorithm-masterclass-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg({ ok: true, text: "Το αρχείο προόδου δημιουργήθηκε." });
  }

  async function importJson(file: File) {
    const r = parseImport(await file.text());
    if (r.ok) {
      replaceState(r.state);
      setMsg({ ok: true, text: "Η πρόοδος εισήχθη επιτυχώς." });
    } else setMsg({ ok: false, text: r.error });
  }

  const notes = Object.entries(s.notes);

  return (
    <div className="mx-auto max-w-[1040px] px-4 py-8 sm:px-8">
      <h1 className="text-text text-[1.8rem] font-bold tracking-tight">Η μελέτη μου</h1>
      <p className="text-text-2 mt-1 text-[14.5px]">
        Όλα αποθηκεύονται τοπικά σε αυτόν τον browser. Τίποτα δεν στέλνεται πουθενά.
      </p>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Card title="Πρόοδος ανά ενότητα">
          <ul className="grid gap-2" data-testid="section-progress">
            {SECTIONS.map((sec) => {
              const ids = sec.lessons.filter((l) => l.status === "ready").map((l) => l.id);
              if (ids.length === 0) return null;
              const p = progressOf(s, ids);
              return (
                <li key={sec.id}>
                  <div className="flex justify-between text-[13px]">
                    <span className="text-text-2">{sec.title}</span>
                    <span className="tabular text-muted">
                      {p.done}/{p.total}
                    </span>
                  </div>
                  <div className="bg-surface-3 mt-1 h-1.5 overflow-hidden rounded-full">
                    <div
                      className="h-full rounded-full bg-[var(--viz-done)]"
                      style={{ width: `${p.percent}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="text-muted mt-3 text-[12.5px]">
            Σύνολο:{" "}
            {
              progressOf(
                s,
                READY_LESSONS.map((l) => l.id),
              ).done
            }{" "}
            / {READY_LESSONS.length} διαθέσιμα μαθήματα ολοκληρωμένα.
          </p>
        </Card>

        <Card title="Προτιμήσεις">
          <div className="grid gap-3 text-[14px]">
            <label className="flex items-center justify-between gap-3">
              <span className="text-text-2">Θέμα</span>
              <select
                value={s.prefs.theme}
                onChange={(e) => actions.setPrefs({ theme: e.target.value as ThemePref })}
                className="border-border bg-surface h-9 rounded-md border px-2"
              >
                <option value="system">Σύστημα</option>
                <option value="light">Φωτεινό</option>
                <option value="dark">Σκοτεινό</option>
              </select>
            </label>
            <label className="flex items-center justify-between gap-3">
              <span className="text-text-2">Γλώσσα κώδικα</span>
              <select
                value={s.prefs.codeLang}
                onChange={(e) => actions.setPrefs({ codeLang: e.target.value as CodeLang })}
                className="border-border bg-surface h-9 rounded-md border px-2"
              >
                {CODE_LANGS.map((l) => (
                  <option key={l} value={l}>
                    {CODE_LANG_LABEL[l]}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center justify-between gap-3">
              <span className="text-text-2">Ταχύτητα animation</span>
              <select
                value={s.prefs.speed}
                onChange={(e) => actions.setPrefs({ speed: Number(e.target.value) })}
                className="border-border bg-surface h-9 rounded-md border px-2"
              >
                {SPEEDS.map((v) => (
                  <option key={v} value={v}>
                    {v}×
                  </option>
                ))}
              </select>
            </label>
          </div>
        </Card>

        <Card title="Αγαπημένα" icon={<Star size={16} className="text-[var(--c-analogy)]" />}>
          {s.favorites.length === 0 ? (
            <p className="text-muted text-[13.5px]">
              Πάτησε «Αγαπημένο» σε ένα μάθημα για να εμφανιστεί εδώ.
            </p>
          ) : (
            <ul className="grid gap-1">
              {s.favorites.map((id) => (
                <li key={id} className="flex items-center gap-2">
                  <Link
                    className="text-accent-text text-[14px] hover:underline"
                    href={lessonHref(id)}
                  >
                    {getLesson(id)?.title ?? id}
                  </Link>
                  <button
                    onClick={() => actions.toggleFavorite(id)}
                    className="text-muted hover:text-text ml-auto p-1"
                    aria-label="Αφαίρεση από αγαπημένα"
                  >
                    <X size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Σελιδοδείκτες" icon={<Bookmark size={16} className="text-accent" />}>
          {s.bookmarks.length === 0 ? (
            <p className="text-muted text-[13.5px]">
              Πρόσθεσε σελιδοδείκτη σε μάθημα ή σε ενότητα του (από τα περιεχόμενα δεξιά).
            </p>
          ) : (
            <ul className="grid gap-1">
              {s.bookmarks.map((b) => (
                <li key={b.lessonId + b.anchor} className="flex items-center gap-2 text-[14px]">
                  <Link
                    className="text-accent-text hover:underline"
                    href={lessonHref(b.lessonId, b.anchor || undefined)}
                  >
                    {getLesson(b.lessonId)?.title ?? b.lessonId}
                    {b.anchor && <span className="text-muted"> › {b.label}</span>}
                  </Link>
                  <button
                    onClick={() => actions.toggleBookmark(b.lessonId, b.anchor, b.label)}
                    className="text-muted hover:text-text ml-auto p-1"
                    aria-label="Αφαίρεση σελιδοδείκτη"
                  >
                    <X size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Σημειώσεις" icon={<NotebookPen size={16} className="text-accent" />}>
          {notes.length === 0 ? (
            <p className="text-muted text-[13.5px]">
              Οι σημειώσεις που γράφεις στο τέλος κάθε μαθήματος εμφανίζονται εδώ.
            </p>
          ) : (
            <ul className="grid gap-3">
              {notes.map(([id, text]) => (
                <li key={id}>
                  <Link
                    className="text-accent-text text-[14px] font-medium hover:underline"
                    href={lessonHref(id, "notes")}
                  >
                    {getLesson(id)?.title ?? id}
                  </Link>
                  <p className="text-text-2 mt-0.5 line-clamp-3 text-[13px] whitespace-pre-wrap">
                    {text}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Δεδομένα">
          <div className="flex flex-wrap gap-2">
            <Button onClick={exportJson} data-testid="export-btn">
              <Download size={15} /> Export σε JSON
            </Button>
            <Button onClick={() => fileRef.current?.click()}>
              <Upload size={15} /> Import από JSON
            </Button>
            <Button
              variant="ghost"
              className="text-[var(--c-mistake)]"
              onClick={() => confirmRef.current?.showModal()}
            >
              <RotateCcw size={15} /> Reset προόδου
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              data-testid="import-input"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void importJson(f);
                e.target.value = "";
              }}
            />
          </div>
          {msg && (
            <p
              role="status"
              className={
                msg.ok
                  ? "mt-3 text-[13px] text-[var(--viz-done)]"
                  : "mt-3 text-[13px] text-[var(--c-mistake)]"
              }
            >
              {msg.text}
            </p>
          )}
        </Card>
      </div>

      <dialog
        ref={confirmRef}
        className="border-border bg-surface text-text m-auto w-[min(420px,calc(100vw-24px))] rounded-2xl border p-5 shadow-2xl backdrop:bg-black/40"
      >
        <h2 className="text-[16px] font-semibold">Reset όλης της προόδου;</h2>
        <p className="text-text-2 mt-2 text-[14px]">
          Θα διαγραφούν ολοκληρωμένα μαθήματα, αγαπημένα, σελιδοδείκτες, σημειώσεις, απαντήσεις και
          προτιμήσεις. Δεν αναιρείται — κάνε πρώτα export αν θέλεις αντίγραφο.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button onClick={() => confirmRef.current?.close()}>Ακύρωση</Button>
          <Button
            variant="danger"
            onClick={() => {
              resetState();
              confirmRef.current?.close();
              setMsg({ ok: true, text: "Η πρόοδος μηδενίστηκε." });
            }}
          >
            Ναι, διαγραφή
          </Button>
        </div>
      </dialog>
    </div>
  );
}
