/**
 * P5c: the learner's own texts and words in memory, over the learner store. Not part of the persisted settings blob:
 * only the list of texts and the words are held, a text is read when it is opened. Changes are written one after the
 * other, and memory follows only once a write has succeeded, so a full storage never shows something that is not kept.
 */
import { useSyncExternalStore } from "react";

import type { ReviewEvidence } from "../learning/evidence";
import { gateEvidence } from "../learning/evidence-gate";
import { fsrsScheduler, schedulerWith } from "../learning/fsrs-adapter";
import { learnerStore } from "../persistence/learner";

import { charsOf, OWN_TEXT_LIMITS, type OwnTextSource } from "./import";
import { OWN_WORDS_MAX, type OwnWord } from "./own-words";
import { headOf, type OwnText, type OwnTextHead } from "./stored";

export type OwnLibrary = {
  /** False until the store was read, or when it could not be. */
  ready: boolean;
  texts: readonly OwnTextHead[];
  words: readonly OwnWord[];
};

const EMPTY: OwnLibrary = { ready: false, texts: [], words: [] };
let library = EMPTY;
let loading: Promise<void> | null = null;
let writes: Promise<unknown> = Promise.resolve();
/** "session|word" of the reviews that moved a schedule: one per word and session. */
const reviewed = new Set<string>();
const listeners = new Set<() => void>();

function set(next: Partial<OwnLibrary>): void {
  library = { ...library, ...next };
  for (const l of listeners) l();
}

function queued<T>(work: () => Promise<T>): Promise<T> {
  const run = writes.then(work);
  writes = run.catch(() => undefined);
  return run;
}

/** The list still shows what is still stored. */
const warn = (error: unknown) => console.warn("own texts could not be changed", error);

export const ownLibrary = () => library;

export function useOwnLibrary(): OwnLibrary {
  return useSyncExternalStore(subscribe, ownLibrary, ownLibrary);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  void loadOwnLibrary();
  return () => void listeners.delete(listener);
}

export function loadOwnLibrary(): Promise<void> {
  loading ??= queued(async () => {
    const store = await learnerStore();
    set({ ready: true, texts: await store.ownTexts(), words: await store.ownWords() });
  }).catch((error) => {
    loading = null;
    console.warn("own texts could not be read", error);
  });
  return loading;
}

/** After an import replaced the store. */
export function reloadOwnLibrary(): Promise<void> {
  loading = null;
  reviewed.clear();
  return loadOwnLibrary();
}

export type AddTextResult = { ok: true; id: string } | { ok: false; reason: "tooManyTexts" | "totalTooLarge" | "storageFull" };

export async function addOwnText(args: { lang: string; title: string; source: OwnTextSource; sentences: string[]; now?: number }): Promise<AddTextResult> {
  await loadOwnLibrary();
  return queued(async (): Promise<AddTextResult> => {
    if (library.texts.length >= OWN_TEXT_LIMITS.texts) return { ok: false, reason: "tooManyTexts" };
    const total = library.texts.reduce((n, t) => n + t.chars, 0);
    if (total + charsOf(args.sentences) > OWN_TEXT_LIMITS.totalChars) return { ok: false, reason: "totalTooLarge" };
    const now = args.now ?? Date.now();
    const text: OwnText = {
      id: `t-${now.toString(36)}-${Math.floor(Math.random() * 0xffffffff).toString(36)}`,
      lang: args.lang,
      title: args.title,
      source: args.source,
      addedAt: now,
      sentences: args.sentences,
      readTo: 0,
    };
    try {
      await (await learnerStore()).putOwnText(text);
    } catch (error) {
      console.warn("own text could not be kept", error);
      return { ok: false, reason: "storageFull" };
    }
    set({ texts: [headOf(text), ...library.texts] });
    return { ok: true, id: text.id };
  });
}

export async function readOwnText(id: string): Promise<OwnText | null> {
  await writes;
  return (await learnerStore()).ownText(id);
}

export function setOwnTextPlace(id: string, readTo: number): Promise<void> {
  return queued(async () => {
    await (await learnerStore()).setOwnTextPlace(id, readTo);
    set({ texts: library.texts.map((t) => (t.id === id ? { ...t, readTo } : t)) });
  }).catch(warn);
}

/** Words added from the text stay: they are the learner's, with their own delete. */
export function deleteOwnText(id: string): Promise<void> {
  return queued(async () => {
    await (await learnerStore()).deleteOwnText(id);
    set({ texts: library.texts.filter((t) => t.id !== id) });
  }).catch(warn);
}

/** Adds a word, or changes the meaning of one already there; its schedule stays. False when it could not be kept. */
export async function saveOwnWord(word: OwnWord): Promise<boolean> {
  await loadOwnLibrary();
  return queued(async () => {
    const before = library.words.find((w) => w.id === word.id);
    if (before === undefined && library.words.length >= OWN_WORDS_MAX) return false;
    const kept = before === undefined ? word : { ...before, lemma: word.lemma, gloss: word.gloss, ...(word.form !== undefined ? { form: word.form } : {}) };
    try {
      await (await learnerStore()).putOwnWord(kept);
    } catch (error) {
      console.warn("own word could not be kept", error);
      return false;
    }
    set({ words: before === undefined ? [...library.words, kept] : library.words.map((w) => (w.id === kept.id ? kept : w)) });
    return true;
  });
}

export function deleteOwnWord(id: string): Promise<void> {
  return queued(async () => {
    await (await learnerStore()).deleteOwnWord(id);
    set({ words: library.words.filter((w) => w.id !== id) });
  }).catch(warn);
}

/**
 * An answer about a word of the learner's own: the same gate and the same scheduler as every other word, but the card
 * is written into the word itself. No course card, no word statistics and no review log entry. True when the schedule
 * moved.
 */
export function reviewOwnWord(ev: ReviewEvidence, weights?: readonly number[], now = Date.now()): boolean {
  const word = library.words.find((w) => w.id === ev.cardKey.itemId);
  if (word === undefined || ev.cardKey.skill !== "recognize") return false;
  const once = `${ev.sessionId}|${word.id}`;
  const decision = gateEvidence(ev, reviewed.has(once));
  if (!decision.mutate) return false;
  let next: OwnWord;
  try {
    next = { ...word, card: schedulerWith(weights).review(word.card ?? fsrsScheduler.initialCard(now), decision.grade, now).card };
  } catch (error) {
    console.warn("FSRS review failed; own word left unchanged", error);
    return false;
  }
  reviewed.add(once);
  set({ words: library.words.map((w) => (w.id === next.id ? next : w)) });
  void queued(async () => {
    // Deleted meanwhile: it stays deleted.
    const latest = library.words.find((w) => w.id === next.id);
    if (latest !== undefined) await (await learnerStore()).putOwnWord(latest);
  }).catch(warn);
  return true;
}
