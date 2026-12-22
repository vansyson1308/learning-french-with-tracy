/**
 * P5i: what happened to words while a story was read, kept apart from the review log. Three of the four kinds are
 * exposure: they say that a sentence was read or heard, or that a meaning was looked up, and they can never become a
 * review (EVIDENCE E19-E21). Only `in-text-answer` can, because the learner was asked and answered: `inTextEvidence`
 * takes no other kind, and it goes through the evidence gate like every answer.
 *
 * Reading and hearing are stored as one range of sentences; the words follow from the story's own text.
 */
import type { ReviewEvidence } from "../learning/evidence";
import type { FsrsCardState } from "../learning/scheduler";
import { targetCodeOfCourse } from "../persistence/learner-types";

export type PassiveEncounter = {
  kind: "passive-read" | "passive-listen";
  at: number;
  courseId: string;
  story: string;
  /** First and last sentence (from 0, both included). */
  from: number;
  to: number;
};
export type GlossTap = { kind: "gloss-tap"; at: number; courseId: string; story: string; sentence: number; lexeme: string };
export type InTextAnswer = { kind: "in-text-answer"; at: number; courseId: string; story: string; sentence: number; lexeme: string; correct: boolean };
export type Encounter = PassiveEncounter | GlossTap | InTextAnswer;

/** The store keeps the latest ones only: about 60 KB at most, some months of daily stories. */
export const ENCOUNTERS_MAX = 500;
/**
 * P5c: the notes of a text the learner brought, whose words can be looked up by the hundred, have a cap of their own,
 * so that they never push out what is known of the stories. Of the same word in the same text the latest look-up stays.
 */
export const OWN_ENCOUNTERS_MAX = 200;
const OWN_TEXT_STORY = "own:";
/** The `story` of an encounter in an own text. */
export const encounterIdOf = (textId: string) => `${OWN_TEXT_STORY}${textId}`;
const isOwn = (e: Encounter) => e.story.startsWith(OWN_TEXT_STORY);
export const STORY_RECALL_DEFAULT = true;

const whole = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n >= 0;
const text = (s: unknown): s is string => typeof s === "string" && s.length > 0;

export function isEncounter(value: unknown): value is Encounter {
  const e = value as Record<string, unknown> | null;
  if (!e || typeof e !== "object" || !whole(e.at) || !text(e.courseId) || !text(e.story)) return false;
  switch (e.kind) {
    case "passive-read":
    case "passive-listen":
      return whole(e.from) && whole(e.to) && e.from <= e.to;
    case "gloss-tap":
      return whole(e.sentence) && text(e.lexeme);
    case "in-text-answer":
      return whole(e.sentence) && text(e.lexeme) && typeof e.correct === "boolean";
    default:
      return false;
  }
}

export const isEncounters = (value: unknown): value is Encounter[] => Array.isArray(value) && value.length <= ENCOUNTERS_MAX + OWN_ENCOUNTERS_MAX && value.every(isEncounter);

/** The valid entries of a stored value, latest kept. */
export function normalizeEncounters(value: unknown): Encounter[] {
  return Array.isArray(value) ? capped(value.filter(isEncounter)) : [];
}

export const normalizeStoryRecall = (value: unknown): boolean => (typeof value === "boolean" ? value : STORY_RECALL_DEFAULT);

export function appendEncounters(log: readonly Encounter[], added: readonly Encounter[]): Encounter[] {
  return capped([...log, ...added]);
}

/** The latest of each kind, in their order. */
function capped(log: readonly Encounter[]): Encounter[] {
  let stories = log.filter((e) => !isOwn(e)).length - ENCOUNTERS_MAX;
  const same = (e: Encounter) => `${e.kind}|${e.courseId}|${e.story}|${"lexeme" in e ? e.lexeme : `${e.from}-${e.to}`}`;
  const latest = new Map(log.flatMap((e, i) => (isOwn(e) ? [[same(e), i] as const] : [])));
  const own = new Set([...latest.values()].sort((a, b) => a - b).slice(-OWN_ENCOUNTERS_MAX));
  return log.filter((e, i) => (isOwn(e) ? own.has(i) : stories-- <= 0));
}

/** Sentence numbers → contiguous ranges, in order. */
export function sentenceRanges(sentences: Iterable<number>): { from: number; to: number }[] {
  const out: { from: number; to: number }[] = [];
  for (const i of [...new Set(sentences)].sort((a, b) => a - b)) {
    const last = out[out.length - 1];
    if (last && last.to === i - 1) last.to = i;
    else out.push({ from: i, to: i });
  }
  return out;
}

/** The learner read this story to the end before, or heard all of it. */
export function metStory(log: readonly Encounter[], courseId: string, story: { id: string; sentences: readonly unknown[] }): boolean {
  const heard = new Set<number>();
  for (const e of log) {
    if (e.courseId !== courseId || e.story !== story.id) continue;
    if (e.kind === "passive-read") return true;
    if (e.kind === "passive-listen") for (let i = e.from; i <= Math.min(e.to, story.sentences.length - 1); i++) heard.add(i);
  }
  return story.sentences.length > 0 && heard.size === story.sentences.length;
}

const REREAD_AFTER_DAYS = 7;

/** The stories of a course that were read to the end in the last week. */
export function storiesReadLately(log: readonly Encounter[], courseId: string, now: number): Set<string> {
  return new Set(log.flatMap((e) => (e.kind === "passive-read" && e.courseId === courseId && now - e.at < REREAD_AFTER_DAYS * 86_400_000 ? [e.story] : [])));
}

/** After a word was looked up, answered or read in a story, asking it sooner than this would test the last minutes. */
export const ASK_AGAIN_AFTER_MS = 20 * 3_600_000;

export function readLately(log: readonly Encounter[], courseId: string, story: string, now: number): boolean {
  return log.some((e) => e.kind === "passive-read" && e.courseId === courseId && e.story === story && now - e.at < ASK_AGAIN_AFTER_MS);
}

/** The review an in-text answer is. The parameter type is the rule: no other encounter can be passed in. */
export function inTextEvidence(answer: InTextAnswer, args: { sessionId: string; latencyMs: number; chosen?: string }): ReviewEvidence {
  return {
    cardKey: { itemId: answer.lexeme, skill: "recognize" },
    sessionId: args.sessionId,
    exerciseId: `story-recall-${answer.lexeme}`,
    modality: "recognizeText",
    srsRole: "assessment",
    source: "story",
    correct: answer.correct,
    hinted: false,
    assisted: false,
    toleranceUsed: false,
    latencyMs: Math.max(0, args.latencyMs),
    attemptIndex: 0,
    ...(!answer.correct && args.chosen !== undefined ? { chosen: args.chosen } : {}),
  };
}

/** From this stability on (days) a word counts as well known: the same bound as for its other sentences. */
export const STABLE_DAYS = 21;
export const LOOKED_UP_MAX = 3;
const LOOKED_UP_DAYS = 30;

/** Words whose meaning was looked up so lately that a review now would only ask what was just read. */
export function justLookedUp(log: readonly Encounter[], courseId: string, now: number): ReadonlySet<string> {
  const target = targetCodeOfCourse(courseId);
  return new Set(log.flatMap((e) => (e.kind === "gloss-tap" && targetCodeOfCourse(e.courseId) === target && now - e.at < ASK_AGAIN_AFTER_MS ? [e.lexeme] : [])));
}

/**
 * Well-known words whose meaning was looked up in a story and that were not reviewed since: Today asks them first.
 * Looking a word up is not a failed review; it only says that the word is worth asking soon, though not within
 * ASK_AGAIN_AFTER_MS: a right answer minutes after reading the meaning would make the word look stronger. A look-up
 * after the word's question was answered says nothing new. Latest first.
 */
export function lookedUpWords(log: readonly Encounter[], courseId: string, cards: Record<string, FsrsCardState> | undefined, now: number): string[] {
  const target = targetCodeOfCourse(courseId);
  const out: string[] = [];
  for (let i = log.length - 1; i >= 0 && out.length < LOOKED_UP_MAX; i--) {
    const e = log[i]!;
    if (e.kind !== "gloss-tap" || targetCodeOfCourse(e.courseId) !== target || out.includes(e.lexeme)) continue;
    if (now - e.at < ASK_AGAIN_AFTER_MS || now - e.at > LOOKED_UP_DAYS * 86_400_000) continue;
    if (log.some((a) => a.kind === "in-text-answer" && a.lexeme === e.lexeme && a.at <= e.at && e.at - a.at < ASK_AGAIN_AFTER_MS)) continue;
    const card = cards?.[`${e.lexeme}|recognize`];
    if (!card || card.stability < STABLE_DAYS || (card.last_review ?? 0) >= e.at) continue;
    out.push(e.lexeme);
  }
  return out;
}
