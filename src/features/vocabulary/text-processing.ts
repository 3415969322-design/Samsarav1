import crypto from "node:crypto";
import type {
  ExtractedVocabularyCandidate,
  VocabularyExtractionResult,
} from "@/features/vocabulary/types";

const MAX_FILE_SIZE = 2 * 1024 * 1024;
const MAX_CANDIDATES = 1500;
const MAX_CONTEXT_LENGTH = 280;

const commonWords = new Set(
  `a about after again all also am an and any are as at back be because been before being between both but by can come could day did do does doing down each even every first for from get give go good had has have he her here him his how i if in into is it its just know like look made make many may me more most much must my new no not now of on one only or other our out over people right said same see she should so some take than that the their them then there these they thing think this those through time to too two up us use very want was way we well were what when where which who will with work would year you your`.split(
    /\s+/,
  ),
);

const phraseParticles = new Set([
  "about",
  "across",
  "after",
  "along",
  "around",
  "away",
  "back",
  "down",
  "for",
  "forward",
  "in",
  "into",
  "off",
  "on",
  "out",
  "over",
  "through",
  "to",
  "together",
  "up",
  "with",
]);

const irregularLemmas: Record<string, string> = {
  am: "be",
  are: "be",
  been: "be",
  better: "good",
  bought: "buy",
  brought: "bring",
  came: "come",
  children: "child",
  comparing: "compare",
  did: "do",
  done: "do",
  feet: "foot",
  found: "find",
  gave: "give",
  gone: "go",
  got: "get",
  had: "have",
  has: "have",
  knew: "know",
  known: "know",
  made: "make",
  making: "make",
  easier: "easy",
  improved: "improve",
  improving: "improve",
  men: "man",
  mice: "mouse",
  people: "person",
  ran: "run",
  said: "say",
  saw: "see",
  seen: "see",
  studied: "study",
  studying: "study",
  taking: "take",
  taken: "take",
  thought: "think",
  took: "take",
  was: "be",
  went: "go",
  were: "be",
  women: "woman",
  worse: "bad",
  written: "write",
  writing: "write",
  wrote: "write",
};

function normalizeText(text: string) {
  return text
    .replace(/\u0000/g, "")
    .replace(/[\u0001-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, " ")
    .replace(/\r\n?/g, "\n")
    .replace(/[\t\u00a0]+/g, " ")
    .replace(/[ ]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function decodingScore(text: string) {
  if (!text) return Number.POSITIVE_INFINITY;
  const replacements = (text.match(/\ufffd/g) ?? []).length;
  const controls = (text.match(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g) ?? []).length;
  return replacements * 10 + controls;
}

export function decodeVocabularyText(buffer: Buffer) {
  if (buffer.length >= 3 && buffer.subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf]))) {
    return { encoding: "utf-8", text: normalizeText(buffer.subarray(3).toString("utf8")) };
  }

  if (buffer.length >= 2 && buffer[0] === 0xff && buffer[1] === 0xfe) {
    return { encoding: "utf-16le", text: normalizeText(buffer.subarray(2).toString("utf16le")) };
  }

  const candidates = ["utf-8", "gb18030"]
    .map((encoding) => {
      try {
        const decoder = new TextDecoder(encoding, { fatal: false });
        const text = normalizeText(decoder.decode(buffer));
        return { encoding, score: decodingScore(text), text };
      } catch {
        return null;
      }
    })
    .filter((candidate): candidate is { encoding: string; score: number; text: string } => Boolean(candidate))
    .sort((left, right) => left.score - right.score);

  const best = candidates[0];
  if (!best?.text) throw new Error("无法识别文本编码，请转换为 UTF-8 后重试。");

  return { encoding: best.encoding, text: best.text };
}

export function validateVocabularyFile(file: File) {
  if (!file.name.toLowerCase().endsWith(".txt")) {
    throw new Error("仅支持 TXT 文本文件。");
  }
  if (file.size <= 0) throw new Error("文件内容为空。");
  if (file.size > MAX_FILE_SIZE) throw new Error("TXT 文件不能超过 2 MB。");
}

export function createVocabularyContentHash(text: string) {
  return crypto.createHash("sha256").update(text).digest("hex");
}

export function lemmatizeEnglishWord(value: string) {
  const word = value.toLowerCase().replace(/^["'’]+|["'’]+$/g, "");
  if (irregularLemmas[word]) return irregularLemmas[word];
  if (word.length <= 3) return word;
  if (word.endsWith("ies") && word.length > 4) return `${word.slice(0, -3)}y`;
  if (word.endsWith("ing") && word.length > 5) {
    const stem = word.slice(0, -3);
    if (/([b-df-hj-np-tv-z])\1$/.test(stem)) return stem.slice(0, -1);
    if (stem.endsWith("y")) return stem;
    return stem.endsWith("e") ? stem : stem;
  }
  if (word.endsWith("ied") && word.length > 4) return `${word.slice(0, -3)}y`;
  if (word.endsWith("ed") && word.length > 4) {
    const stem = word.slice(0, -2);
    if (/([b-df-hj-np-tv-z])\1$/.test(stem)) return stem.slice(0, -1);
    if (stem.endsWith("i")) return `${stem.slice(0, -1)}y`;
    return stem;
  }
  if (word.endsWith("es") && /(s|x|z|ch|sh)es$/.test(word)) return word.slice(0, -2);
  if (
    word.endsWith("s") &&
    !/(ss|us|is|ous)$/.test(word) &&
    word.length > 3
  ) return word.slice(0, -1);
  return word;
}

function classifyDifficulty(term: string, frequency: number, isCommon: boolean) {
  if (isCommon) return { cefr: "A1", difficulty: "BASIC" as const };
  if (term.length <= 6 || frequency >= 4) return { cefr: "A2-B1", difficulty: "INTERMEDIATE" as const };
  if (term.length <= 10 || frequency >= 2) return { cefr: "B2", difficulty: "INTERMEDIATE" as const };
  return { cefr: "C1", difficulty: "ADVANCED" as const };
}

function contextForIndex(text: string, index: number) {
  const before = text.slice(Math.max(0, index - MAX_CONTEXT_LENGTH), index);
  const after = text.slice(index, Math.min(text.length, index + MAX_CONTEXT_LENGTH));
  const startOffset = Math.max(before.lastIndexOf("."), before.lastIndexOf("!"), before.lastIndexOf("?"), before.lastIndexOf("\n"));
  const endCandidates = [after.indexOf("."), after.indexOf("!"), after.indexOf("?"), after.indexOf("\n")].filter(
    (value) => value >= 0,
  );
  const endOffset = endCandidates.length > 0 ? Math.min(...endCandidates) + 1 : after.length;
  return `${before.slice(startOffset + 1)}${after.slice(0, endOffset)}`.trim().slice(0, MAX_CONTEXT_LENGTH);
}

function stripNoise(text: string) {
  return text
    .replace(/https?:\/\/\S+|www\.\S+/gi, " ")
    .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, " ")
    .replace(/`[^`]*`|```[\s\S]*?```/g, " ")
    .replace(/\b[A-Za-z]+\d+[A-Za-z\d_-]*\b/g, " ");
}

export function extractVocabulary(text: string): VocabularyExtractionResult {
  const cleanText = stripNoise(normalizeText(text));
  const wordPattern = /\b[A-Za-z][A-Za-z'’-]{1,30}\b/g;
  const rawMatches = [...cleanText.matchAll(wordPattern)];
  const records = new Map<
    string,
    { context: string; count: number; forms: Map<string, number>; properCount: number }
  >();
  const tokenStream: { lemma: string; original: string; index: number }[] = [];

  for (const match of rawMatches) {
    const original = match[0].replace(/’/g, "'");
    const lemma = lemmatizeEnglishWord(original);
    if (lemma.length < 2 || !/^[a-z][a-z'-]*$/.test(lemma)) continue;
    const index = match.index ?? 0;
    const record = records.get(lemma) ?? {
      context: contextForIndex(cleanText, index),
      count: 0,
      forms: new Map<string, number>(),
      properCount: 0,
    };
    record.count += 1;
    record.forms.set(original, (record.forms.get(original) ?? 0) + 1);
    const precedingText = cleanText.slice(Math.max(0, index - 3), index);
    const atSentenceStart = index === 0 || /[.!?]\s*$|\n\s*$/.test(precedingText);
    if (/^[A-Z]/.test(original) && !atSentenceStart) record.properCount += 1;
    records.set(lemma, record);
    tokenStream.push({ index, lemma, original });
  }

  const candidates: ExtractedVocabularyCandidate[] = [];
  for (const [lemma, record] of records) {
    const originalForm = [...record.forms.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? lemma;
    const isCommon = commonWords.has(lemma);
    const isProper = record.properCount === record.count && record.count > 0;
    const classification = classifyDifficulty(lemma, record.count, isCommon);
    candidates.push({
      ...classification,
      firstContext: record.context,
      frequency: record.count,
      isCommon,
      isProper,
      lemma,
      normalizedKey: `WORD:${lemma}`,
      originalForm,
      term: lemma,
      type: "WORD",
    });
  }

  const phraseRecords = new Map<string, { context: string; count: number; original: string }>();
  for (let index = 0; index < tokenStream.length - 1; index += 1) {
    const current = tokenStream[index];
    const next = tokenStream[index + 1];
    const closeInText = next.index - current.index < 40;
    if (!closeInText || !phraseParticles.has(next.lemma) || commonWords.has(current.lemma)) continue;
    const phrase = `${current.lemma} ${next.lemma}`;
    const record = phraseRecords.get(phrase) ?? {
      context: contextForIndex(cleanText, current.index),
      count: 0,
      original: `${current.original} ${next.original}`,
    };
    record.count += 1;
    phraseRecords.set(phrase, record);
  }

  for (const [phrase, record] of phraseRecords) {
    const classification = classifyDifficulty(phrase, record.count, false);
    candidates.push({
      ...classification,
      firstContext: record.context,
      frequency: record.count,
      isCommon: false,
      isProper: false,
      lemma: phrase,
      normalizedKey: `PHRASE:${phrase}`,
      originalForm: record.original,
      term: phrase,
      type: "PHRASE",
    });
  }

  const sortedCandidates = candidates
    .sort((left, right) => right.frequency - left.frequency || left.term.localeCompare(right.term))
    .slice(0, MAX_CANDIDATES);

  return {
    candidates: sortedCandidates,
    phraseCount: sortedCandidates.filter((candidate) => candidate.type === "PHRASE").length,
    rawTokenCount: rawMatches.length,
    uniqueTermCount: sortedCandidates.length,
  };
}
