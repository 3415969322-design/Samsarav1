import type { VocabularyLearningStatus } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db/prisma";

export const defaultVocabularySettings = {
  autoplayPronunciation: false,
  dailyGoalMinutes: 15,
  dailyNewWords: 10,
  dailyReviewLimit: 50,
  preferDifficult: true,
  preferFrequent: true,
  pronunciation: "US" as const,
  reminderEnabled: false,
  sentenceTest: true,
  showChinese: true,
  spellingTest: true,
};

export function getShanghaiDayRange(now = new Date()) {
  const offset = 8 * 60 * 60 * 1000;
  const shifted = new Date(now.getTime() + offset);
  const start = new Date(
    Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate()) - offset,
  );
  return { end: new Date(start.getTime() + 24 * 60 * 60 * 1000), start };
}

export async function getVocabularySettings(userId: string) {
  return (await prisma.vocabularySetting.findUnique({ where: { userId } })) ?? defaultVocabularySettings;
}

export async function getVocabularyDashboard(userId: string) {
  const now = new Date();
  const { end, start } = getShanghaiDayRange(now);
  const [settings, total, dueReview, newWords, mastered, difficult, todayReviews, recentSources] =
    await Promise.all([
      getVocabularySettings(userId),
      prisma.userVocabulary.count({ where: { userId } }),
      prisma.userVocabulary.count({
        where: { nextReviewAt: { lte: now }, status: { not: "NEW" }, userId },
      }),
      prisma.userVocabulary.count({ where: { status: "NEW", userId } }),
      prisma.userVocabulary.count({ where: { status: "MASTERED", userId } }),
      prisma.userVocabulary.count({ where: { difficult: true, userId } }),
      prisma.vocabularyReview.findMany({
        select: { correct: true, createdAt: true, durationMs: true },
        where: { createdAt: { gte: start, lt: end }, userId },
      }),
      prisma.vocabularySource.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          createdAt: true,
          filename: true,
          id: true,
          phraseCount: true,
          status: true,
          uniqueTermCount: true,
        },
        take: 4,
        where: { userId },
      }),
    ]);

  const correctToday = todayReviews.filter((review) => review.correct).length;
  const expectedToday = Math.min(newWords, settings.dailyNewWords) + Math.min(dueReview, settings.dailyReviewLimit);
  const completedToday = todayReviews.length;
  const reviewDates = await prisma.vocabularyReview.findMany({
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
    take: 500,
    where: { userId },
  });
  const dateSet = new Set(
    reviewDates.map((review) =>
      new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(review.createdAt),
    ),
  );
  let streak = 0;
  const cursor = new Date(now);
  while (dateSet.has(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(cursor))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  return {
    completedToday,
    difficult,
    dueReview,
    estimatedMinutes: expectedToday > 0 ? Math.max(1, Math.ceil((expectedToday * 22) / 60)) : 0,
    mastered,
    newWords,
    progress: expectedToday > 0 ? Math.min(100, Math.round((completedToday / expectedToday) * 100)) : 100,
    recentSources,
    settings,
    streak,
    todayAccuracy: completedToday > 0 ? Math.round((correctToday / completedToday) * 100) : 0,
    total,
  };
}

export async function getVocabularyReviewQueue(userId: string) {
  const now = new Date();
  const { end, start } = getShanghaiDayRange(now);
  const settings = await getVocabularySettings(userId);
  const newReviewsToday = await prisma.vocabularyReview.findMany({
    distinct: ["userVocabularyId"],
    select: { userVocabularyId: true },
    where: {
      createdAt: { gte: start, lt: end },
      masteryBefore: 0,
      userId,
    },
  });
  const newLimit = Math.max(0, settings.dailyNewWords - newReviewsToday.length);
  const [dueWords, newWords] = await Promise.all([
    prisma.userVocabulary.findMany({
      include: {
        lexeme: true,
        occurrences: { orderBy: { createdAt: "asc" }, take: 1 },
      },
      orderBy: [
        ...(settings.preferDifficult ? [{ difficult: "desc" as const }] : []),
        { nextReviewAt: "asc" },
      ],
      take: settings.dailyReviewLimit,
      where: { nextReviewAt: { lte: now }, status: { not: "NEW" }, userId },
    }),
    prisma.userVocabulary.findMany({
      include: {
        lexeme: true,
        occurrences: { orderBy: { frequency: "desc" }, take: 1 },
      },
      orderBy: settings.preferFrequent
        ? { occurrences: { _count: "desc" } }
        : { createdAt: "asc" },
      take: newLimit,
      where: { status: "NEW", userId },
    }),
  ]);

  return { queue: [...dueWords, ...newWords], settings };
}

export async function getVocabularyLibrary(
  userId: string,
  filters: {
    q?: string;
    source?: string;
    status?: string;
    view?: string;
  },
) {
  const validStatuses: VocabularyLearningStatus[] = ["NEW", "LEARNING", "REVIEW", "MASTERED"];
  const status = validStatuses.includes(filters.status as VocabularyLearningStatus)
    ? (filters.status as VocabularyLearningStatus)
    : undefined;
  const q = filters.q?.trim();

  const [words, sources] = await Promise.all([
    prisma.userVocabulary.findMany({
      include: {
        lexeme: true,
        occurrences: {
          include: { source: { select: { filename: true, id: true } } },
          orderBy: { createdAt: "desc" },
          take: 3,
        },
      },
      orderBy: [{ difficult: "desc" }, { updatedAt: "desc" }],
      take: 300,
      where: {
        userId,
        ...(status ? { status } : {}),
        ...(filters.source ? { occurrences: { some: { sourceId: filters.source } } } : {}),
        ...(q
          ? {
              OR: [
                { lexeme: { term: { contains: q, mode: "insensitive" } } },
                { lexeme: { lemma: { contains: q, mode: "insensitive" } } },
                { personalNote: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
    }),
    prisma.vocabularySource.findMany({
      orderBy: { createdAt: "desc" },
      select: { filename: true, id: true },
      where: { status: "IMPORTED", userId },
    }),
  ]);

  return { sources, words };
}

export async function getVocabularyStats(userId: string) {
  const since = new Date(Date.now() - 29 * 24 * 60 * 60 * 1000);
  const [words, reviews, sources] = await Promise.all([
    prisma.userVocabulary.findMany({
      select: { correctCount: true, difficult: true, lexeme: { select: { difficulty: true } }, status: true, wrongCount: true },
      where: { userId },
    }),
    prisma.vocabularyReview.findMany({
      orderBy: { createdAt: "asc" },
      select: { correct: true, createdAt: true, durationMs: true, mode: true },
      where: { createdAt: { gte: since }, userId },
    }),
    prisma.vocabularySource.findMany({
      select: { filename: true, occurrences: { select: { id: true } } },
      where: { userId },
    }),
  ]);
  const daily = new Map<string, { correct: number; reviews: number }>();
  for (const review of reviews) {
    const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(review.createdAt);
    const item = daily.get(date) ?? { correct: 0, reviews: 0 };
    item.reviews += 1;
    if (review.correct) item.correct += 1;
    daily.set(date, item);
  }
  const correct = reviews.filter((review) => review.correct).length;
  const spelling = reviews.filter((review) => review.mode === "SPELLING");

  return {
    accuracy: reviews.length > 0 ? Math.round((correct / reviews.length) * 100) : 0,
    daily: [...daily.entries()].map(([date, value]) => ({
      accuracy: value.reviews > 0 ? Math.round((value.correct / value.reviews) * 100) : 0,
      date,
      reviews: value.reviews,
    })),
    difficult: words.filter((word) => word.difficult).length,
    difficulty: {
      advanced: words.filter((word) => word.lexeme.difficulty === "ADVANCED").length,
      basic: words.filter((word) => word.lexeme.difficulty === "BASIC").length,
      intermediate: words.filter((word) => word.lexeme.difficulty === "INTERMEDIATE").length,
    },
    learning: words.filter((word) => word.status === "LEARNING" || word.status === "REVIEW").length,
    mastered: words.filter((word) => word.status === "MASTERED").length,
    sources: sources.map((source) => ({ count: source.occurrences.length, filename: source.filename })),
    spellingAccuracy:
      spelling.length > 0 ? Math.round((spelling.filter((review) => review.correct).length / spelling.length) * 100) : 0,
    total: words.length,
    totalMinutes: Math.round(reviews.reduce((sum, review) => sum + review.durationMs, 0) / 60_000),
  };
}
