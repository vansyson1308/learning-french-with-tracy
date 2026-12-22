/**
 * P5c: the learner's own texts and words as the learner store and a backup hold them. Everything read back goes
 * through `readOwnData`: one broken entry is set aside, it never costs somebody the rest, the cards or a backup.
 */
import { validateFsrsCard } from "../learning/fsrs-adapter";

import { charsOf, type OwnTextSource } from "./import";
import { MAX_GLOSS_CHARS, MAX_LEMMA_CHARS, ownWordId, type OwnWord } from "./own-words";

export type OwnText = {
  id: string;
  /** Target language. */
  lang: string;
  title: string;
  source: OwnTextSource;
  addedAt: number;
  /** Cut at import and never again, so a place in the text stays the same place. */
  sentences: string[];
  /** The sentence the learner has read up to. */
  readTo: number;
};

/** What a list needs, without the text itself. */
export type OwnTextHead = Omit<OwnText, "sentences"> & { count: number; chars: number };

export type OwnData = { texts: OwnText[]; words: OwnWord[] };

export const headOf = ({ sentences, ...head }: OwnText): OwnTextHead => ({ ...head, count: sentences.length, chars: charsOf(sentences) });
export const isEmptyOwn = (own: OwnData | undefined) => own === undefined || (own.texts.length === 0 && own.words.length === 0);

const SOURCES: readonly unknown[] = ["paste", "txt", "subtitles", "epub"];
const text = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";
const lang = (v: unknown): v is string => typeof v === "string" && /^[a-z]{2,3}$/.test(v);
const whole = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0;

function textOf(value: unknown): OwnText[] {
  const v = value as Partial<OwnText> | null;
  if (!v || typeof v !== "object" || !text(v.id) || !lang(v.lang) || !text(v.title) || !SOURCES.includes(v.source) || !whole(v.addedAt)) return [];
  if (!Array.isArray(v.sentences) || v.sentences.length === 0 || !v.sentences.every((s) => typeof s === "string")) return [];
  const readTo = whole(v.readTo) ? Math.min(v.readTo, v.sentences.length) : 0;
  return [{ id: v.id, lang: v.lang, title: v.title, source: v.source!, addedAt: v.addedAt, sentences: v.sentences, readTo }];
}

function wordOf(value: unknown): OwnWord[] {
  const v = value as Partial<OwnWord> | null;
  if (!v || typeof v !== "object" || !lang(v.lang) || !text(v.lemma) || !text(v.gloss) || !whole(v.addedAt)) return [];
  if (v.lemma.length > MAX_LEMMA_CHARS || v.gloss.length > MAX_GLOSS_CHARS || v.id !== ownWordId(v.lang, v.lemma)) return [];
  const card = v.card !== undefined && v.card !== null && typeof v.card === "object" && validateFsrsCard(v.card).length === 0 ? v.card : undefined;
  return [
    {
      id: v.id,
      lang: v.lang,
      lemma: v.lemma,
      gloss: v.gloss,
      ...(text(v.form) ? { form: v.form } : {}),
      addedAt: v.addedAt,
      ...(text(v.textId) ? { textId: v.textId } : {}),
      ...(text(v.sentence) ? { sentence: v.sentence } : {}),
      ...(card !== undefined ? { card } : {}),
    },
  ];
}

const byId = <T extends { id: string }>(items: T[]) => [...new Map(items.map((i) => [i.id, i])).values()];

/** The valid entries, and the others as they are. */
export function readOwnData(value: unknown): OwnData & { damaged: unknown[] } {
  const v = (value ?? {}) as { texts?: unknown; words?: unknown };
  const texts: unknown[] = Array.isArray(v.texts) ? v.texts : [];
  const words: unknown[] = Array.isArray(v.words) ? v.words : [];
  return {
    texts: byId(texts.flatMap(textOf)),
    words: byId(words.flatMap(wordOf)),
    damaged: [...texts.filter((t) => textOf(t).length === 0), ...words.filter((w) => wordOf(w).length === 0)],
  };
}

/** Undefined when nothing valid is there, so that data without own texts keeps its earlier shape. */
export function normalizeOwnData(value: unknown): OwnData | undefined {
  const { texts, words } = readOwnData(value);
  const own = { texts, words };
  return isEmptyOwn(own) ? undefined : own;
}

/** One stored JSON value, or undefined where it cannot be read. */
export function parseStored(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    return undefined;
  }
}
