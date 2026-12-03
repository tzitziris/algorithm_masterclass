import type { Metadata } from "next";
import { MyStudy } from "@/components/home/MyStudy";

export const metadata: Metadata = { title: "Η μελέτη μου" };

export default function MyStudyPage() {
  return <MyStudy />;
}
