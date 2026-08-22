import { env } from "@/lib/config/env";

type DictionaryPhonetic = {
  audio?: string;
  text?: string;
};

type DictionaryDefinition = {
  antonyms?: string[];
  definition?: string;
  example?: string;
  synonyms?: string[];
};

type DictionaryMeaning = {
  definitions?: DictionaryDefinition[];
  partOfSpeech?: string;
  synonyms?: string[];
  antonyms?: string[];
};

type DictionaryEntry = {
  meanings?: DictionaryMeaning[];
  phonetic?: string;
  phonetics?: DictionaryPhonetic[];
  word?: string;
};

export type VocabularyDictionaryResult = {
  antonyms: string[];
  audioUk: string | null;
  audioUs: string | null;
  englishDefinition: string | null;
  examples: string[];
  partsOfSpeech: string[];
  phoneticUk: string | null;
  phoneticUs: string | null;
  source: string;
  synonyms: string[];
};

function unique(items: (string | undefined)[], limit = 12) {
  return [...new Set(items.map((item) => item?.trim()).filter((item): item is string => Boolean(item)))].slice(0, limit);
}

export async function fetchVocabularyDictionary(term: string): Promise<VocabularyDictionaryResult | null> {
  if (!/^[a-z][a-z' -]{1,50}$/i.test(term)) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), env.VOCABULARY_DICTIONARY_TIMEOUT_MS);

  try {
    const response = await fetch(
      `${env.VOCABULARY_DICTIONARY_BASE_URL.replace(/\/$/, "")}/${encodeURIComponent(term)}`,
      {
        headers: { Accept: "application/json" },
        signal: controller.signal,
      },
    );
    if (!response.ok) return null;
    const entries = (await response.json()) as DictionaryEntry[];
    const entry = entries[0];
    if (!entry) return null;

    const meanings = entry.meanings ?? [];
    const definitions = meanings.flatMap((meaning) => meaning.definitions ?? []);
    const phonetics = entry.phonetics ?? [];
    const uk = phonetics.find((item) => /uk/i.test(item.audio ?? ""));
    const us = phonetics.find((item) => /us/i.test(item.audio ?? ""));

    return {
      antonyms: unique([
        ...meanings.flatMap((meaning) => meaning.antonyms ?? []),
        ...definitions.flatMap((definition) => definition.antonyms ?? []),
      ]),
      audioUk: uk?.audio || null,
      audioUs: us?.audio || phonetics.find((item) => item.audio)?.audio || null,
      englishDefinition: definitions.find((definition) => definition.definition)?.definition?.trim() || null,
      examples: unique(definitions.map((definition) => definition.example), 5),
      partsOfSpeech: unique(meanings.map((meaning) => meaning.partOfSpeech), 8),
      phoneticUk: uk?.text || entry.phonetic || phonetics.find((item) => item.text)?.text || null,
      phoneticUs: us?.text || entry.phonetic || phonetics.find((item) => item.text)?.text || null,
      source: "dictionaryapi.dev",
      synonyms: unique([
        ...meanings.flatMap((meaning) => meaning.synonyms ?? []),
        ...definitions.flatMap((definition) => definition.synonyms ?? []),
      ]),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export function buildVocabularyMemoryHint(term: string) {
  const suffixes = ["tion", "ment", "ness", "able", "less", "ful", "ive", "ous", "ly"];
  const suffix = suffixes.find((value) => term.endsWith(value));
  if (suffix) return `把 ${term} 拆成词干 + 后缀 -${suffix}，结合原文语境记忆。`;
  if (term.includes(" ")) return `把短语分成 ${term.split(/\s+/).join(" + ")}，先记整体含义，再回到原句复现。`;
  return `先读出 ${term}，再遮住单词，用原句中的线索主动回忆。`;
}

