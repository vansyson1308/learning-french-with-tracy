/**
 * P5i: another sentence for a word the learner knows well. Meeting a word in new sentences helps a little later on and
 * slows the start (EVIDENCE E24), so a word keeps the sentence it was learned with until its memory lasts STABLE_DAYS.
 * The others come from the course's stories, and only those in which the learner knows every other word of the
 * course and the word has the meaning it was learned with.
 */
import { memoByCourse } from "../content-registry";
import { serializeCardKey } from "../learning/card-key";
import { lexemeMetaFor } from "../learning/lexicon-index";
import type { ReviewLogEntry } from "../learning/review-log";
import type { FsrsCardState } from "../learning/scheduler";
import { exampleTexts, type ExampleTexts } from "../lexicon/example-text";
import { enrol, usesTriedWay, type EligibleWord, type Trial } from "../trial/trial";
import { trialWord } from "../trial/word";

import { storyList } from "./content";
import { STABLE_DAYS } from "./encounters";
import { isKnownLexeme } from "./selection";
import { senseStandsIn } from "./sense";

/** Words of a sentence that carry a meaning: with fewer there is no context, with more it is no longer an example. */
export const OTHER_SENTENCE_WORDS = { min: 3, max: 8 };

type StorySentence = ExampleTexts & { lexemes: string[] };

/** lexeme → the story sentences that hold it, in reading order. */
const sentencesOf = memoByCourse<Map<string, StorySentence[]>>((courseId) => {
  const out = new Map<string, StorySentence[]>();
  for (const story of storyList(courseId)) {
    for (const s of story.sentences) {
      const lexemes = [...new Set(s.pieces.flatMap((p) => (p[1] ? [p[1]] : [])))];
      if (lexemes.length < OTHER_SENTENCE_WORDS.min || lexemes.length > OTHER_SENTENCE_WORDS.max) continue;
      const entry = { target: s.text, native: s.translation, lexemes };
      for (const id of lexemes) {
        if (!senseStandsIn(courseId, id, s.translation)) continue;
        const list = out.get(id);
        if (list) list.push(entry);
        else out.set(id, [entry]);
      }
    }
  }
  return out;
});

/** P5j: how many words have an example of their own and another sentence in a story. */
export function wordsWithOtherSentence(courseId: string): number {
  return [...sentencesOf(courseId)].filter(([id, list]) => {
    const own = exampleTexts(courseId, lexemeMetaFor(courseId, id)?.example);
    return own !== undefined && list.some((s) => s.target !== own.target);
  }).length;
}

/**
 * The sentence to show after an answer. `own` (the lexicon's example, the one the word was learned with) for every
 * word that is not yet stable; then each answer moves on by one through `own` and the readable story sentences, so two
 * answers in a row never show the same one where there are two.
 */
export function sentenceFor(args: SentenceArgs): ExampleTexts | undefined {
  return sentenceChoice(args).sentence;
}

type SentenceArgs = {
  courseId: string;
  itemId: string;
  own: ExampleTexts | undefined;
  cards: Record<string, FsrsCardState> | undefined;
  reviewLog: readonly ReviewLogEntry[];
  /** P5j: the trial of new sentences, while it runs or once the learner went back to the usual one. */
  trial?: Trial;
};

/** `trialWord`: P5j, a word that has other sentences and joins the running trial once its sentence is shown. */
export function sentenceChoice(args: SentenceArgs): { sentence: ExampleTexts | undefined; trialWord?: EligibleWord } {
  const { courseId, itemId, own, cards } = args;
  const cardKey = serializeCardKey({ itemId, skill: "recognize" });
  const card = cards?.[cardKey];
  if (!card || !(card.stability >= STABLE_DAYS)) return { sentence: own };
  const seen = new Set(own ? [own.target] : []);
  const others: ExampleTexts[] = [];
  for (const s of sentencesOf(courseId).get(itemId) ?? []) {
    if (seen.has(s.target) || s.lexemes.some((id) => id !== itemId && !isKnownLexeme(cards, id))) continue;
    seen.add(s.target);
    others.push({ target: s.target, native: s.native });
  }
  const all = [...(own ? [own] : []), ...others];
  if (all.length === 0) return { sentence: undefined };
  let trial = args.trial;
  let joins: EligibleWord | undefined;
  if (own && others.length > 0) {
    const word = trial !== undefined && trial.endedAt === undefined ? trialWord(courseId, itemId) : null;
    if (trial && word) {
      trial = enrol(trial, [word], trial.startedAt);
      const arm = trial.words[itemId]?.arm;
      if (arm !== undefined) joins = { ...word, arm };
    }
    if (!usesTriedWay(trial, "otherSentence", itemId)) return { sentence: own, ...(joins ? { trialWord: joins } : {}) };
  }
  // In a trial the tried way is a new sentence every time, never the known one in between.
  const turn = joins ? others : all;
  const answers = args.reviewLog.reduce((n, e) => (e.cardKey === cardKey && e.courseId === courseId ? n + 1 : n), 0);
  return { sentence: turn[answers % turn.length], ...(joins ? { trialWord: joins } : {}) };
}
