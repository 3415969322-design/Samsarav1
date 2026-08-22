"use client";

import { useEffect, useRef } from "react";
import { submitVocabularyTestAction } from "@/features/vocabulary/actions";

type Option = { label: string; value: string };

export function VocabularyTestCard({
  mode,
  options,
  prompt,
  userVocabularyId,
}: {
  mode: "EN_TO_DEFINITION" | "DEFINITION_TO_EN" | "SPELLING";
  options: Option[];
  prompt: string;
  userVocabularyId: string;
}) {
  const startedAt = useRef(0);
  const durationRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);
  return (
    <form
      action={submitVocabularyTestAction}
      className="rounded-xl border border-line bg-panel p-5 shadow-sm sm:p-8"
      onSubmit={() => {
        if (durationRef.current) durationRef.current.value = String(startedAt.current ? Date.now() - startedAt.current : 0);
      }}
    >
      <input defaultValue="0" name="durationMs" ref={durationRef} type="hidden" />
      <input name="mode" type="hidden" value={mode} />
      <input name="userVocabularyId" type="hidden" value={userVocabularyId} />
      <p className="text-sm text-muted">
        {mode === "SPELLING" ? "拼写测试" : mode === "EN_TO_DEFINITION" ? "看英文选释义" : "看释义选英文"}
      </p>
      <h2 className="mt-3 text-xl font-semibold leading-8 sm:text-2xl">{prompt}</h2>
      {mode === "SPELLING" ? (
        <input
          autoComplete="off"
          autoFocus
          className="mt-6 min-h-12 w-full rounded-lg border border-line bg-background px-4 text-lg outline-none focus:ring-2 focus:ring-accent/20"
          name="answer"
          placeholder="输入英文单词"
          required
        />
      ) : (
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {options.map((option) => (
            <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border border-line bg-background px-4 py-3 text-sm leading-6 hover:border-accent/40" key={option.value}>
              <input className="h-5 w-5 shrink-0 accent-[var(--accent)]" name="answer" required type="radio" value={option.value} />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      )}
      <button className="mt-6 min-h-11 w-full rounded-lg bg-accent px-5 text-sm font-medium text-accent-foreground sm:w-auto" type="submit">
        提交答案
      </button>
    </form>
  );
}
