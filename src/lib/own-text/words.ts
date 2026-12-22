/**
 * P5c: the words of one text, counted. Independent of what the learner knows, so that adding a word only changes the
 * figures, never the text. Names, numbers and small function words are no vocabulary and are left out of every figure.
 */
import type { TextReader, TextToken } from "./tokens";

export type TextWord = {
  /** The entries it can be, or the suggested dictionary form of a word outside the lexicon. */
  key: string;
  kind: "word" | "own" | "outside";
  ids: readonly string[];
  /** It may be another word that we do not have (tokens.ts). */
  unsure?: true;
  /** As first met, and where. */
  text: string;
  sentence: number;
  count: number;
};

export type TextWords = {
  sentences: TextToken[][];
  words: TextWord[];
  /** Probably written in another language than the one the learner studies here. */
  otherLanguage: boolean;
};

export type KnownShare = { known: number; total: number; percent: number };

/** Below this share of recognised words a text of some length is probably in another language. */
const OTHER_LANGUAGE_SHARE = 0.3;
const OTHER_LANGUAGE_MIN_WORDS = 30;
const SLICE_MS = 12;

const nextTurn = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
/** "Marie", not "MARIE": a line in capitals says nothing about names. */
const NAME = /^\p{Lu}(?!\p{Lu})/u;

/**
 * Reads the text in slices so the screen stays alive. `alive` turns false when the learner has left: the result is
 * then null.
 */
export async function readWords(sentences: readonly string[], reader: TextReader, alive: () => boolean = () => true): Promise<TextWords | null> {
  const tokens: TextToken[][] = [];
  let until = Date.now() + SLICE_MS;
  for (const s of sentences) {
    tokens.push(reader.tokenize(s));
    if (Date.now() < until) continue;
    await nextTurn();
    if (!alive()) return null;
    until = Date.now() + SLICE_MS;
  }
  return countWords(tokens, reader.nounsCapitalised);
}

export function countWords(sentences: TextToken[][], nounsCapitalised: boolean): TextWords {
  const names = nounsCapitalised ? new Set<string>() : namesIn(sentences);
  const words = new Map<string, TextWord>();
  let recognised = 0;
  let outside = 0;
  sentences.forEach((tokens, sentence) => {
    for (const t of tokens) {
      if (t.kind === "text") continue;
      if (t.kind === "function") {
        recognised += 1;
        continue;
      }
      if (t.kind === "outside" && names.has(t.key!)) continue;
      if (t.kind === "outside") outside += 1;
      else recognised += 1;
      const key = wordKeyOf(t)!;
      const seen = words.get(key);
      if (seen !== undefined) seen.count += 1;
      else words.set(key, { key, kind: t.kind, ids: t.ids ?? [], text: t.text, sentence, count: 1, ...(t.unsure ? { unsure: true as const } : {}) });
    }
  });
  const all = recognised + outside;
  return { sentences, words: [...words.values()], otherLanguage: all >= OTHER_LANGUAGE_MIN_WORDS && recognised / all < OTHER_LANGUAGE_SHARE };
}

/** The key a token is counted under; undefined for what is no vocabulary. An unsure word is counted apart. */
export const wordKeyOf = (t: TextToken): string | undefined => (t.kind === "outside" ? t.key : t.unsure ? `?${t.ids!.join(" ")}` : t.ids?.join(" "));

/** Words outside the lexicon with a capital inside a sentence and never without one. */
function namesIn(sentences: readonly TextToken[][]): Set<string> {
  const capital = new Set<string>();
  const small = new Set<string>();
  for (const tokens of sentences) {
    let start = true;
    for (const t of tokens) {
      if (t.kind === "text") {
        // A quotation or a dash opens a sentence of its own.
        if (/[:.!?…"“«„»”—–-]/.test(t.text)) start = true;
        continue;
      }
      if (t.kind === "outside") {
        if (!NAME.test(t.text)) small.add(t.key!);
        else if (!start) capital.add(t.key!);
      }
      start = false;
    }
  }
  return new Set([...capital].filter((k) => !small.has(k)));
}

/** A form of two entries is known when the learner knows one of them. */
const isKnown = (word: TextWord, known: ReadonlySet<string>) => word.ids.some((id) => known.has(id));

export function knownShare(words: readonly TextWord[], known: ReadonlySet<string>): KnownShare {
  let total = 0;
  let n = 0;
  for (const w of words) {
    total += w.count;
    if (isKnown(w, known)) n += w.count;
  }
  // Rounded down: "100 %" only when every word is known.
  return { known: n, total, percent: total === 0 ? 0 : Math.floor((100 * n) / total) };
}

/** Unknown words, the most frequent in this text first, then in order of appearance. */
export function unknownWords(words: readonly TextWord[], known: ReadonlySet<string>): TextWord[] {
  return words.filter((w) => !isKnown(w, known)).sort((a, b) => b.count - a.count || a.sentence - b.sentence);
}

export type WordToLearn = {
  id: string;
  /** Times in the text. */
  count: number;
  /** Set when every form met can also be another word: one such form. The learner decides, never the app. */
  maybe?: string;
};

/** The course words behind unknown forms, each once, in the order of the forms. */
export function wordsToLearn(unknown: readonly TextWord[]): WordToLearn[] {
  const rows = new Map<string, WordToLearn>();
  for (const w of unknown) {
    if (w.kind !== "word") continue;
    for (const id of w.ids) {
      const row = rows.get(id) ?? { id, count: 0, maybe: w.text };
      row.count += w.count;
      if (w.ids.length === 1 && !w.unsure) delete row.maybe;
      rows.set(id, row);
    }
  }
  return [...rows.values()].sort((a, b) => b.count - a.count);
}
