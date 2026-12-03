import { notFound } from "next/navigation";
import { LessonHeader } from "@/components/lesson/LessonHeader";
import { LessonProvider } from "@/components/lesson/LessonContext";
import { getLesson, getNeighbors, SECTIONS } from "@/curriculum/curriculum";

/** Shared chrome of every study mode of a lesson: compact header + tabs. */
export default async function LessonLayout({ params, children }: LayoutProps<"/learn/[lesson]">) {
  const { lesson: id } = await params;
  const lesson = getLesson(id);
  if (!lesson || lesson.status !== "ready") notFound();
  const { prev, next } = getNeighbors(id);
  const sectionNo = SECTIONS.findIndex((s) => s.id === lesson.section.id) + 1;
  const lessonNo = lesson.section.lessons.findIndex((l) => l.id === id) + 1;

  return (
    <LessonProvider lessonId={id}>
      <div className="flex min-h-[calc(100dvh-56px)] flex-col">
        <LessonHeader
          lessonId={id}
          title={lesson.title}
          sectionTitle={lesson.section.title}
          sectionNo={sectionNo}
          lessonNo={lessonNo}
          lessonCount={lesson.section.lessons.length}
          prev={prev && { id: prev.id, title: prev.title }}
          next={next && { id: next.id, title: next.title }}
        />
        {children}
      </div>
    </LessonProvider>
  );
}
