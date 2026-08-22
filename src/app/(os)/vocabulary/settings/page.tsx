import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { SectionCard } from "@/components/ui/section-card";
import { updateVocabularySettingsAction } from "@/features/vocabulary/actions";
import { getVocabularySettings } from "@/features/vocabulary/queries";
import { VocabularyModuleNav } from "@/features/vocabulary/vocabulary-module-nav";
import { requireSession } from "@/lib/auth/server";

function Toggle({ defaultChecked, description, label, name }: { defaultChecked: boolean; description: string; label: string; name: string }) {
  return <label className="flex min-h-14 cursor-pointer items-center justify-between gap-4 rounded-lg border border-line bg-background p-3"><span><span className="block text-sm font-medium">{label}</span><span className="mt-1 block text-xs leading-5 text-muted">{description}</span></span><input className="h-5 w-5 shrink-0 accent-[var(--accent)]" defaultChecked={defaultChecked} name={name} type="checkbox" /></label>;
}

export default async function VocabularySettingsPage({ searchParams }: { searchParams?: Promise<{ saved?: string }> }) {
  const session = await requireSession();
  const params = await searchParams;
  const settings = await getVocabularySettings(session.userId);
  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader badge={<Badge>按账号同步</Badge>} descriptionKey="vocabulary.settingsDescription" titleKey="vocabulary.settingsTitle" />
      <VocabularyModuleNav />
      {params?.saved ? <p className="rounded-xl border border-accent/30 bg-accent/5 p-4 text-sm">学习偏好已保存。</p> : null}
      <form action={updateVocabularySettingsAction} className="grid gap-4 xl:grid-cols-2">
        <SectionCard interactive={false}>
          <h2 className="font-semibold">每日计划</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium">每日新词<input className="mt-2 min-h-11 w-full rounded-lg border border-line bg-background px-3 text-base sm:text-sm" defaultValue={settings.dailyNewWords} max={100} min={1} name="dailyNewWords" type="number" /></label>
            <label className="text-sm font-medium">每日复习上限<input className="mt-2 min-h-11 w-full rounded-lg border border-line bg-background px-3 text-base sm:text-sm" defaultValue={settings.dailyReviewLimit} max={500} min={5} name="dailyReviewLimit" type="number" /></label>
            <label className="text-sm font-medium sm:col-span-2">每日目标分钟<input className="mt-2 min-h-11 w-full rounded-lg border border-line bg-background px-3 text-base sm:text-sm" defaultValue={settings.dailyGoalMinutes} max={120} min={5} name="dailyGoalMinutes" type="number" /></label>
          </div>
          <div className="mt-4 grid gap-3"><Toggle defaultChecked={settings.preferFrequent} description="新词优先安排在材料中出现较多的词。" label="优先高频词" name="preferFrequent" /><Toggle defaultChecked={settings.preferDifficult} description="到期时间相同时，困难词更早出现。" label="优先困难词" name="preferDifficult" /></div>
        </SectionCard>
        <SectionCard interactive={false}>
          <h2 className="font-semibold">学习与发音</h2>
          <label className="mt-4 block text-sm font-medium">首选发音<select className="mt-2 min-h-11 w-full rounded-lg border border-line bg-background px-3 text-sm" defaultValue={settings.pronunciation} name="pronunciation"><option value="US">美式发音</option><option value="UK">英式发音</option></select></label>
          <div className="mt-4 grid gap-3"><Toggle defaultChecked={settings.showChinese} description="有中文释义时优先显示，否则回退英文释义。" label="优先显示中文释义" name="showChinese" /><Toggle defaultChecked={settings.autoplayPronunciation} description="保留偏好；浏览器仍可能要求首次手动播放。" label="自动播放发音" name="autoplayPronunciation" /><Toggle defaultChecked={settings.spellingTest} description="在测试页保留拼写题型。" label="启用拼写测试" name="spellingTest" /><Toggle defaultChecked={settings.sentenceTest} description="为后续句子补全题型保留偏好。" label="启用例句测试" name="sentenceTest" /><Toggle defaultChecked={settings.reminderEnabled} description="只保存提醒偏好，当前版本不主动发送通知。" label="每日提醒" name="reminderEnabled" /></div>
        </SectionCard>
        <div className="xl:col-span-2"><Button className="w-full sm:w-auto" type="submit" variant="primary">保存学习设置</Button></div>
      </form>
    </div>
  );
}
