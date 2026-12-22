/**
 * P5j: one running trial on the learner's own words. Off until they start it; both arms are good teaching, so nobody
 * loses by taking part. A word goes to an arm once, when it is first eligible, and the arm is stored, never computed
 * again: a later version of the app cannot move it.
 *
 * Words are paired inside groups of one language, part of speech and length: a seeded coin decides the first of a pair
 * and the second takes the other arm, so the two arms get equally hard words.
 *
 * The outcome is fixed in advance: the first answer without help on the word's card, given at least OUTCOME_DAYS after
 * the word entered the trial, and never one given inside a story. The app's schedule is not changed for a trial, so an
 * arm whose words are remembered better may also be asked later; `days` keeps how much later.
 */
import { hashSeed } from "../review-builder";

import type { ArmCount, Counts } from "./stats";

export const TRIAL_IDS = ["predict", "storyRecall", "otherSentence"] as const;
export type TrialId = (typeof TRIAL_IDS)[number];
/** 0: the ordinary way. 1: the way that is tried. */
export type Arm = 0 | 1;

export const OUTCOME_DAYS = 7;
const DAY = 86_400_000;

export type TrialWord = { arm: Arm; at: number; group: string; right?: boolean; days?: number };
export type Trial = { id: TrialId; startedAt: number; words: Record<string, TrialWord>; endedAt?: number };

export type EligibleWord = { itemId: string; partOfSpeech?: string; length: number };

export const startTrial = (id: TrialId, now: number): Trial => ({ id, startedAt: now, words: {} });

const running = (trial: Trial | undefined, id: TrialId): trial is Trial => trial !== undefined && trial.id === id && trial.endedAt === undefined;

export function groupOf(word: EligibleWord): string {
  const size = word.length <= 3 ? "short" : word.length <= 6 ? "middle" : "long";
  return `${word.itemId.slice(0, word.itemId.indexOf(":"))}|${word.partOfSpeech ?? ""}|${size}`;
}

/** The arm of the next word of a group, from the words of that group so far. */
function nextArm(trial: Trial, group: string): Arm {
  const before = Object.values(trial.words).filter((w) => w.group === group);
  if (before.length % 2 === 1) return before[before.length - 1]!.arm === 0 ? 1 : 0;
  return (hashSeed(`${trial.id}|${trial.startedAt}|${group}|${before.length}`) >>> 7) % 2 === 0 ? 0 : 1;
}

/** Words that became eligible now, in this order. The same trial comes back when nothing is new. */
export function enrol(trial: Trial, words: readonly EligibleWord[], now: number): Trial {
  let next = trial;
  for (const word of words) {
    if (next.words[word.itemId] !== undefined) continue;
    const group = groupOf(word);
    next = { ...next, words: { ...next.words, [word.itemId]: { arm: nextArm(next, group), at: now, group } } };
  }
  return next;
}

/** Whether this word is taught the way that is tried. Without this trial, or for a word outside it: the app's default. */
export function usesTriedWay(trial: Trial | undefined, id: TrialId, itemId: string, byDefault = true): boolean {
  const word = running(trial, id) ? trial.words[itemId] : undefined;
  return word === undefined ? byDefault : word.arm === 1;
}

export type TrialAnswer = { itemId: string; skill: string; at: number; correct: boolean; assessment: boolean; helped: boolean; attemptIndex: number; inStory: boolean };

/** Notes the outcome of a word, once. Every other answer leaves the trial as it is. */
export function noteAnswer(trial: Trial | undefined, answer: TrialAnswer): Trial | undefined {
  if (trial === undefined || trial.endedAt !== undefined) return trial;
  const word = trial.words[answer.itemId];
  if (word === undefined || word.right !== undefined) return trial;
  if (answer.skill !== "recognize" || !answer.assessment || answer.helped || answer.attemptIndex !== 0 || answer.inStory) return trial;
  const days = Math.floor((answer.at - word.at) / DAY);
  if (days < OUTCOME_DAYS) return trial;
  return { ...trial, words: { ...trial.words, [answer.itemId]: { ...word, right: answer.correct, days } } };
}

/** Takes back the outcome an undone answer gave. */
export function takeBack(trial: Trial | undefined, itemId: string, at: number): Trial | undefined {
  const word = trial?.words[itemId];
  if (trial === undefined || trial.endedAt !== undefined || word?.days === undefined || Math.floor((at - word.at) / DAY) !== word.days) return trial;
  const { right: _right, days: _days, ...rest } = word;
  return { ...trial, words: { ...trial.words, [itemId]: rest } };
}

export function countsOf(trial: Trial): Counts {
  const counts: [ArmCount, ArmCount] = [{ right: 0, total: 0 }, { right: 0, total: 0 }];
  for (const word of Object.values(trial.words)) {
    if (word.right === undefined) continue;
    counts[word.arm].total += 1;
    if (word.right) counts[word.arm].right += 1;
  }
  return counts;
}

/** Median days between entering and the outcome, per arm: shown, because the schedule may ask one arm later. */
export function medianDays(trial: Trial): [number | null, number | null] {
  const of = (arm: Arm) => {
    const days = Object.values(trial.words).filter((w) => w.arm === arm && w.days !== undefined).map((w) => w.days!).sort((a, b) => a - b);
    return days.length === 0 ? null : days[Math.floor(days.length / 2)]!;
  };
  return [of(0), of(1)];
}

/** What the learner may send by hand: counts only, no word and no date. */
export function shareable(trial: Trial): { trial: TrialId; ordinary: ArmCount; tried: ArmCount; medianDays: [number | null, number | null] } {
  const [ordinary, tried] = countsOf(trial);
  return { trial: trial.id, ordinary, tried, medianDays: medianDays(trial) };
}

// Object order of `words` carries the pairing (last word of a group), and JSON keeps it.
export function isTrial(value: unknown): value is Trial {
  const t = value as Trial | null;
  if (!t || typeof t !== "object" || !(TRIAL_IDS as readonly string[]).includes(t.id) || !Number.isFinite(t.startedAt)) return false;
  if (t.endedAt !== undefined && !Number.isFinite(t.endedAt)) return false;
  if (!t.words || typeof t.words !== "object" || Array.isArray(t.words)) return false;
  return Object.values(t.words).every(
    (w) => w && typeof w === "object" && (w.arm === 0 || w.arm === 1) && Number.isFinite(w.at) && typeof w.group === "string" && (w.right === undefined) === (w.days === undefined) && (w.right === undefined || (typeof w.right === "boolean" && Number.isInteger(w.days) && w.days! >= OUTCOME_DAYS))
  );
}
