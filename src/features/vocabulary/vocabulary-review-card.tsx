"use client";

import Link from "next/link";
import { CheckCircle2, CloudAlert, CloudCheck, Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { saveVocabularyReviewAction } from "@/features/vocabulary/actions";
import { cn } from "@/lib/utils";

export type ReviewWord = {
  audio: string | null;
  context: string;
  definition: string | null;
  examples: string[];
  id: string;
  memoryHint: string | null;
  note: string | null;
  partsOfSpeech: string[];
  phonetic: string | null;
  term: string;
};

const ratings = [
  { className: "border-danger/30 text-danger", key: "AGAIN", label: "1 完全不会", next: "10 分钟" },
  { className: "border-line text-muted", key: "HARD", label: "2 有点印象", next: "稍后" },
  { className: "border-accent/30 text-accent", key: "GOOD", label: "3 想起来了", next: "按计划" },
  { className: "bg-accent text-accent-foreground", key: "EASY", label: "4 非常熟悉", next: "更久后" },
] as const;

type ReviewRating = (typeof ratings)[number]["key"];

function ActiveReviewCard({
  onRate,
  word,
}: {
  onRate: (rating: ReviewRating, durationMs: number) => void;
  word: ReviewWord;
}) {
  const [revealed, setRevealed] = useState(false);
  const startedAt = useRef(0);
  const touchStart = useRef<number | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    startedAt.current = Date.now();
  }, [word.id]);

  const speak = () => {
    if (word.audio) {
      void new Audio(word.audio).play().catch(() => undefined);
      return;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(word.term);
      utterance.lang = "en-US";
      window.speechSynthesis.speak(utterance);
    }
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (!revealed && (event.key === " " || event.key === "Enter")) {
        event.preventDefault();
        setRevealed(true);
        return;
      }
      if (revealed && ["1", "2", "3", "4"].includes(event.key)) {
        event.preventDefault();
        const button = cardRef.current?.querySelector<HTMLButtonElement>(`button[data-shortcut="${event.key}"]`);
        button?.click();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [revealed]);

  return (
    <div
      className="mx-auto w-full max-w-3xl"
      onTouchEnd={(event) => {
        if (!revealed || touchStart.current === null) return;
        const delta = event.changedTouches[0].clientX - touchStart.current;
        if (Math.abs(delta) < 80) return;
        const shortcut = delta > 0 ? "3" : "1";
        cardRef.current?.querySelector<HTMLButtonElement>(`button[data-shortcut="${shortcut}"]`)?.click();
      }}
      onTouchStart={(event) => {
        touchStart.current = event.touches[0].clientX;
      }}
      ref={cardRef}
    >
      <article className="min-h-[24rem] animate-page-enter rounded-xl border border-line bg-panel p-5 shadow-sm sm:min-h-[28rem] sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">{word.term}</h2>
            {word.phonetic ? <p className="mt-2 text-sm text-muted">{word.phonetic}</p> : null}
          </div>
          <button
            aria-label="播放发音"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:text-foreground active:opacity-70"
            onClick={speak}
            type="button"
          >
            <Volume2 className="h-5 w-5" />
          </button>
        </div>
        <p className="mt-8 text-base leading-8 text-muted sm:text-lg">{word.context || "回忆这个词在原文中的含义。"}</p>

        {revealed ? (
          <div className="mt-8 space-y-4 border-t border-line pt-6">
            <div>
              <p className="text-xs font-medium text-muted">释义</p>
              <p className="mt-1 leading-7">{word.definition || "词典信息正在补充，请先结合原文语境记忆。"}</p>
              {word.partsOfSpeech.length > 0 ? <p className="mt-1 text-xs text-muted">{word.partsOfSpeech.join(" · ")}</p> : null}
            </div>
            {word.examples[0] ? <p className="rounded-lg bg-background p-3 text-sm leading-6">{word.examples[0]}</p> : null}
            {word.memoryHint ? <p className="text-sm leading-6 text-muted">记忆提示：{word.memoryHint}</p> : null}
            {word.note ? <p className="text-sm leading-6">个人笔记：{word.note}</p> : null}
          </div>
        ) : (
          <button
            className="mt-10 min-h-12 w-full rounded-lg border border-line bg-background px-4 text-sm font-medium transition-colors hover:bg-panel active:opacity-80"
            onClick={() => setRevealed(true)}
            type="button"
          >
            显示答案
          </button>
        )}
      </article>

      {revealed ? (
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {ratings.map((rating, index) => (
            <button
              className={cn(
                "min-h-14 rounded-lg border bg-panel px-2 text-sm font-medium transition-opacity active:opacity-70",
                rating.className,
              )}
              data-shortcut={String(index + 1)}
              key={rating.key}
              onClick={() => onRate(rating.key, startedAt.current ? Date.now() - startedAt.current : 0)}
              type="button"
            >
              <span className="block">{rating.label}</span>
              <span className="mt-0.5 block text-[11px] opacity-70">{rating.next}</span>
            </button>
          ))}
        </div>
      ) : null}
      <p className="mt-3 text-center text-xs text-muted">键盘：空格翻面，1–4 评分；手机可左滑重学、右滑记住。</p>
    </div>
  );
}

export function VocabularyReviewCard({ words }: { words: ReviewWord[] }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [failedCount, setFailedCount] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [savedCount, setSavedCount] = useState(0);
  const ratedWords = useRef(new Set<string>());
  const current = words[currentIndex];

  const persistRating = async (
    payload: { durationMs: number; rating: ReviewRating; userVocabularyId: string },
    attempt = 0,
  ): Promise<void> => {
    try {
      const result = await saveVocabularyReviewAction(payload);
      if (!result.ok) throw new Error(result.error);
      setSavedCount((count) => count + 1);
      setPendingCount((count) => Math.max(0, count - 1));
    } catch {
      if (attempt < 2) {
        window.setTimeout(() => void persistRating(payload, attempt + 1), 500 * (attempt + 1));
        return;
      }
      setFailedCount((count) => count + 1);
      setPendingCount((count) => Math.max(0, count - 1));
    }
  };

  const handleRate = (rating: ReviewRating, durationMs: number) => {
    if (!current || ratedWords.current.has(current.id)) return;
    ratedWords.current.add(current.id);
    const payload = { durationMs, rating, userVocabularyId: current.id };

    setCurrentIndex((index) => index + 1);
    setPendingCount((count) => count + 1);
    void persistRating(payload);
  };

  return (
    <div className="space-y-3">
      <div aria-live="polite" className="flex min-h-6 items-center justify-between gap-3 text-xs text-muted">
        <span>{current ? `本轮剩余 ${words.length - currentIndex} 个` : `本轮完成 ${words.length} 个`}</span>
        {failedCount > 0 ? (
          <span className="inline-flex items-center gap-1 text-danger"><CloudAlert className="h-3.5 w-3.5" />{failedCount} 条同步失败，刷新后会重新出现在队列中</span>
        ) : pendingCount > 0 ? (
          <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />后台同步 {pendingCount}</span>
        ) : savedCount > 0 ? (
          <span className="inline-flex items-center gap-1 text-accent"><CloudCheck className="h-3.5 w-3.5" />进度已同步</span>
        ) : null}
      </div>

      {current ? (
        <ActiveReviewCard key={current.id} onRate={handleRate} word={current} />
      ) : (
        <div className="rounded-xl border border-dashed border-line bg-panel/70 p-10 text-center">
          <CheckCircle2 className="mx-auto h-9 w-9 text-accent" />
          <h2 className="mt-4 text-xl font-semibold">本轮学习已完成</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            {pendingCount > 0 ? "卡片已全部完成，学习记录正在后台同步。" : "学习记录已经保存，可以继续测试或返回学习首页。"}
          </p>
          <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
            <Link className="inline-flex min-h-11 items-center justify-center rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground" href="/vocabulary/test">进入测试</Link>
            <Link className="inline-flex min-h-11 items-center justify-center rounded-lg border border-line px-4 text-sm font-medium" href="/vocabulary">返回学习首页</Link>
          </div>
        </div>
      )}
    </div>
  );
}
