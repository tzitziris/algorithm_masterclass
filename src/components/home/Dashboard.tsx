"use client";

import { ArrowRight, Bookmark, Check, PlayCircle, Star } from "lucide-react";
import Link from "next/link";
import { getLesson, LESSONS, lessonHref, READY_LESSONS, SECTIONS } from "@/curriculum/curriculum";
import { useHydrated, useStudyState } from "@/hooks/useStudyState";
import { progressOf } from "@/lib/storage/schema";
import { cn } from "@/lib/utils";

export function Dashboard() {
  const s = useStudyState();
  const hydrated = useHydrated();
  const readyIds = READY_LESSONS.map((l) => l.id);
  const overall = progressOf(s, readyIds);
  const last = s.lastLesson ? getLesson(s.lastLesson) : undefined;
  const firstUndone = READY_LESSONS.find((l) => !(l.id in s.completed));
  const resume = last && last.status === "ready" ? last : (firstUndone ?? READY_LESSONS[0]);
  const resumeStep = resume ? s.lastStep[resume.id] : undefined;

  return (
    <div className="mx-auto max-w-[1040px] px-4 py-8 sm:px-8 lg:py-10">
      <section className="grid gap-4 md:grid-cols-[1.4fr_1fr]">
        <div className="border-border bg-surface rounded-2xl border p-5">
          <div className="text-muted text-[12px] font-semibold tracking-wide uppercase">
            {hydrated && last ? "Συνέχισε από εκεί που σταμάτησες" : "Ξεκίνα από εδώ"}
          </div>
          {resume && (
            <>
              <h1 className="text-text mt-1 text-[1.6rem] font-bold tracking-tight">
                {resume.title}
              </h1>
              <p className="text-text-2 mt-1 font-serif text-[1.02rem]">{resume.summary}</p>
              <Link
                href={lessonHref(
                  resume.id,
                  resumeStep !== undefined ? `step-${resumeStep + 1}` : undefined,
                )}
                className="bg-accent mt-4 inline-flex h-10 items-center gap-2 rounded-lg px-4 text-[14px] font-medium text-white hover:brightness-110 dark:text-[#0f1114]"
                data-testid="resume-link"
              >
                <PlayCircle size={17} />
                {hydrated && resumeStep !== undefined
                  ? `Συνέχεια · βήμα ${resumeStep + 1}`
                  : "Άνοιγμα μαθήματος"}
              </Link>
            </>
          )}
        </div>
        <div className="border-border bg-surface rounded-2xl border p-5">
          <div className="text-muted text-[12px] font-semibold tracking-wide uppercase">
            Η πρόοδός σου
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="tabular text-text text-[2.2rem] font-bold">{overall.percent}%</span>
            <span className="text-muted text-[13.5px]">
              {overall.done} από {overall.total} διαθέσιμα μαθήματα
            </span>
          </div>
          <div className="bg-surface-3 mt-2 h-1.5 overflow-hidden rounded-full">
            <div
              className="h-full rounded-full bg-[var(--viz-done)]"
              style={{ width: `${overall.percent}%` }}
            />
          </div>
          <div className="text-text-2 mt-4 flex gap-4 text-[13px]">
            <span className="flex items-center gap-1">
              <Star size={14} className="text-[var(--c-analogy)]" /> {s.favorites.length} αγαπημένα
            </span>
            <span className="flex items-center gap-1">
              <Bookmark size={14} className="text-accent" /> {s.bookmarks.length} σελιδοδείκτες
            </span>
          </div>
          <Link
            href="/me/"
            className="text-accent-text mt-3 inline-flex items-center gap-1 text-[13px] hover:underline"
          >
            Λεπτομέρειες, σημειώσεις & ρυθμίσεις <ArrowRight size={13} />
          </Link>
        </div>
      </section>

      <section className="mt-10">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-text text-[1.15rem] font-semibold">Η ύλη</h2>
          <span className="text-muted text-[13px]">
            {SECTIONS.length} ενότητες · {LESSONS.length} μαθήματα
          </span>
        </div>
        <ol className="grid gap-3 sm:grid-cols-2">
          {SECTIONS.map((sec, i) => {
            const ready = sec.lessons.filter((l) => l.status === "ready");
            const p = progressOf(
              s,
              ready.map((l) => l.id),
            );
            return (
              <li key={sec.id} className="border-border bg-surface rounded-xl border p-4">
                <div className="flex items-baseline gap-2">
                  <span className="tabular text-muted text-[12px]">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="text-text font-semibold">{sec.title}</h3>
                  <span className="tabular text-muted ml-auto text-[12px]">
                    {ready.length > 0
                      ? `${p.done}/${ready.length}`
                      : `${sec.lessons.length} μαθήματα`}
                  </span>
                </div>
                <p className="text-muted mt-0.5 text-[13px]">{sec.subtitle}</p>
                <ul className="mt-2.5 flex flex-wrap gap-1.5">
                  {sec.lessons.map((l) =>
                    l.status === "ready" ? (
                      <li key={l.id}>
                        <Link
                          href={lessonHref(l.id)}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[12.5px] transition-colors",
                            l.id in s.completed
                              ? "text-text-2 border-[color-mix(in_srgb,var(--viz-done)_40%,transparent)]"
                              : "border-accent/40 bg-accent-soft text-accent-text hover:brightness-95",
                          )}
                        >
                          {l.id in s.completed && (
                            <Check size={12} className="text-[var(--viz-done)]" />
                          )}
                          {l.title}
                        </Link>
                      </li>
                    ) : (
                      <li
                        key={l.id}
                        className="border-border text-muted rounded-md border border-dashed px-2 py-0.5 text-[12.5px]"
                        title="Σε προετοιμασία"
                      >
                        {l.title}
                      </li>
                    ),
                  )}
                </ul>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
