import Link from "next/link";
import { BookOpen, Brain, Clock3, Flame, Library, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { SectionCard } from "@/components/ui/section-card";
import { VocabularyModuleNav } from "@/features/vocabulary/vocabulary-module-nav";
import { getVocabularyDashboard } from "@/features/vocabulary/queries";
import { requireSession } from "@/lib/auth/server";

export default async function VocabularyPage() {
  const session = await requireSession();
  const dashboard = await getVocabularyDashboard(session.userId);
  const queueCount = Math.min(dashboard.dueReview, dashboard.settings.dailyReviewLimit) +
    Math.min(dashboard.newWords, dashboard.settings.dailyNewWords);

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        actions={
          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground"
            href={queueCount > 0 ? "/vocabulary/review" : "/vocabulary/import"}
          >
            {queueCount > 0 ? "开始今日学习" : "导入第一份文本"}
          </Link>
        }
        badge={<Badge>Smart Memory</Badge>}
        descriptionKey="vocabulary.description"
        titleKey="vocabulary.title"
      />
      <VocabularyModuleNav />

      <section className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.8fr)]">
        <SectionCard className="relative overflow-hidden" interactive={false}>
          <div className="absolute right-4 top-4 rounded-full bg-accent/10 p-4 text-accent sm:right-6 sm:top-6">
            <Brain className="h-7 w-7" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">今日计划</p>
          <h2 className="mt-3 max-w-xl text-2xl font-semibold tracking-tight sm:text-3xl">
            {queueCount > 0 ? `还有 ${queueCount} 个词等待记忆` : "今天的复习已经完成"}
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
            {dashboard.dueReview} 个到期复习，{Math.min(dashboard.newWords, dashboard.settings.dailyNewWords)} 个新词，预计 {dashboard.estimatedMinutes} 分钟。
          </p>
          <div className="mt-6 h-2 overflow-hidden rounded-full bg-background">
            <div className="h-full rounded-full bg-accent" style={{ width: `${dashboard.progress}%` }} />
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <span>今日已完成 {dashboard.completedToday} 次</span>
            <span>正确率 {dashboard.todayAccuracy}% · 进度 {dashboard.progress}%</span>
          </div>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <Link className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground" href="/vocabulary/review">
              <BookOpen className="h-4 w-4" />开始复习
            </Link>
            <Link className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line bg-background px-4 text-sm font-medium" href="/vocabulary/test">
              进入测试
            </Link>
          </div>
        </SectionCard>

        <SectionCard interactive={false}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm text-muted">连续学习</p>
              <p className="mt-1 text-3xl font-semibold">{dashboard.streak} 天</p>
            </div>
            <Flame className="h-8 w-8 text-accent" />
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-background p-3">
              <p className="text-xs text-muted">总词汇</p>
              <p className="mt-1 text-xl font-semibold">{dashboard.total}</p>
            </div>
            <div className="rounded-lg bg-background p-3">
              <p className="text-xs text-muted">已掌握</p>
              <p className="mt-1 text-xl font-semibold">{dashboard.mastered}</p>
            </div>
            <div className="rounded-lg bg-background p-3">
              <p className="text-xs text-muted">学习中</p>
              <p className="mt-1 text-xl font-semibold">{Math.max(0, dashboard.total - dashboard.newWords - dashboard.mastered)}</p>
            </div>
            <div className="rounded-lg bg-background p-3">
              <p className="text-xs text-muted">困难词</p>
              <p className="mt-1 text-xl font-semibold">{dashboard.difficult}</p>
            </div>
          </div>
        </SectionCard>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <Link className="rounded-xl border border-line bg-panel p-4 shadow-sm transition-shadow hover:shadow-md" href="/vocabulary/import">
          <Upload className="h-5 w-5 text-accent" />
          <p className="mt-3 font-semibold">导入 TXT</p>
          <p className="mt-1 text-sm leading-6 text-muted">从教材、讲义或阅读材料建立词库。</p>
        </Link>
        <Link className="rounded-xl border border-line bg-panel p-4 shadow-sm transition-shadow hover:shadow-md" href="/vocabulary/library">
          <Library className="h-5 w-5 text-accent" />
          <p className="mt-3 font-semibold">管理词库</p>
          <p className="mt-1 text-sm leading-6 text-muted">搜索、收藏、标难和补充个人笔记。</p>
        </Link>
        <Link className="rounded-xl border border-line bg-panel p-4 shadow-sm transition-shadow hover:shadow-md" href="/vocabulary/reading">
          <Clock3 className="h-5 w-5 text-accent" />
          <p className="mt-3 font-semibold">回到原文</p>
          <p className="mt-1 text-sm leading-6 text-muted">在完整语境里重新理解每个词。</p>
        </Link>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">最近导入</h2>
          <Link className="text-sm text-accent" href="/vocabulary/import">全部资料</Link>
        </div>
        {dashboard.recentSources.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line bg-panel/70 p-8 text-center">
            <p className="font-medium">还没有学习资料</p>
            <p className="mt-1 text-sm text-muted">导入一份英文 TXT，系统会先让你确认识别结果。</p>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {dashboard.recentSources.map((source) => (
              <Link className="rounded-xl border border-line bg-panel p-4 shadow-sm transition-shadow hover:shadow-md" href={`/vocabulary/${source.status === "PREVIEW" ? "import" : "library"}?source=${source.id}`} key={source.id}>
                <div className="flex items-start justify-between gap-3">
                  <p className="line-clamp-2 font-medium">{source.filename}</p>
                  <Badge>{source.status === "IMPORTED" ? "已导入" : "待确认"}</Badge>
                </div>
                <p className="mt-3 text-sm text-muted">{source.uniqueTermCount} 个词条 · {source.phraseCount} 个短语</p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
