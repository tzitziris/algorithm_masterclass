import { ArrowLeft, ArrowRight, Clock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ComponentType } from "react";
import { CompleteToggle } from "@/components/lesson/LessonActions";
import { Notes } from "@/components/lesson/Notes";
import { LessonBookmarks } from "@/components/lesson/LessonBookmarks";
import { Toc } from "@/components/lesson/Toc";
import type { LessonExtra } from "@/content/types";
import {
  CONTENT_TABS,
  getLesson,
  getNeighbors,
  LESSON_TABS,
  lessonHref,
  READY_LESSONS,
  type ContentTab,
} from "@/curriculum/curriculum";
import { readLessonSource } from "@/lib/search/build";
import { extractToc } from "@/lib/search/mdx-text";

export const dynamicParams = false;

const TABS = [...CONTENT_TABS, "notes"] as const;

export function generateStaticParams() {
  return READY_LESSONS.flatMap((l) => TABS.map((tab) => ({ lesson: l.id, tab })));
}

export async function generateMetadata({
  params,
}: PageProps<"/learn/[lesson]/[tab]">): Promise<Metadata> {
  const { lesson, tab } = await params;
  const meta = getLesson(lesson);
  const label = LESSON_TABS.find((t) => t.id === tab)?.label;
  return meta && label ? { title: `${meta.title}: ${label}`, description: meta.summary } : {};
}

async function loadTab(id: string, tab: ContentTab) {
  try {
    return (await import(`@/content/lessons/${id}/${tab}.mdx`)) as {
      default: ComponentType;
      meta?: LessonExtra;
    };
  } catch {
    return null;
  }
}

export default async function LessonTabPage({ params }: PageProps<"/learn/[lesson]/[tab]">) {
  const { lesson: id, tab } = await params;
  const lesson = getLesson(id);
  if (!lesson || !(TABS as readonly string[]).includes(tab)) notFound();
  const { prev, next } = getNeighbors(id);

  if (tab === "notes") {
    return (
      <div className="mx-auto w-full max-w-[860px] px-4 py-6 sm:px-8">
        <Notes lessonId={id} />
        <LessonBookmarks lessonId={id} />
      </div>
    );
  }

  const ctab = tab as ContentTab;
  const mod = await loadTab(id, ctab);
  if (!mod) notFound();
  const Content = mod.default;
  const extra: LessonExtra =
    ctab === "theory" ? (mod.meta ?? {}) : ((await loadTab(id, "theory"))?.meta ?? {});
  const toc = extractToc(readLessonSource(id, ctab));
  const label = LESSON_TABS.find((t) => t.id === tab)!.label;

  return (
    <div className="flex gap-10 px-4 py-6 sm:px-8 lg:py-8 xl:pr-6">
      <article className="mx-auto w-full max-w-[860px] min-w-0">
        <div className="mb-5">
          <div className="text-accent-text text-[12px] font-semibold tracking-[0.08em] uppercase">
            {label}
          </div>
          {ctab === "theory" && (
            <>
              <p className="text-text-2 mt-1 font-serif text-[1.08rem] leading-relaxed">
                {lesson.summary}
              </p>
              {extra.minutes && (
                <span className="text-muted mt-2 flex items-center gap-1 text-[13px]">
                  <Clock size={14} aria-hidden /> ~{extra.minutes}′ μελέτη
                </span>
              )}
              {extra.goals && extra.goals.length > 0 && (
                <div className="border-border bg-surface mt-4 rounded-2xl border p-4">
                  <div className="text-muted mb-1.5 text-[12px] font-semibold tracking-wide uppercase">
                    Στο τέλος θα μπορείς να
                  </div>
                  <ul className="text-text-2 grid gap-1 text-[14px]">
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
            </>
          )}
        </div>

        <div className="prose max-w-none">
          <Content />
        </div>

        <div className="border-border bg-surface mt-10 flex flex-col items-center gap-3 rounded-2xl border p-5 text-center">
          <p className="text-text-2 text-[14px]">Τελείωσες τη μελέτη αυτού του μαθήματος;</p>
          <CompleteToggle lessonId={id} />
        </div>

        <nav className="mt-6 grid gap-3 sm:grid-cols-2" aria-label="Πλοήγηση μαθημάτων">
          {prev ? (
            <Link
              href={lessonHref(prev.id)}
              className="group border-border bg-surface hover:border-border-strong rounded-xl border p-4"
            >
              <div className="text-muted flex items-center gap-1 text-[12px]">
                <ArrowLeft size={13} /> Προηγούμενο μάθημα
              </div>
              <div className="text-text group-hover:text-accent-text font-semibold">
                {prev.title}
              </div>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link
              href={lessonHref(next.id)}
              className="group border-border bg-surface hover:border-border-strong rounded-xl border p-4 text-right"
            >
              <div className="text-muted flex items-center justify-end gap-1 text-[12px]">
                Επόμενο μάθημα <ArrowRight size={13} />
              </div>
              <div className="text-text group-hover:text-accent-text font-semibold">
                {next.title}
              </div>
            </Link>
          )}
        </nav>
      </article>

      <aside className="sticky top-20 hidden h-fit max-h-[calc(100dvh-100px)] w-[230px] shrink-0 overflow-y-auto xl:block">
        <Toc items={toc} lessonId={id} tab={ctab} />
        {extra.complexity && (
          <div className="border-border bg-surface mt-6 rounded-xl border p-3">
            <div className="text-muted mb-2 text-[11.5px] font-semibold tracking-wide uppercase">
              Complexity
            </div>
            <dl className="grid gap-1.5 text-[12.5px]">
              {extra.complexity.map((c) => (
                <div key={c.label} className="flex items-baseline justify-between gap-2">
                  <dt className="text-text-2">{c.label}</dt>
                  <dd className="text-text font-mono font-semibold">{c.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
        {extra.concepts && (
          <div className="border-border bg-surface mt-4 rounded-xl border p-3">
            <div className="text-muted mb-2 text-[11.5px] font-semibold tracking-wide uppercase">
              Βασικές έννοιες
            </div>
            <ul className="flex flex-wrap gap-1">
              {extra.concepts.map((c) => (
                <li
                  key={c}
                  className="bg-surface-2 text-text-2 rounded-md px-1.5 py-0.5 text-[12px]"
                >
                  {c}
                </li>
              ))}
            </ul>
          </div>
        )}
      </aside>
    </div>
  );
}
