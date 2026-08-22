import { BarChart3, CheckCircle2, Clock3, Target } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { SectionCard } from "@/components/ui/section-card";
import { getVocabularyStats } from "@/features/vocabulary/queries";
import { VocabularyModuleNav } from "@/features/vocabulary/vocabulary-module-nav";
import { requireSession } from "@/lib/auth/server";

export default async function VocabularyStatsPage() {
  const session = await requireSession();
  const stats = await getVocabularyStats(session.userId);
  const maxDaily = Math.max(1, ...stats.daily.map((day) => day.reviews));
  const maxSource = Math.max(1, ...stats.sources.map((source) => source.count));

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader badge={<Badge>最近 30 天</Badge>} descriptionKey="vocabulary.statsDescription" titleKey="vocabulary.statsTitle" />
      <VocabularyModuleNav />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SectionCard><BarChart3 className="h-5 w-5 text-accent" /><p className="mt-3 text-2xl font-semibold">{stats.total}</p><p className="text-sm text-muted">词库总量</p></SectionCard>
        <SectionCard><CheckCircle2 className="h-5 w-5 text-accent" /><p className="mt-3 text-2xl font-semibold">{stats.mastered}</p><p className="text-sm text-muted">已掌握</p></SectionCard>
        <SectionCard><Target className="h-5 w-5 text-accent" /><p className="mt-3 text-2xl font-semibold">{stats.accuracy}%</p><p className="text-sm text-muted">综合正确率</p></SectionCard>
        <SectionCard><Clock3 className="h-5 w-5 text-accent" /><p className="mt-3 text-2xl font-semibold">{stats.totalMinutes}</p><p className="text-sm text-muted">学习分钟</p></SectionCard>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <SectionCard interactive={false}>
          <div className="flex items-center justify-between gap-3"><h2 className="font-semibold">近 30 天复习量</h2><span className="text-xs text-muted">拼写正确率 {stats.spellingAccuracy}%</span></div>
          {stats.daily.length === 0 ? <p className="mt-6 text-sm text-muted">完成第一次复习后，这里会出现学习趋势。</p> : (
            <div className="mt-6 flex h-44 items-end gap-1 overflow-x-auto border-b border-line pb-1" aria-label="每日复习量图表">
              {stats.daily.map((day) => <div className="group flex min-w-4 flex-1 flex-col items-center justify-end" key={day.date} title={`${day.date}: ${day.reviews} 次，正确率 ${day.accuracy}%`}><div className="w-full min-w-3 rounded-t bg-accent/70 transition-colors group-hover:bg-accent" style={{ height: `${Math.max(5, Math.round(day.reviews / maxDaily * 100))}%` }} /><span className="mt-2 hidden text-[10px] text-muted sm:block">{day.date.slice(5)}</span></div>)}
            </div>
          )}
        </SectionCard>
        <SectionCard interactive={false}>
          <h2 className="font-semibold">掌握结构</h2>
          <div className="mt-5 space-y-4">
            {[["已掌握", stats.mastered], ["学习与复习中", stats.learning], ["困难词", stats.difficult]].map(([label, value]) => <div key={String(label)}><div className="flex justify-between text-sm"><span>{label}</span><span className="text-muted">{value}</span></div><div className="mt-2 h-2 rounded-full bg-background"><div className="h-full rounded-full bg-accent" style={{ width: `${stats.total > 0 ? Math.round(Number(value) / stats.total * 100) : 0}%` }} /></div></div>)}
          </div>
          <div className="mt-6 grid grid-cols-3 gap-2 text-center text-sm"><div className="rounded-lg bg-background p-3"><p className="font-semibold">{stats.difficulty.basic}</p><p className="mt-1 text-xs text-muted">基础</p></div><div className="rounded-lg bg-background p-3"><p className="font-semibold">{stats.difficulty.intermediate}</p><p className="mt-1 text-xs text-muted">中级</p></div><div className="rounded-lg bg-background p-3"><p className="font-semibold">{stats.difficulty.advanced}</p><p className="mt-1 text-xs text-muted">高级</p></div></div>
        </SectionCard>
      </section>

      <SectionCard interactive={false}>
        <h2 className="font-semibold">来源分布</h2>
        {stats.sources.length === 0 ? <p className="mt-4 text-sm text-muted">暂无来源数据。</p> : <div className="mt-5 space-y-3">{stats.sources.map((source) => <div className="grid gap-2 sm:grid-cols-[minmax(0,15rem)_1fr_auto] sm:items-center" key={source.filename}><p className="truncate text-sm">{source.filename}</p><div className="h-2 rounded-full bg-background"><div className="h-full rounded-full bg-accent/70" style={{ width: `${Math.max(3, Math.round(source.count / maxSource * 100))}%` }} /></div><span className="text-xs text-muted">{source.count} 词</span></div>)}</div>}
      </SectionCard>
    </div>
  );
}
