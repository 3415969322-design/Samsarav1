import type { Metadata } from "next";
import { PortfolioExperience } from "@/features/portfolio/portfolio-experience";
import { requireSession } from "@/lib/auth/server";

export const metadata: Metadata = {
  title: "张景舜 | Personal Space",
  description: "张景舜的个人经历、作品与照片故事。",
};

export default async function PortfolioPage() {
  await requireSession();

  return <PortfolioExperience />;
}
