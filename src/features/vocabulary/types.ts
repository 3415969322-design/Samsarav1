export const vocabularyReviewModes = [
  "EN_TO_DEFINITION",
  "DEFINITION_TO_EN",
  "SPELLING",
] as const;

export type VocabularyReviewMode = (typeof vocabularyReviewModes)[number];

export type ExtractedVocabularyCandidate = {
  cefr: string;
  difficulty: "BASIC" | "INTERMEDIATE" | "ADVANCED";
  firstContext: string;
  frequency: number;
  isCommon: boolean;
  isProper: boolean;
  lemma: string;
  normalizedKey: string;
  originalForm: string;
  term: string;
  type: "WORD" | "PHRASE";
};

export type VocabularyExtractionResult = {
  candidates: ExtractedVocabularyCandidate[];
  phraseCount: number;
  rawTokenCount: number;
  uniqueTermCount: number;
};

