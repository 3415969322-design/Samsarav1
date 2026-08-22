"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";

type ReadingWord = {
  definition: string | null;
  difficult: boolean;
  mastery: number;
  status: "NEW" | "LEARNING" | "REVIEW" | "MASTERED";
  term: string;
};

export function VocabularyReadingView({ text, words }: { text: string; words: ReadingWord[] }) {
  const [active, setActive] = useState<ReadingWord | null>(null);
  const wordMap = useMemo(() => new Map(words.map((word) => [word.term.toLowerCase(), word])), [words]);
  const parts = useMemo(() => text.split(/(\b[A-Za-z][A-Za-z'’-]{1,30}\b)/g), [text]);

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <article className="rounded-xl border border-line bg-panel p-4 text-base leading-8 shadow-sm sm:p-6">
        {parts.map((part, index) => {
          const word = wordMap.get(part.toLowerCase());
          if (!word) return <span key={`${index}-${part.slice(0, 8)}`}>{part}</span>;
          return (
            <button
              className={cn(
                "rounded px-0.5 font-medium underline decoration-2 underline-offset-4",
                word.status === "MASTERED" && "decoration-accent/35",
                word.status === "NEW" && "decoration-line",
                (word.status === "LEARNING" || word.status === "REVIEW") && "decoration-accent",
                word.difficult && "text-danger decoration-danger/50",
              )}
              key={`${index}-${part}`}
              onClick={() => setActive(word)}
              type="button"
            >
              {part}
            </button>
          );
        })}
      </article>
      <aside className="h-fit rounded-xl border border-line bg-panel p-4 lg:sticky lg:top-20">
        {active ? (
          <>
            <p className="text-xl font-semibold">{active.term}</p>
            <p className="mt-2 text-sm leading-6 text-muted">{active.definition || "词典信息待补充"}</p>
            <p className="mt-4 text-xs text-muted">掌握度 {active.mastery}% · {active.status}</p>
          </>
        ) : (
          <p className="text-sm leading-6 text-muted">点击高亮单词查看释义和学习状态。</p>
        )}
      </aside>
    </div>
  );
}

