/**
 * P5i: which sentences of a story are followed by a question about a due word, and which due words only get their
 * meaning shown. Asking inside a story is no better than an informative context, and worse where it often fails
 * (EVIDENCE E20), so a word is asked only when the learner most likely still knows it; a weaker word is given its
 * meaning and stays due. What this saves is a separate card review, not a promise of better memory.
 *
 * Pure: the reader passes the cards, the time and the learner's fitted weights.
 */
import { schedulerWith } from "../learning/fsrs-adapter";
import type { LexemeMeta } from "../learning/lexicon-index";
import type { FsrsCardState } from "../learning/scheduler";
import { buildSelect } from "../learning/today";
import { hashSeed, seededRng } from "../review-builder";
import { awaitsOutcome, enrol, usesTriedWay, type EligibleWord, type Trial } from "../trial/trial";
import { trialWord } from "../trial/word";
import type { SelectExercise, Word } from "../types";

import type { CompiledStory } from "./content";
import { ASK_AGAIN_AFTER_MS, metStory, readLately, type Encounter } from "./encounters";
import { STORY_TARGET_MAX_UNKNOWN, unknownLexemes } from "./selection";
import { senseStandsIn } from "./sense";
import { storyWords } from "./word-check";

export const ASK_MIN_RECALL = 0.7;
/** At most one question in this many sentences, and never two closer than that. */
export const ASK_EVERY_SENTENCES = 8;
export const ASK_MAX = 5;
export const GLOSS_MAX = 8;
/**
 * A story must not take more than 1.3 times its plain reading time. No reader was timed: these are assumptions, a slow
 * beginner's reading speed and generous times for a question and for a shown meaning. They bite in the shortest stories.
 */
export const READING_TIME = { wordsPerMinute: 100, askSeconds: 8, glossSeconds: 2, extraShare: 0.3 };

export type StoryWordSpot = { sentence: number; lexeme: string };
/** `trialWords`: P5j, the words that join the trial when the story is read to its end, asked or not. */
export type StoryRecallPlan = { asks: StoryWordSpot[]; glosses: StoryWordSpot[]; trialWords?: EligibleWord[] };

const NOTHING: StoryRecallPlan = { asks: [], glosses: [] };

/** The sentences in which a lexeme stands, in order. */
export function sentencesWith(story: Pick<CompiledStory, "sentences">, lexeme: string): number[] {
  return story.sentences.flatMap((s, i) => (s.pieces.some((p) => p[1] === lexeme) ? [i] : []));
}

/** Those of them in which it has the meaning that a question or a shown meaning gives it. */
export function sentencesInSense(courseId: string, story: Pick<CompiledStory, "sentences">, lexeme: string): number[] {
  return sentencesWith(story, lexeme).filter((i) => senseStandsIn(courseId, lexeme, story.sentences[i]!.translation));
}

export function planStoryRecall(args: {
  courseId: string;
  story: CompiledStory;
  cards: Record<string, FsrsCardState> | undefined;
  encounters: readonly Encounter[];
  now: number;
  weights?: readonly number[];
  /** P5j: the running trial of these questions. */
  trial?: Trial;
  /** The learner's switch. Off: the story as it always was. */
  enabled: boolean;
}): StoryRecallPlan {
  const { courseId, story, cards, encounters, now } = args;
  if (!args.enabled || !cards) return NOTHING;
  const scheduler = schedulerWith(args.weights);
  const introduced = new Set(story.newLexemes);
  const recent = new Set(
    encounters.flatMap((e) => ((e.kind === "gloss-tap" || e.kind === "in-text-answer") && now - e.at < ASK_AGAIN_AFTER_MS ? [e.lexeme] : []))
  );
  const strong: { lexeme: string; recall: number }[] = [];
  const weak: { lexeme: string; recall: number }[] = [];
  for (const lexeme of story.lexemes) {
    const card = cards[`${lexeme}|recognize`];
    if (!card || card.last_review === undefined || !(card.due <= now)) continue;
    const recall = scheduler.retrievability(card, now);
    if (!Number.isFinite(recall)) continue;
    if (recall < ASK_MIN_RECALL) weak.push({ lexeme, recall });
    else if (!introduced.has(lexeme) && !recent.has(lexeme) && !awaitsOutcome(args.trial, lexeme) && usesTriedWay(args.trial, "storyRecall", lexeme)) strong.push({ lexeme, recall });
  }

  // The first reading of a story that is still hard: no questions, the meanings help. None either in a story read a
  // few hours ago, with its translations at hand.
  const hard = unknownLexemes(story, cards).length > STORY_TARGET_MAX_UNKNOWN && !metStory(encounters, courseId, story);
  const again = readLately(encounters, courseId, story.id, now);
  const asks: StoryWordSpot[] = [];
  const extraSeconds = (story.tokens / READING_TIME.wordsPerMinute) * 60 * READING_TIME.extraShare;
  const max = hard || again ? 0 : Math.min(ASK_MAX, Math.floor(story.sentences.length / ASK_EVERY_SENTENCES), Math.floor(extraSeconds / READING_TIME.askSeconds));
  for (const { lexeme } of strong.sort((a, b) => a.recall - b.recall)) {
    if (asks.length >= max) break;
    const sentence = sentencesInSense(courseId, story, lexeme).find((i) => asks.every((a) => Math.abs(a.sentence - i) >= ASK_EVERY_SENTENCES));
    if (sentence !== undefined) asks.push({ sentence, lexeme });
  }
  const glosses = weak
    .sort((a, b) => a.recall - b.recall)
    .flatMap(({ lexeme }) => sentencesInSense(courseId, story, lexeme).slice(0, 1).map((sentence) => ({ sentence, lexeme })))
    .slice(0, Math.min(GLOSS_MAX, Math.floor((extraSeconds - asks.length * READING_TIME.askSeconds) / READING_TIME.glossSeconds)));
  const inOrder = (a: StoryWordSpot, b: StoryWordSpot) => a.sentence - b.sentence;
  const plan: StoryRecallPlan = { asks: asks.sort(inOrder), glosses: glosses.sort(inOrder) };
  if (args.trial === undefined || args.trial.endedAt !== undefined) return plan;
  // A word that would be asked for the first time goes to an arm; in the other arm it stays a card for Today.
  let trial = args.trial;
  const trialWords: EligibleWord[] = [];
  for (const { lexeme } of plan.asks) {
    const word = trialWord(courseId, lexeme);
    if (word === null) continue;
    trial = enrol(trial, [word], now);
    const arm = trial.words[lexeme]?.arm;
    if (arm !== undefined) trialWords.push({ ...word, arm });
  }
  return { ...plan, asks: plan.asks.filter((a) => usesTriedWay(trial, "storyRecall", a.lexeme)), trialWords };
}

/**
 * A question stays open until the learner has seen the answer: by opening the word's meaning, or the translation of
 * any sentence that holds the word. Then it goes away, with no evidence.
 */
export function askIsOpen(
  story: Pick<CompiledStory, "sentences">,
  ask: StoryWordSpot,
  seen: { glosses: ReadonlySet<string>; translations: ReadonlySet<number> }
): boolean {
  return !seen.glosses.has(ask.lexeme) && !sentencesWith(story, ask.lexeme).some((i) => seen.translations.has(i));
}

export type StoryAsk = StoryWordSpot & { exercise: SelectExercise };

/** The questions of a plan with their options, the same as in a review of the word. */
export function storyAsks(args: {
  courseId: string;
  story: CompiledStory;
  plan: StoryRecallPlan;
  lookup: (lexemeId: string) => LexemeMeta | undefined;
  pool: readonly Word[];
  day: string;
}): StoryAsk[] {
  if (args.plan.asks.length === 0) return [];
  const { words, pool } = storyWords(args.story, args.lookup, args.pool);
  return args.plan.asks.flatMap((ask) => {
    const word = words.get(ask.lexeme);
    if (!word) return [];
    const rng = seededRng(hashSeed(`${args.story.id}|${ask.lexeme}|${args.day}`));
    const exercise = buildSelect({ courseId: args.courseId, id: `story-recall-${ask.lexeme}`, word, pool, rng, direction: "targetToNative" });
    return exercise ? [{ ...ask, exercise }] : [];
  });
}
