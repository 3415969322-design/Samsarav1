"use client";

import { Search } from "lucide-react";
import { memo, useCallback, useDeferredValue, useMemo, useState } from "react";
import { confirmVocabularyImportAction } from "@/features/vocabulary/actions";
import { cn } from "@/lib/utils";

type Candidate = {
  cefr: string | null;
  difficulty: "BASIC" | "INTERMEDIATE" | "ADVANCED";
  existing: boolean;
  firstContext: string;
  frequency: number;
  id: string;
  isCommon: boolean;
  isProper: boolean;
  lemma: string;
  originalForm: string;
  selected: boolean;
  term: string;
  type: "WORD" | "PHRASE";
};

const filters = [
  ["all", "全部"],
  ["new", "新单词"],
  ["existing", "已存在"],
  ["frequent", "高频"],
  ["phrase", "短语"],
  ["basic", "基础词"],
  ["advanced", "高难度"],
  ["proper", "专有名词"],
] as const;

const CandidateRow = memo(function CandidateRow({
  candidate,
  checked,
  onToggle,
}: {
  candidate: Candidate;
  checked: boolean;
  onToggle: (candidateId: string, checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 p-3 transition-colors hover:bg-background/70 sm:p-4">
      <input
        checked={checked}
        className="mt-1 h-5 w-5 shrink-0 accent-[var(--accent)]"
        onChange={(event) => onToggle(candidate.id, event.target.checked)}
        type="checkbox"
      />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline gap-2">
          <strong>{candidate.term}</strong>
          {candidate.originalForm.toLowerCase() !== candidate.term ? <span className="text-xs text-muted">原文 {candidate.originalForm}</span> : null}
          <span className="rounded-md bg-background px-2 py-0.5 text-xs text-muted">{candidate.frequency} 次</span>
          <span className="text-xs text-muted">{candidate.cefr} · {candidate.difficulty}</span>
          {candidate.existing ? <span className="text-xs text-accent">已在词库</span> : null}
          {candidate.isCommon ? <span className="text-xs text-muted">基础词</span> : null}
          {candidate.isProper ? <span className="text-xs text-muted">可能为专有名词</span> : null}
        </span>
        <span className="mt-1 block line-clamp-2 text-sm leading-6 text-muted">{candidate.firstContext}</span>
      </span>
    </label>
  );
});

export function CandidatePreview({ candidates, sourceId }: { candidates: Candidate[]; sourceId: string }) {
  const [filter, setFilter] = useState<(typeof filters)[number][0]>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"frequency" | "difficulty">("frequency");
  const [selected, setSelected] = useState(
    () => new Set(candidates.filter((candidate) => candidate.selected).map((candidate) => candidate.id)),
  );
  const deferredQuery = useDeferredValue(query);
  const visible = useMemo(() => {
    const difficultyRank = { ADVANCED: 3, INTERMEDIATE: 2, BASIC: 1 };
    return candidates
      .filter((candidate) => {
        if (deferredQuery && !candidate.term.includes(deferredQuery.toLowerCase()) && !candidate.originalForm.toLowerCase().includes(deferredQuery.toLowerCase())) return false;
        if (filter === "new") return !candidate.existing;
        if (filter === "existing") return candidate.existing;
        if (filter === "frequent") return candidate.frequency >= 3;
        if (filter === "phrase") return candidate.type === "PHRASE";
        if (filter === "basic") return candidate.isCommon || candidate.difficulty === "BASIC";
        if (filter === "advanced") return candidate.difficulty === "ADVANCED";
        if (filter === "proper") return candidate.isProper;
        return true;
      })
      .sort((left, right) =>
        sort === "frequency"
          ? right.frequency - left.frequency
          : difficultyRank[right.difficulty] - difficultyRank[left.difficulty],
      );
  }, [candidates, deferredQuery, filter, sort]);

  const toggleCandidate = useCallback((candidateId: string, checked: boolean) => {
    setSelected((current) => {
      const next = new Set(current);
      if (checked) next.add(candidateId);
      else next.delete(candidateId);
      return next;
    });
  }, []);

  const toggleAll = (checked: boolean) => {
    const next = new Set(selected);
    for (const candidate of visible) {
      if (checked) next.add(candidate.id);
      else next.delete(candidate.id);
    }
    setSelected(next);
  };

  return (
    <form action={confirmVocabularyImportAction} className="space-y-4">
      <input name="sourceId" type="hidden" value={sourceId} />
      {[...selected].map((candidateId) => (
        <input key={candidateId} name="candidateId" type="hidden" value={candidateId} />
      ))}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex max-w-full gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {filters.map(([value, label]) => (
            <button
              className={cn(
                "min-h-10 shrink-0 rounded-lg border border-line px-3 text-sm text-muted",
                filter === value && "border-accent/40 bg-accent/10 text-foreground",
              )}
              key={value}
              onClick={() => setFilter(value)}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex min-w-0 gap-2">
          <label className="relative min-w-0 flex-1 lg:w-64">
            <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted" />
            <input
              className="min-h-11 w-full rounded-lg border border-line bg-background pl-9 pr-3 text-base outline-none focus:ring-2 focus:ring-accent/20 sm:text-sm"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索识别结果"
              value={query}
            />
          </label>
          <select
            className="min-h-11 rounded-lg border border-line bg-background px-3 text-sm"
            onChange={(event) => setSort(event.target.value as "frequency" | "difficulty")}
            value={sort}
          >
            <option value="frequency">按频次</option>
            <option value="difficulty">按难度</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-background px-3 py-2 text-sm">
        <span>当前显示 {visible.length} 项，已选择 {selected.size} 项</span>
        <span className="flex gap-2">
          <button className="min-h-10 px-2 text-accent" onClick={() => toggleAll(true)} type="button">全选当前</button>
          <button className="min-h-10 px-2 text-muted" onClick={() => toggleAll(false)} type="button">取消当前</button>
        </span>
      </div>

      <div className="samsara-content-list max-h-[42rem] divide-y divide-line overflow-y-auto rounded-xl border border-line">
        {visible.map((candidate) => (
          <CandidateRow
            candidate={candidate}
            checked={selected.has(candidate.id)}
            key={candidate.id}
            onToggle={toggleCandidate}
          />
        ))}
      </div>
      <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-10 flex flex-col gap-2 rounded-xl border border-line bg-panel p-3 shadow-md sm:static sm:flex-row sm:items-center sm:justify-between sm:shadow-none">
        <p className="text-sm text-muted">一次最多导入 500 项；已存在词条会补充来源和上下文。</p>
        <button
          className="min-h-11 rounded-lg bg-accent px-5 text-sm font-medium text-accent-foreground disabled:opacity-50"
          disabled={selected.size === 0}
          type="submit"
        >
          导入 {selected.size} 项
        </button>
      </div>
    </form>
  );
}
