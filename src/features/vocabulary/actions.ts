"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  buildVocabularyMemoryHint,
  fetchVocabularyDictionary,
} from "@/features/vocabulary/dictionary";
import {
  createVocabularyContentHash,
  decodeVocabularyText,
  extractVocabulary,
  validateVocabularyFile,
} from "@/features/vocabulary/text-processing";
import {
  calculateVocabularySchedule,
  isVocabularyAnswerCorrect,
} from "@/features/vocabulary/spaced-repetition";
import { vocabularyReviewModes } from "@/features/vocabulary/types";
import { requireSession } from "@/lib/auth/server";
import { prisma } from "@/lib/db/prisma";

function stringValue(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function intValue(formData: FormData, key: string, fallback: number) {
  const parsed = Number.parseInt(stringValue(formData, key), 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function boolValue(formData: FormData, key: string) {
  return formData.get(key) === "on" || formData.get(key) === "true";
}

function revalidateVocabulary() {
  for (const path of [
    "/vocabulary",
    "/vocabulary/import",
    "/vocabulary/library",
    "/vocabulary/review",
    "/vocabulary/test",
    "/vocabulary/stats",
    "/vocabulary/reading",
    "/vocabulary/settings",
  ]) {
    revalidatePath(path);
  }
}

export async function uploadVocabularySourceAction(formData: FormData) {
  const session = await requireSession();
  const file = formData.get("file");
  if (!(file instanceof File)) redirect("/vocabulary/import?error=missing-file");

  let sourceId = "";
  let duplicate = false;
  try {
    validateVocabularyFile(file);
    const buffer = Buffer.from(await file.arrayBuffer());
    const decoded = decodeVocabularyText(buffer);
    if (decoded.text.length < 20) throw new Error("文本内容过短，未发现足够的英文内容。");
    const extraction = extractVocabulary(decoded.text);
    if (extraction.candidates.length === 0) throw new Error("没有识别到可学习的英文单词或短语。");
    const contentHash = createVocabularyContentHash(decoded.text);
    const existing = await prisma.vocabularySource.findUnique({
      where: { userId_contentHash: { contentHash, userId: session.userId } },
    });
    if (existing) {
      sourceId = existing.id;
      duplicate = true;
    } else {
      sourceId = await prisma.$transaction(async (transaction) => {
        const source = await transaction.vocabularySource.create({
        data: {
          contentHash,
          contentText: decoded.text,
          encoding: decoded.encoding,
          filename: file.name || "vocabulary.txt",
          mimeType: "text/plain",
          phraseCount: extraction.phraseCount,
          rawTokenCount: extraction.rawTokenCount,
          size: BigInt(file.size),
          status: "PREVIEW",
          uniqueTermCount: extraction.uniqueTermCount,
          userId: session.userId,
        },
      });
        await transaction.vocabularyCandidate.createMany({
          data: extraction.candidates.map((candidate) => ({
            ...candidate,
            selected: !candidate.isCommon && !candidate.isProper,
            sourceId: source.id,
            userId: session.userId,
          })),
        });
        return source.id;
      });
    }
  } catch (error) {
    const message = encodeURIComponent(error instanceof Error ? error.message : "TXT 解析失败。");
    redirect(`/vocabulary/import?error=${message}`);
  }

  revalidatePath("/vocabulary/import");
  redirect(`/vocabulary/import?source=${sourceId}${duplicate ? "&status=duplicate" : ""}`);
}

export async function confirmVocabularyImportAction(formData: FormData) {
  const session = await requireSession();
  const sourceId = stringValue(formData, "sourceId");
  const candidateIds = formData
    .getAll("candidateId")
    .map(String)
    .filter(Boolean)
    .slice(0, 500);
  if (!sourceId || candidateIds.length === 0) {
    redirect(`/vocabulary/import?source=${sourceId}&error=no-selection`);
  }

  const source = await prisma.vocabularySource.findFirst({
    select: { id: true },
    where: { id: sourceId, userId: session.userId },
  });
  if (!source) redirect("/vocabulary/import?error=source-not-found");

  const candidates = await prisma.vocabularyCandidate.findMany({
    where: {
      id: { in: candidateIds },
      invalid: false,
      sourceId,
      userId: session.userId,
    },
  });
  if (candidates.length === 0) redirect(`/vocabulary/import?source=${sourceId}&error=no-selection`);

  await prisma.$transaction(async (transaction) => {
    await transaction.vocabularyLexeme.createMany({
      data: candidates.map((candidate) => ({
        cefr: candidate.cefr,
        difficulty: candidate.difficulty,
        lemma: candidate.lemma,
        memoryHint: buildVocabularyMemoryHint(candidate.term),
        normalizedKey: candidate.normalizedKey,
        term: candidate.term,
        type: candidate.type,
      })),
      skipDuplicates: true,
    });
    const lexemes = await transaction.vocabularyLexeme.findMany({
      select: { id: true, normalizedKey: true },
      where: { normalizedKey: { in: candidates.map((candidate) => candidate.normalizedKey) } },
    });
    const lexemeByKey = new Map(lexemes.map((lexeme) => [lexeme.normalizedKey, lexeme.id]));
    await transaction.userVocabulary.createMany({
      data: candidates.flatMap((candidate) => {
        const lexemeId = lexemeByKey.get(candidate.normalizedKey);
        return lexemeId ? [{ lexemeId, userId: session.userId }] : [];
      }),
      skipDuplicates: true,
    });
    const words = await transaction.userVocabulary.findMany({
      select: { id: true, lexemeId: true },
      where: { lexemeId: { in: lexemes.map((lexeme) => lexeme.id) }, userId: session.userId },
    });
    const wordByLexeme = new Map(words.map((word) => [word.lexemeId, word.id]));
    await transaction.vocabularyOccurrence.createMany({
      data: candidates.flatMap((candidate) => {
        const lexemeId = lexemeByKey.get(candidate.normalizedKey);
        const userVocabularyId = lexemeId ? wordByLexeme.get(lexemeId) : undefined;
        return userVocabularyId
          ? [
              {
                context: candidate.firstContext,
                frequency: candidate.frequency,
                originalForm: candidate.originalForm,
                sourceId,
                userId: session.userId,
                userVocabularyId,
              },
            ]
          : [];
      }),
      skipDuplicates: true,
    });
    await transaction.vocabularyCandidate.updateMany({
      data: { selected: false },
      where: { sourceId, userId: session.userId },
    });
    await transaction.vocabularyCandidate.updateMany({
      data: { selected: true },
      where: { id: { in: candidates.map((candidate) => candidate.id) }, userId: session.userId },
    });
    await transaction.vocabularySource.update({
      data: { importedAt: new Date(), status: "IMPORTED" },
      where: { id: sourceId },
    });
  });

  revalidateVocabulary();
  redirect(`/vocabulary/library?source=${sourceId}&imported=${candidates.length}`);
}

async function applyVocabularyResult({
  answer,
  correct,
  durationMs,
  mode,
  rating,
  userId,
  userVocabularyId,
}: {
  answer?: string;
  correct: boolean;
  durationMs: number;
  mode: "FLASHCARD" | "EN_TO_DEFINITION" | "DEFINITION_TO_EN" | "SPELLING" | "SENTENCE" | "FAMILIARITY";
  rating: "AGAIN" | "HARD" | "GOOD" | "EASY";
  userId: string;
  userVocabularyId: string;
}) {
  const word = await prisma.userVocabulary.findFirst({
    where: { id: userVocabularyId, userId },
  });
  if (!word) throw new Error("Word not found");
  const schedule = calculateVocabularySchedule({
    easeFactor: word.easeFactor,
    intervalMinutes: word.intervalMinutes,
    mastery: word.mastery,
    rating,
    repetitions: word.repetitions,
  });

  await prisma.$transaction([
    prisma.userVocabulary.update({
      data: {
        consecutiveCorrect: correct ? { increment: 1 } : 0,
        consecutiveWrong: correct ? 0 : { increment: 1 },
        correctCount: correct ? { increment: 1 } : undefined,
        difficult: schedule.difficult || word.difficult,
        easeFactor: schedule.easeFactor,
        intervalMinutes: schedule.intervalMinutes,
        lapses: correct ? undefined : { increment: 1 },
        lastReviewedAt: new Date(),
        masteredAt: schedule.status === "MASTERED" ? new Date() : null,
        mastery: schedule.mastery,
        nextReviewAt: schedule.nextReviewAt,
        repetitions: schedule.repetitions,
        reviewCount: { increment: 1 },
        status: schedule.status,
        wrongCount: correct ? undefined : { increment: 1 },
      },
      where: { id: word.id },
    }),
    prisma.vocabularyReview.create({
      data: {
        answer,
        correct,
        durationMs: Math.min(Math.max(durationMs, 0), 10 * 60 * 1000),
        intervalAfterMinutes: schedule.intervalMinutes,
        intervalBeforeMinutes: word.intervalMinutes,
        masteryAfter: schedule.mastery,
        masteryBefore: word.mastery,
        mode,
        rating,
        userId,
        userVocabularyId: word.id,
      },
    }),
  ]);
}

export async function reviewVocabularyWordAction(formData: FormData) {
  const session = await requireSession();
  const userVocabularyId = stringValue(formData, "userVocabularyId");
  const ratingValue = stringValue(formData, "rating");
  const rating = ["AGAIN", "HARD", "GOOD", "EASY"].includes(ratingValue)
    ? (ratingValue as "AGAIN" | "HARD" | "GOOD" | "EASY")
    : "AGAIN";
  if (!userVocabularyId) redirect("/vocabulary/review?error=missing-word");
  await applyVocabularyResult({
    correct: rating !== "AGAIN",
    durationMs: intValue(formData, "durationMs", 0),
    mode: "FLASHCARD",
    rating,
    userId: session.userId,
    userVocabularyId,
  });
  revalidateVocabulary();
  redirect("/vocabulary/review?reviewed=1");
}

export async function saveVocabularyReviewAction(input: {
  durationMs: number;
  rating: "AGAIN" | "HARD" | "GOOD" | "EASY";
  userVocabularyId: string;
}) {
  const session = await requireSession();
  const userVocabularyId = input.userVocabularyId.trim();
  const rating = ["AGAIN", "HARD", "GOOD", "EASY"].includes(input.rating)
    ? input.rating
    : "AGAIN";

  if (!userVocabularyId) return { error: "missing-word", ok: false } as const;

  await applyVocabularyResult({
    correct: rating !== "AGAIN",
    durationMs: Number.isFinite(input.durationMs) ? input.durationMs : 0,
    mode: "FLASHCARD",
    rating,
    userId: session.userId,
    userVocabularyId,
  });

  return { ok: true } as const;
}

export async function submitVocabularyTestAction(formData: FormData) {
  const session = await requireSession();
  const userVocabularyId = stringValue(formData, "userVocabularyId");
  const answer = stringValue(formData, "answer");
  const modeValue = stringValue(formData, "mode");
  const mode = vocabularyReviewModes.includes(modeValue as (typeof vocabularyReviewModes)[number])
    ? (modeValue as (typeof vocabularyReviewModes)[number])
    : "SPELLING";
  const word = await prisma.userVocabulary.findFirst({
    include: { lexeme: true },
    where: { id: userVocabularyId, userId: session.userId },
  });
  if (!word) redirect(`/vocabulary/test?mode=${mode}&error=missing-word`);
  const expected = mode === "EN_TO_DEFINITION" ? word.id : word.lexeme.lemma;
  const correct = mode === "EN_TO_DEFINITION" ? answer === word.id : isVocabularyAnswerCorrect(answer, expected);
  await applyVocabularyResult({
    answer,
    correct,
    durationMs: intValue(formData, "durationMs", 0),
    mode,
    rating: correct ? "GOOD" : "AGAIN",
    userId: session.userId,
    userVocabularyId: word.id,
  });
  revalidateVocabulary();
  redirect(`/vocabulary/test?mode=${mode}&result=${correct ? "correct" : "wrong"}&expected=${encodeURIComponent(word.lexeme.lemma)}`);
}

export async function updateVocabularyWordAction(formData: FormData) {
  const session = await requireSession();
  const id = stringValue(formData, "id");
  const action = stringValue(formData, "action");
  const word = await prisma.userVocabulary.findFirst({ where: { id, userId: session.userId } });
  if (!word) return;
  if (action === "delete") {
    await prisma.userVocabulary.delete({ where: { id: word.id } });
  } else if (action === "favorite") {
    await prisma.userVocabulary.update({ data: { favorite: !word.favorite }, where: { id: word.id } });
  } else if (action === "difficult") {
    await prisma.userVocabulary.update({ data: { difficult: !word.difficult }, where: { id: word.id } });
  } else if (action === "mastered") {
    await prisma.userVocabulary.update({
      data: { masteredAt: new Date(), mastery: 100, status: "MASTERED" },
      where: { id: word.id },
    });
  } else if (action === "save") {
    await prisma.userVocabulary.update({
      data: {
        customExample: stringValue(formData, "customExample") || null,
        personalNote: stringValue(formData, "personalNote") || null,
      },
      where: { id: word.id },
    });
  }
  revalidateVocabulary();
}

export async function updateVocabularySettingsAction(formData: FormData) {
  const session = await requireSession();
  await prisma.vocabularySetting.upsert({
    create: {
      autoplayPronunciation: boolValue(formData, "autoplayPronunciation"),
      dailyGoalMinutes: Math.min(120, Math.max(5, intValue(formData, "dailyGoalMinutes", 15))),
      dailyNewWords: Math.min(100, Math.max(1, intValue(formData, "dailyNewWords", 10))),
      dailyReviewLimit: Math.min(500, Math.max(5, intValue(formData, "dailyReviewLimit", 50))),
      preferDifficult: boolValue(formData, "preferDifficult"),
      preferFrequent: boolValue(formData, "preferFrequent"),
      pronunciation: stringValue(formData, "pronunciation") === "UK" ? "UK" : "US",
      reminderEnabled: boolValue(formData, "reminderEnabled"),
      sentenceTest: boolValue(formData, "sentenceTest"),
      showChinese: boolValue(formData, "showChinese"),
      spellingTest: boolValue(formData, "spellingTest"),
      userId: session.userId,
    },
    update: {
      autoplayPronunciation: boolValue(formData, "autoplayPronunciation"),
      dailyGoalMinutes: Math.min(120, Math.max(5, intValue(formData, "dailyGoalMinutes", 15))),
      dailyNewWords: Math.min(100, Math.max(1, intValue(formData, "dailyNewWords", 10))),
      dailyReviewLimit: Math.min(500, Math.max(5, intValue(formData, "dailyReviewLimit", 50))),
      preferDifficult: boolValue(formData, "preferDifficult"),
      preferFrequent: boolValue(formData, "preferFrequent"),
      pronunciation: stringValue(formData, "pronunciation") === "UK" ? "UK" : "US",
      reminderEnabled: boolValue(formData, "reminderEnabled"),
      sentenceTest: boolValue(formData, "sentenceTest"),
      showChinese: boolValue(formData, "showChinese"),
      spellingTest: boolValue(formData, "spellingTest"),
    },
    where: { userId: session.userId },
  });
  revalidateVocabulary();
  redirect("/vocabulary/settings?saved=1");
}

export async function enrichVocabularyBatch(userId: string, sourceId?: string, take = 8) {
  const pending = await prisma.vocabularyLexeme.findMany({
    where: {
      enrichmentStatus: { in: ["PENDING", "FAILED"] },
      userWords: {
        some: {
          userId,
          ...(sourceId ? { occurrences: { some: { sourceId } } } : {}),
        },
      },
    },
    orderBy: { updatedAt: "asc" },
    take: Math.min(12, Math.max(1, take)),
  });

  const results = await Promise.all(
    pending.map(async (lexeme) => ({
      dictionary: await fetchVocabularyDictionary(lexeme.term),
      lexeme,
    })),
  );
  for (const { dictionary, lexeme } of results) {
    await prisma.vocabularyLexeme.update({
      data: dictionary
        ? {
            antonymsJson: dictionary.antonyms,
            audioUk: dictionary.audioUk,
            audioUs: dictionary.audioUs,
            dataSource: dictionary.source,
            englishDefinition: dictionary.englishDefinition,
            enrichmentStatus: dictionary.englishDefinition ? "COMPLETE" : "PARTIAL",
            examplesJson: dictionary.examples,
            lastEnrichedAt: new Date(),
            partsOfSpeech: dictionary.partsOfSpeech,
            phoneticUk: dictionary.phoneticUk,
            phoneticUs: dictionary.phoneticUs,
            synonymsJson: dictionary.synonyms,
          }
        : { enrichmentStatus: "FAILED", lastEnrichedAt: new Date() },
      where: { id: lexeme.id },
    });
  }
  const remaining = await prisma.vocabularyLexeme.count({
    where: {
      enrichmentStatus: { in: ["PENDING", "FAILED"] },
      userWords: { some: { userId } },
    },
  });
  return { processed: pending.length, remaining };
}

export async function enrichVocabularyAction(formData: FormData) {
  const session = await requireSession();
  const sourceId = stringValue(formData, "sourceId") || undefined;
  const result = await enrichVocabularyBatch(session.userId, sourceId, 8);
  revalidateVocabulary();
  redirect(`/vocabulary/library?enriched=${result.processed}&remaining=${result.remaining}`);
}
