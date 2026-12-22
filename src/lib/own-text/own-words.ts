/**
 * P5c: words the learner added from a text and that our lexicon does not have, with the meaning the learner typed.
 * They have ids of their own (`user:<lang>:<lemma>`) and their schedule lives in the word itself, not among the course
 * cards and not in the review log. So nothing that counts course words, fits the schedule or estimates a level can see
 * them, today or in a later version.
 */
import type { FsrsCardState } from "../learning/scheduler";

import { tokenKey } from "./tokens";

export type OwnWord = {
  id: string;
  lang: string;
  lemma: string;
  /** Typed by the learner; never empty, never from us. */
  gloss: string;
  /** The written form it was added from, when it is not the lemma. */
  form?: string;
  addedAt: number;
  /** The text and sentence it was met in; the text may be deleted since. */
  textId?: string;
  sentence?: string;
  card?: FsrsCardState;
};

export const OWN_WORD_PREFIX = "user:";
export const MAX_LEMMA_CHARS = 60;
export const MAX_GLOSS_CHARS = 200;
export const OWN_WORDS_MAX = 2000;

export const isOwnWordId = (id: string) => id.startsWith(OWN_WORD_PREFIX);

const oneLine = (text: string) => text.normalize("NFC").replace(/\s+/g, " ").trim();

export const ownWordId = (lang: string, lemma: string) => `${OWN_WORD_PREFIX}${lang}:${tokenKey(oneLine(lemma)).replace(/[\s|:]+/g, "-")}`;

/** Null when the learner typed no word or no meaning. */
export function newOwnWord(args: { lang: string; lemma: string; gloss: string; form?: string; textId?: string; sentence?: string; now?: number }): OwnWord | null {
  const lemma = oneLine(args.lemma).slice(0, MAX_LEMMA_CHARS).trim();
  const gloss = oneLine(args.gloss).slice(0, MAX_GLOSS_CHARS).trim();
  if (!/\p{L}/u.test(lemma) || gloss === "") return null;
  const form = args.form === undefined ? undefined : tokenKey(oneLine(args.form));
  return {
    id: ownWordId(args.lang, lemma),
    lang: args.lang,
    lemma,
    gloss,
    ...(form !== undefined && form !== tokenKey(lemma) ? { form } : {}),
    addedAt: args.now ?? Date.now(),
    ...(args.textId !== undefined ? { textId: args.textId } : {}),
    ...(args.sentence !== undefined ? { sentence: args.sentence } : {}),
  };
}

export const ownWordForms = (w: OwnWord) => ({ id: w.id, keys: w.form === undefined ? [w.lemma] : [w.lemma, w.form] });

/** Words to ask now: never asked, or due; the longest waiting first. */
export function dueOwnWords(words: readonly OwnWord[], now = Date.now()): OwnWord[] {
  const due = (w: OwnWord) => w.card?.due ?? w.addedAt;
  return words.filter((w) => due(w) <= now).sort((a, b) => due(a) - due(b) || a.addedAt - b.addedAt);
}
