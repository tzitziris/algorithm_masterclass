import { ArrowLeft, ArrowRight, Clock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ComponentType } from "react";
import { CompleteToggle, LessonActions } from "@/components/lesson/LessonActions";
import { LessonProvider } from "@/components/lesson/LessonContext";
import { Notes } from "@/components/lesson/Notes";
import { Toc } from "@/components/lesson/Toc";
import type { LessonExtra } from "@/content/types";
import { getLesson, getNeighbors, lessonHref, READY_LESSONS } from "@/curriculum/curriculum";
import { readLessonSource } from "@/lib/search/build";
import { extractToc } from "@/lib/search/mdx-text";

export const dynamicParams = false;

export function generateStaticParams() {
  return READY_LESSONS.map((l) => ({ lesson: l.id }));
}

export async function generateMetadata({ params }: PageProps<"/learn/[lesson]">): Promise<Metadata> {
  const { lesson } = await params;
  const meta = getLesson(lesson);
  return meta ? { title: meta.title, description: meta.summary } : {};
}

export default async function LessonPage({ params }: PageProps<"/learn/[lesson]">) {
  const { lesson: id } = await params;
  const lesson = getLesson(id);
  if (!lesson || lesson.status !== "ready") notFound();

  const mod = (await import(`@/content/lessons/${id}.mdx`)) as { default: ComponentType; meta?: LessonExtra };
  const Content = mod.default;
  const extra = mod.meta ?? {};
  const toc = extractToc(readLessonSource(id));
  const { prev, next } = getNeighbors(id);
  const lessonNo = lesson.section.lessons.findIndex((l) => l.id === id) + 1;

  return (
    <LessonProvider lessonId={id}>
      <div className="flex gap-10 px-4 py-6 sm:px-8 lg:py-8 xl:pr-6">
        <article className="mx-auto w-full max-w-[860px] min-w-0">
          <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-[13px] text-muted">
            <Link href="/" className="hover:text-text">
              Αρχική
            </Link>
            <span aria-hidden>/</span>
            <span>{lesson.section.title}</span>
            <span aria-hidden>/</span>
            <span className="text-text-2" aria-current="page">
              {lesson.title}
            </span>
          </nav>

          <header className="mb-6">
            <div className="mb-1 text-[12.5px] font-semibold tracking-wide text-accent-text uppercase">
              {lesson.section.title} · Μάθημα {lessonNo}
            </div>
            <h1 className="text-[2rem] leading-tight font-bold tracking-tight text-text sm:text-[2.25rem]">{lesson.title}</h1>
            <p className="mt-2 font-serif text-[1.1rem] leading-relaxed text-text-2">{lesson.summary}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <LessonActions lessonId={id} title={lesson.title} />
              {extra.minutes && (
                <span className="flex items-center gap-1 text-[13px] text-muted">
                  <Clock size={14} aria-hidden /> ~{extra.minutes}′ μελέτη
                </span>
              )}
            </div>
            {(extra.goals?.length || extra.prerequisites?.length) && (
              <div className="mt-5 grid gap-4 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-[1fr_auto]">
                {extra.goals && (
                  <div>
                    <div className="mb-1.5 text-[12px] font-semibold tracking-wide text-muted uppercase">Στο τέλος θα μπορείς να</div>
                    <ul className="grid gap-1 text-[14px] text-text-2">
                      {extra.goals.map((g) => (
                        <li key={g} className="flex gap-2">
                          <span className="text-[var(--viz-done)]" aria-hidden>
                            ✓
                          </span>
                          {g}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {extra.prerequisites && extra.prerequisites.length > 0 && (
                  <div className="sm:max-w-[220px]">
                    <div className="mb-1.5 text-[12px] font-semibold tracking-wide text-muted uppercase">Προαπαιτούμενα</div>
                    <ul className="grid gap-1 text-[14px]">
                      {extra.prerequisites.map((p) => {
                        const pl = getLesson(p);
                        return (
                          <li key={p}>
                            {pl?.status === "ready" ? (
                              <Link className="text-accent-text hover:underline" href={lessonHref(p)}>
                                {pl.title}
                              </Link>
                            ) : (
                              <span className="text-text-2">{pl?.title ?? p}</span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </header>

          <div className="prose max-w-none">
            <Content />
          </div>

          <Notes lessonId={id} />

          <div className="mt-8 flex flex-col items-center gap-3 rounded-2xl border border-border bg-surface p-5 text-center">
            <p className="text-[14px] text-text-2">Τελείωσες τη μελέτη αυτού του μαθήματος;</p>
            <CompleteToggle lessonId={id} />
          </div>

          <nav className="mt-6 grid gap-3 sm:grid-cols-2" aria-label="Πλοήγηση μαθημάτων">
            {prev ? (
              <Link href={lessonHref(prev.id)} className="group rounded-xl border border-border bg-surface p-4 hover:border-border-strong">
                <div className="flex items-center gap-1 text-[12px] text-muted">
                  <ArrowLeft size={13} /> Προηγούμενο
                </div>
                <div className="font-semibold text-text group-hover:text-accent-text">{prev.title}</div>
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link href={lessonHref(next.id)} className="group rounded-xl border border-border bg-surface p-4 text-right hover:border-border-strong">
                <div className="flex items-center justify-end gap-1 text-[12px] text-muted">
                  Επόμενο <ArrowRight size={13} />
                </div>
                <div className="font-semibold text-text group-hover:text-accent-text">{next.title}</div>
              </Link>
            )}
          </nav>
        </article>

        <aside className="sticky top-20 hidden h-fit max-h-[calc(100dvh-100px)] w-[230px] shrink-0 overflow-y-auto xl:block">
          <Toc items={toc} lessonId={id} />
          {extra.complexity && (
            <div className="mt-6 rounded-xl border border-border bg-surface p-3">
              <div className="mb-2 text-[11.5px] font-semibold tracking-wide text-muted uppercase">Complexity</div>
              <dl className="grid gap-1.5 text-[12.5px]">
                {extra.complexity.map((c) => (
                  <div key={c.label} className="flex items-baseline justify-between gap-2">
                    <dt className="text-text-2">{c.label}</dt>
                    <dd className="font-mono font-semibold text-text">{c.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          {extra.concepts && (
            <div className="mt-4 rounded-xl border border-border bg-surface p-3">
              <div className="mb-2 text-[11.5px] font-semibold tracking-wide text-muted uppercase">Βασικές έννοιες</div>
              <ul className="flex flex-wrap gap-1">
                {extra.concepts.map((c) => (
                  <li key={c} className="rounded-md bg-surface-2 px-1.5 py-0.5 text-[12px] text-text-2">
                    {c}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </LessonProvider>
  );
}
