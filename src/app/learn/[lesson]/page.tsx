import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VISUALS } from "@/content/visual/registry";
import { getLesson, READY_LESSONS } from "@/curriculum/curriculum";

export const dynamicParams = false;

export function generateStaticParams() {
  return READY_LESSONS.map((l) => ({ lesson: l.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/learn/[lesson]">): Promise<Metadata> {
  const { lesson } = await params;
  const meta = getLesson(lesson);
  return meta ? { title: meta.title, description: meta.summary } : {};
}

/** Default study mode: the visual workspace (fills the viewport on laptops). */
export default async function LessonVisualPage({ params }: PageProps<"/learn/[lesson]">) {
  const { lesson: id } = await params;
  const Visual = VISUALS[id];
  if (!Visual) notFound();
  return (
    <div className="lg:h-[calc(100dvh-112px)] lg:min-h-[600px]">
      <Visual />
    </div>
  );
}
