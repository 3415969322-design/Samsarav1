import assert from "node:assert/strict";
import test from "node:test";
import {
  decodeVocabularyText,
  extractVocabulary,
  lemmatizeEnglishWord,
} from "../src/features/vocabulary/text-processing";
import {
  calculateVocabularySchedule,
  isVocabularyAnswerCorrect,
} from "../src/features/vocabulary/spaced-repetition";

test("vocabulary decoder handles UTF-8 null bytes and UTF-16LE BOM", () => {
  const utf8 = decodeVocabularyText(Buffer.from("Learning\u0000 words from context."));
  assert.equal(utf8.text, "Learning words from context.");

  const body = Buffer.from("Reading improves vocabulary.", "utf16le");
  const utf16 = decodeVocabularyText(Buffer.concat([Buffer.from([0xff, 0xfe]), body]));
  assert.equal(utf16.encoding, "utf-16le");
  assert.equal(utf16.text, "Reading improves vocabulary.");
});

test("extraction merges inflections, counts frequency, and detects phrases", () => {
  const result = extractVocabulary(
    "Students studied carefully. One student is studying again. Advertisers break through barriers and broke through expectations.",
  );
  const study = result.candidates.find((candidate) => candidate.lemma === "study");
  const phrase = result.candidates.find((candidate) => candidate.term === "break through");

  assert.equal(study?.frequency, 2);
  assert.equal(lemmatizeEnglishWord("making"), "make");
  assert.equal(lemmatizeEnglishWord("analysis"), "analysis");
  assert.equal(lemmatizeEnglishWord("improves"), "improve");
  assert.equal(lemmatizeEnglishWord("comparing"), "compare");
  assert.equal(phrase?.type, "PHRASE");
  assert.ok(result.rawTokenCount > 10);
});

test("spaced repetition reschedules failures sooner than successful recall", () => {
  const now = new Date("2026-07-23T00:00:00Z");
  const again = calculateVocabularySchedule(
    { easeFactor: 2.5, intervalMinutes: 1440, mastery: 40, rating: "AGAIN", repetitions: 2 },
    now,
  );
  const good = calculateVocabularySchedule(
    { easeFactor: 2.5, intervalMinutes: 1440, mastery: 40, rating: "GOOD", repetitions: 2 },
    now,
  );

  assert.equal(again.intervalMinutes, 10);
  assert.ok(good.intervalMinutes > again.intervalMinutes);
  assert.ok(good.nextReviewAt > again.nextReviewAt);
  assert.equal(again.difficult, true);
});

test("answer matching is case-insensitive and allows one typo for longer words", () => {
  assert.equal(isVocabularyAnswerCorrect(" Vocabulary ", "vocabulary"), true);
  assert.equal(isVocabularyAnswerCorrect("vocabulery", "vocabulary"), true);
  assert.equal(isVocabularyAnswerCorrect("cat", "cut"), false);
});
