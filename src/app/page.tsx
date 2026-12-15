import type { Metadata } from "next";
import { ResumeHome } from "@/features/portfolio/resume-home";

export const metadata: Metadata = {
  title: "张景舜 | 项目、经历与技能",
  description: "张景舜的项目经历、校园活动与技能，包括 Samsara 个人 Web 项目。",
};

export default function Home() {
  return <ResumeHome />;
}
