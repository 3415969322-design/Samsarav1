export type VocabularyScheduleInput = {
  easeFactor: number;
  intervalMinutes: number;
  mastery: number;
  rating: "AGAIN" | "HARD" | "GOOD" | "EASY";
  repetitions: number;
};

export type VocabularyScheduleResult = {
  difficult: boolean;
  easeFactor: number;
  intervalMinutes: number;
  mastery: number;
  nextReviewAt: Date;
  repetitions: number;
  status: "LEARNING" | "REVIEW" | "MASTERED";
};

const DAY_MINUTES = 24 * 60;

export function calculateVocabularySchedule(
  input: VocabularyScheduleInput,
  now = new Date(),
): VocabularyScheduleResult {
  let easeFactor = Math.max(1.3, input.easeFactor || 2.5);
  let repetitions = input.repetitions;
  let intervalMinutes = input.intervalMinutes;
  let mastery = input.mastery;

  if (input.rating === "AGAIN") {
    repetitions = 0;
    intervalMinutes = 10;
    easeFactor = Math.max(1.3, easeFactor - 0.2);
    mastery = Math.max(0, mastery - 18);
  } else if (input.rating === "HARD") {
    repetitions += 1;
    intervalMinutes = intervalMinutes <= 0 ? 8 * 60 : Math.max(8 * 60, Math.round(intervalMinutes * 1.35));
    easeFactor = Math.max(1.3, easeFactor - 0.08);
    mastery = Math.min(100, mastery + 6);
  } else if (input.rating === "GOOD") {
    repetitions += 1;
    if (repetitions === 1) intervalMinutes = DAY_MINUTES;
    else if (repetitions === 2) intervalMinutes = 3 * DAY_MINUTES;
    else intervalMinutes = Math.max(DAY_MINUTES, Math.round(intervalMinutes * easeFactor));
    mastery = Math.min(100, mastery + 13);
  } else {
    repetitions += 1;
    easeFactor = Math.min(3.2, easeFactor + 0.12);
    if (repetitions === 1) intervalMinutes = 3 * DAY_MINUTES;
    else if (repetitions === 2) intervalMinutes = 7 * DAY_MINUTES;
    else intervalMinutes = Math.max(3 * DAY_MINUTES, Math.round(intervalMinutes * easeFactor * 1.3));
    mastery = Math.min(100, mastery + 20);
  }

  intervalMinutes = Math.min(intervalMinutes, 180 * DAY_MINUTES);
  const nextReviewAt = new Date(now.getTime() + intervalMinutes * 60_000);
  const status = mastery >= 85 && repetitions >= 4 ? "MASTERED" : repetitions >= 2 ? "REVIEW" : "LEARNING";

  return {
    difficult: input.rating === "AGAIN" || (mastery < 35 && repetitions > 1),
    easeFactor,
    intervalMinutes,
    mastery,
    nextReviewAt,
    repetitions,
    status,
  };
}

export function normalizeVocabularyAnswer(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[’]/g, "'")
    .replace(/[\s_-]+/g, " ");
}

export function isVocabularyAnswerCorrect(answer: string, expected: string) {
  const normalizedAnswer = normalizeVocabularyAnswer(answer);
  const normalizedExpected = normalizeVocabularyAnswer(expected);
  if (normalizedAnswer === normalizedExpected) return true;
  if (normalizedExpected.length < 6) return false;

  let differences = 0;
  const maxLength = Math.max(normalizedAnswer.length, normalizedExpected.length);
  for (let index = 0; index < maxLength; index += 1) {
    if (normalizedAnswer[index] !== normalizedExpected[index]) differences += 1;
  }
  return differences <= 1 && Math.abs(normalizedAnswer.length - normalizedExpected.length) <= 1;
}

