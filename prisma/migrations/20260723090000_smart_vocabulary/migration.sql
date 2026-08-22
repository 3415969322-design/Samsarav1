-- CreateEnum
CREATE TYPE "VocabularySourceStatus" AS ENUM ('PREVIEW', 'IMPORTED', 'FAILED');

-- CreateEnum
CREATE TYPE "VocabularyTermType" AS ENUM ('WORD', 'PHRASE');

-- CreateEnum
CREATE TYPE "VocabularyDifficulty" AS ENUM ('BASIC', 'INTERMEDIATE', 'ADVANCED');

-- CreateEnum
CREATE TYPE "VocabularyLearningStatus" AS ENUM ('NEW', 'LEARNING', 'REVIEW', 'MASTERED');

-- CreateEnum
CREATE TYPE "VocabularyEnrichmentStatus" AS ENUM ('PENDING', 'COMPLETE', 'PARTIAL', 'FAILED');

-- CreateEnum
CREATE TYPE "VocabularyReviewMode" AS ENUM ('FLASHCARD', 'EN_TO_DEFINITION', 'DEFINITION_TO_EN', 'SPELLING', 'SENTENCE', 'FAMILIARITY');

-- CreateEnum
CREATE TYPE "VocabularyRating" AS ENUM ('AGAIN', 'HARD', 'GOOD', 'EASY');

-- CreateEnum
CREATE TYPE "VocabularyPronunciation" AS ENUM ('UK', 'US');

-- CreateTable
CREATE TABLE "VocabularySource" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL DEFAULT 'text/plain',
    "size" BIGINT NOT NULL,
    "encoding" TEXT NOT NULL,
    "contentText" TEXT NOT NULL,
    "contentHash" TEXT NOT NULL,
    "status" "VocabularySourceStatus" NOT NULL DEFAULT 'PREVIEW',
    "rawTokenCount" INTEGER NOT NULL DEFAULT 0,
    "uniqueTermCount" INTEGER NOT NULL DEFAULT 0,
    "phraseCount" INTEGER NOT NULL DEFAULT 0,
    "errorMessage" TEXT,
    "importedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VocabularySource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VocabularyLexeme" (
    "id" TEXT NOT NULL,
    "term" TEXT NOT NULL,
    "lemma" TEXT NOT NULL,
    "normalizedKey" TEXT NOT NULL,
    "type" "VocabularyTermType" NOT NULL,
    "phoneticUk" TEXT,
    "phoneticUs" TEXT,
    "audioUk" TEXT,
    "audioUs" TEXT,
    "partsOfSpeech" JSONB,
    "chineseDefinition" TEXT,
    "englishDefinition" TEXT,
    "examplesJson" JSONB,
    "collocationsJson" JSONB,
    "synonymsJson" JSONB,
    "antonymsJson" JSONB,
    "morphology" TEXT,
    "memoryHint" TEXT,
    "difficulty" "VocabularyDifficulty" NOT NULL,
    "cefr" TEXT,
    "frequencyBand" INTEGER,
    "examTagsJson" JSONB,
    "dataSource" TEXT,
    "enrichmentStatus" "VocabularyEnrichmentStatus" NOT NULL DEFAULT 'PENDING',
    "lastEnrichedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VocabularyLexeme_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VocabularyCandidate" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "lexemeId" TEXT,
    "term" TEXT NOT NULL,
    "lemma" TEXT NOT NULL,
    "originalForm" TEXT NOT NULL,
    "normalizedKey" TEXT NOT NULL,
    "type" "VocabularyTermType" NOT NULL,
    "frequency" INTEGER NOT NULL DEFAULT 1,
    "firstContext" TEXT NOT NULL,
    "difficulty" "VocabularyDifficulty" NOT NULL,
    "cefr" TEXT,
    "isCommon" BOOLEAN NOT NULL DEFAULT false,
    "isProper" BOOLEAN NOT NULL DEFAULT false,
    "selected" BOOLEAN NOT NULL DEFAULT true,
    "invalid" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VocabularyCandidate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserVocabulary" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "lexemeId" TEXT NOT NULL,
    "status" "VocabularyLearningStatus" NOT NULL DEFAULT 'NEW',
    "mastery" INTEGER NOT NULL DEFAULT 0,
    "favorite" BOOLEAN NOT NULL DEFAULT false,
    "difficult" BOOLEAN NOT NULL DEFAULT false,
    "personalNote" TEXT,
    "customExample" TEXT,
    "nextReviewAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "intervalMinutes" INTEGER NOT NULL DEFAULT 0,
    "easeFactor" DOUBLE PRECISION NOT NULL DEFAULT 2.5,
    "repetitions" INTEGER NOT NULL DEFAULT 0,
    "lapses" INTEGER NOT NULL DEFAULT 0,
    "reviewCount" INTEGER NOT NULL DEFAULT 0,
    "correctCount" INTEGER NOT NULL DEFAULT 0,
    "wrongCount" INTEGER NOT NULL DEFAULT 0,
    "consecutiveCorrect" INTEGER NOT NULL DEFAULT 0,
    "consecutiveWrong" INTEGER NOT NULL DEFAULT 0,
    "lastReviewedAt" TIMESTAMP(3),
    "masteredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserVocabulary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VocabularyOccurrence" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "userVocabularyId" TEXT NOT NULL,
    "originalForm" TEXT NOT NULL,
    "context" TEXT NOT NULL,
    "frequency" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VocabularyOccurrence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VocabularyReview" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "userVocabularyId" TEXT NOT NULL,
    "mode" "VocabularyReviewMode" NOT NULL,
    "answer" TEXT,
    "correct" BOOLEAN NOT NULL,
    "rating" "VocabularyRating",
    "durationMs" INTEGER NOT NULL DEFAULT 0,
    "intervalBeforeMinutes" INTEGER NOT NULL DEFAULT 0,
    "intervalAfterMinutes" INTEGER NOT NULL DEFAULT 0,
    "masteryBefore" INTEGER NOT NULL DEFAULT 0,
    "masteryAfter" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VocabularyReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VocabularySetting" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "dailyNewWords" INTEGER NOT NULL DEFAULT 10,
    "dailyReviewLimit" INTEGER NOT NULL DEFAULT 50,
    "preferFrequent" BOOLEAN NOT NULL DEFAULT true,
    "preferDifficult" BOOLEAN NOT NULL DEFAULT true,
    "showChinese" BOOLEAN NOT NULL DEFAULT true,
    "autoplayPronunciation" BOOLEAN NOT NULL DEFAULT false,
    "pronunciation" "VocabularyPronunciation" NOT NULL DEFAULT 'US',
    "spellingTest" BOOLEAN NOT NULL DEFAULT true,
    "sentenceTest" BOOLEAN NOT NULL DEFAULT true,
    "reminderEnabled" BOOLEAN NOT NULL DEFAULT false,
    "dailyGoalMinutes" INTEGER NOT NULL DEFAULT 15,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VocabularySetting_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "VocabularySource_userId_status_createdAt_idx" ON "VocabularySource"("userId", "status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "VocabularySource_userId_contentHash_key" ON "VocabularySource"("userId", "contentHash");

-- CreateIndex
CREATE UNIQUE INDEX "VocabularyLexeme_normalizedKey_key" ON "VocabularyLexeme"("normalizedKey");

-- CreateIndex
CREATE INDEX "VocabularyLexeme_type_difficulty_idx" ON "VocabularyLexeme"("type", "difficulty");

-- CreateIndex
CREATE INDEX "VocabularyLexeme_enrichmentStatus_updatedAt_idx" ON "VocabularyLexeme"("enrichmentStatus", "updatedAt");

-- CreateIndex
CREATE INDEX "VocabularyCandidate_userId_sourceId_selected_idx" ON "VocabularyCandidate"("userId", "sourceId", "selected");

-- CreateIndex
CREATE INDEX "VocabularyCandidate_sourceId_type_difficulty_frequency_idx" ON "VocabularyCandidate"("sourceId", "type", "difficulty", "frequency");

-- CreateIndex
CREATE UNIQUE INDEX "VocabularyCandidate_sourceId_normalizedKey_key" ON "VocabularyCandidate"("sourceId", "normalizedKey");

-- CreateIndex
CREATE INDEX "UserVocabulary_userId_status_nextReviewAt_idx" ON "UserVocabulary"("userId", "status", "nextReviewAt");

-- CreateIndex
CREATE INDEX "UserVocabulary_userId_difficult_favorite_idx" ON "UserVocabulary"("userId", "difficult", "favorite");

-- CreateIndex
CREATE UNIQUE INDEX "UserVocabulary_userId_lexemeId_key" ON "UserVocabulary"("userId", "lexemeId");

-- CreateIndex
CREATE INDEX "VocabularyOccurrence_userId_sourceId_idx" ON "VocabularyOccurrence"("userId", "sourceId");

-- CreateIndex
CREATE UNIQUE INDEX "VocabularyOccurrence_sourceId_userVocabularyId_key" ON "VocabularyOccurrence"("sourceId", "userVocabularyId");

-- CreateIndex
CREATE INDEX "VocabularyReview_userId_createdAt_idx" ON "VocabularyReview"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "VocabularyReview_userVocabularyId_createdAt_idx" ON "VocabularyReview"("userVocabularyId", "createdAt");

-- CreateIndex
CREATE INDEX "VocabularyReview_userId_mode_correct_idx" ON "VocabularyReview"("userId", "mode", "correct");

-- CreateIndex
CREATE UNIQUE INDEX "VocabularySetting_userId_key" ON "VocabularySetting"("userId");

-- AddForeignKey
ALTER TABLE "VocabularySource" ADD CONSTRAINT "VocabularySource_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VocabularyCandidate" ADD CONSTRAINT "VocabularyCandidate_lexemeId_fkey" FOREIGN KEY ("lexemeId") REFERENCES "VocabularyLexeme"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VocabularyCandidate" ADD CONSTRAINT "VocabularyCandidate_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "VocabularySource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VocabularyCandidate" ADD CONSTRAINT "VocabularyCandidate_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserVocabulary" ADD CONSTRAINT "UserVocabulary_lexemeId_fkey" FOREIGN KEY ("lexemeId") REFERENCES "VocabularyLexeme"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserVocabulary" ADD CONSTRAINT "UserVocabulary_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VocabularyOccurrence" ADD CONSTRAINT "VocabularyOccurrence_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "VocabularySource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VocabularyOccurrence" ADD CONSTRAINT "VocabularyOccurrence_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VocabularyOccurrence" ADD CONSTRAINT "VocabularyOccurrence_userVocabularyId_fkey" FOREIGN KEY ("userVocabularyId") REFERENCES "UserVocabulary"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VocabularyReview" ADD CONSTRAINT "VocabularyReview_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VocabularyReview" ADD CONSTRAINT "VocabularyReview_userVocabularyId_fkey" FOREIGN KEY ("userVocabularyId") REFERENCES "UserVocabulary"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VocabularySetting" ADD CONSTRAINT "VocabularySetting_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
