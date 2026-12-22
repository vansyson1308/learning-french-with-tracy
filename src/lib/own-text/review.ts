/**
 * P5c: the short sessions over words of an own text. Course words go through the story word check (a card to look at,
 * then one question about the meaning, `recognize` only); words the learner added are asked the same way with the
 * meaning the learner typed.
 */
import type { LexemeMeta } from "../learning/lexicon-index";
import { buildSelect } from "../learning/today";
import { hashSeed, seededRng } from "../review-builder";
import type { SessionStep } from "../session/types";
import { encounterIdOf } from "../stories/encounters";
import { composeStoryWordCheck, STORY_WORD_CHECK_MAX } from "../stories/word-check";
import type { Word } from "../types";

import type { OwnWord } from "./own-words";

export const WORDS_PER_SESSION = STORY_WORD_CHECK_MAX;

export function composeTextWords(args: {
  courseId: string;
  textId: string;
  picked: readonly string[];
  cards: Record<string, unknown> | undefined;
  lookup: (id: string) => LexemeMeta | undefined;
  pool: readonly Word[];
  day: string;
}): SessionStep[] {
  const { textId, picked, ...rest } = args;
  // No listening clips are passed on: a word met in writing gets its reading card only.
  return composeStoryWordCheck({ ...rest, story: { id: encounterIdOf(textId), lexemes: [...picked], newLexemes: [] }, picked });
}

export function composeOwnWords(args: { courseId: string; words: readonly OwnWord[]; pool: readonly Word[]; day: string }): SessionStep[] {
  const steps: SessionStep[] = [];
  const asWord = (w: OwnWord): Word => ({ target: w.lemma, native: w.gloss, emoji: "✏️" });
  for (const w of args.words.slice(0, WORDS_PER_SESSION)) {
    const word = asWord(w);
    if (w.card === undefined) steps.push({ type: "teach", stepId: `own-teach-${w.id}`, itemId: w.id, word });
    const select = buildSelect({
      courseId: args.courseId,
      id: `own-check-${w.id}`,
      word,
      pool: [word, ...args.pool.filter((p) => p.target !== word.target)],
      rng: seededRng(hashSeed(`${w.id}|${args.day}`)),
      direction: "targetToNative",
    });
    // The learner's word has no picture, so no option may show one.
    const options = select?.options.map(({ text }) => ({ text }));
    if (select && options) steps.push({ type: "exercise", stepId: select.id, exercise: { ...select, options }, evidence: { itemId: w.id, srsRole: "assessment" } });
  }
  return steps;
}
