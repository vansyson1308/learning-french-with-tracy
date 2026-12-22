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
 * arm whose words are remembered better may also be asked later; the median days keep how much later.
 *
 * Questions inside stories are themselves reviews. For a fair comparison both arms get one review of the word first (in
 * the story, or in Today: `waits`), and the days count from it; until the outcome no arm is asked in a story again.
 */
import { hashSeed } from "../review-builder";

import { verdict, type ArmCount, type Counts } from "./stats";

export const TRIAL_IDS = ["predict", "storyRecall", "otherSentence"] as const;
export type TrialId = (typeof TRIAL_IDS)[number];
/** 0: the ordinary way. 1: the way that is tried. */
export type Arm = 0 | 1;

export const OUTCOME_DAYS = 7;
/** A trial that has decided nothing by then ends. */
export const TRIAL_DAYS_MAX = 365;
const DAY = 86_400_000;

/**
 * `at`: from when the days count. `waits`: the word still needs its review before they do. `answeredAt` with `right`: the
 * outcome.
 */
export type TrialWord = { arm: Arm; at: number; group: string; waits?: true; right?: boolean; answeredAt?: number };
const daysOf = (w: Pick<TrialWord, "at" | "answeredAt">): number => Math.floor((w.answeredAt! - w.at) / DAY);
/** What stays of a trial once it has ended: counts, no words. */
export type TrialResult = { counts: Counts; medianDays: [number | null, number | null] };
export type Trial = {
  id: TrialId;
  startedAt: number;
  words: Record<string, TrialWord>;
  endedAt?: number;
  result?: TrialResult;
  /** The learner chose to go on with the ordinary way, which their trial found better. */
  ordinaryFromNow?: boolean;
};
/** The latest trial of each kind; at most one of them is running. */
export type Trials = Partial<Record<TrialId, Trial>>;

/** `arm`: the one the learner has already been shown, when the word joins after the fact. `waits`: see TrialWord. */
export type EligibleWord = { itemId: string; partOfSpeech?: string; length: number; arm?: Arm; waits?: true };
/** Words that may join one trial; answers of the first weeks decide it, so there is no use in more. */
export const TRIAL_WORDS_MAX = 1200;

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
    if (next.words[word.itemId] !== undefined || Object.keys(next.words).length >= TRIAL_WORDS_MAX) continue;
    const group = groupOf(word);
    next = { ...next, words: { ...next.words, [word.itemId]: { arm: word.arm ?? nextArm(next, group), at: now, group, ...(word.waits ? { waits: true as const } : {}) } } };
  }
  return next;
}

/** Whether this word is taught the way that is tried. Without this trial, or for a word outside it: the app's default. */
export function usesTriedWay(trial: Trial | undefined, id: TrialId, itemId: string, byDefault = true): boolean {
  const word = running(trial, id) ? trial.words[itemId] : undefined;
  return word === undefined ? byDefault && trial?.ordinaryFromNow !== true : word.arm === 1;
}

/** Between joining and its outcome a word of the story trial is not asked in a story again, whatever its arm. */
export const awaitsOutcome = (trial: Trial | undefined, itemId: string): boolean =>
  trial !== undefined && trial.endedAt === undefined && trial.words[itemId] !== undefined && trial.words[itemId].right === undefined;

export type TrialAnswer = { itemId: string; skill: string; at: number; correct: boolean; assessment: boolean; helped: boolean; attemptIndex: number; inStory: boolean };

/** Notes the outcome of a word, once. Every other answer leaves the trial as it is. */
export function noteAnswer(trial: Trial | undefined, answer: TrialAnswer): Trial | undefined {
  if (trial === undefined || trial.endedAt !== undefined) return trial;
  const word = trial.words[answer.itemId];
  if (word === undefined || word.right !== undefined) return trial;
  if (answer.skill !== "recognize" || !answer.assessment || answer.helped || answer.attemptIndex !== 0 || answer.inStory) return trial;
  const { waits, ...started } = word;
  if (!waits && Math.floor((answer.at - word.at) / DAY) < OUTCOME_DAYS) return trial;
  const next: TrialWord = waits ? { ...started, at: answer.at } : { ...word, right: answer.correct, answeredAt: answer.at };
  return { ...trial, words: { ...trial.words, [answer.itemId]: next } };
}

/** Takes back what an undone answer gave: the outcome, or the start of the days. */
export function takeBack(trial: Trial | undefined, itemId: string, at: number): Trial | undefined {
  const word = trial?.words[itemId];
  if (trial === undefined || trial.endedAt !== undefined || word === undefined) return trial;
  const { right: _right, answeredAt, ...rest } = word;
  const starts = trial.id === "storyRecall" && answeredAt === undefined && word.at === at;
  if (answeredAt !== at && !starts) return trial;
  return { ...trial, words: { ...trial.words, [itemId]: starts ? { ...rest, waits: true } : rest } };
}

export function countsOf(trial: Trial): Counts {
  if (trial.result) return trial.result.counts;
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
  if (trial.result) return trial.result.medianDays;
  const of = (arm: Arm) => {
    const days = Object.values(trial.words).filter((w) => w.arm === arm && w.answeredAt !== undefined).map(daysOf).sort((a, b) => a - b);
    return days.length === 0 ? null : days[Math.floor(days.length / 2)]!;
  };
  return [of(0), of(1)];
}

/** What the learner may send by hand: counts only, no word and no date. */
export function shareable(trial: Trial): { trial: TrialId; ordinary: ArmCount; tried: ArmCount; medianDays: [number | null, number | null] } {
  const [ordinary, tried] = countsOf(trial);
  return { trial: trial.id, ordinary, tried, medianDays: medianDays(trial) };
}

/** Ends a trial for good: the counts stay, the words go. */
export function endTrial(trial: Trial, now: number): Trial {
  if (trial.endedAt !== undefined) return trial;
  return { id: trial.id, startedAt: trial.startedAt, words: {}, endedAt: now, result: { counts: countsOf(trial), medianDays: medianDays(trial) } };
}

export const runningTrial = (trials: Trials | undefined): Trial | undefined => TRIAL_IDS.map((id) => trials?.[id]).find((t) => t !== undefined && t.endedAt === undefined);

/** Starts one, from nothing. Another that is still running ends here. */
export function startIn(trials: Trials, id: TrialId, now: number): Trials {
  const other = runningTrial(trials);
  return { ...trials, ...(other ? { [other.id]: endTrial(other, now) } : {}), [id]: startTrial(id, now) };
}

export function stopIn(trials: Trials, id: TrialId, now: number): Trials {
  const trial = trials[id];
  return trial === undefined || trial.endedAt !== undefined ? trials : { ...trials, [id]: endTrial(trial, now) };
}

/** Words of the running trial `id` that the learner has now met. The same object when nothing changes. */
export function joinIn(trials: Trials, id: TrialId, words: readonly EligibleWord[], now: number): Trials {
  const trial = trials[id];
  if (!running(trial, id)) return trials;
  const next = enrol(trial, words, now);
  return next === trial ? trials : { ...trials, [id]: next };
}

/** One answer. The trial ends by itself at the first look that decides it, when both arms are full, or after a year. */
export function answerIn(trials: Trials, answer: TrialAnswer): Trials {
  const trial = runningTrial(trials);
  const next = noteAnswer(trial, answer);
  if (trial === undefined || next === undefined) return trials;
  const late = answer.at - trial.startedAt > TRIAL_DAYS_MAX * DAY;
  if (next === trial && !late) return trials;
  const { state } = verdict(countsOf(next));
  return { ...trials, [trial.id]: late || state === "decided" || state === "none" ? endTrial(next, answer.at) : next };
}

export function takeBackIn(trials: Trials, itemId: string, at: number): Trials {
  const trial = runningTrial(trials);
  const next = takeBack(trial, itemId, at);
  return trial === undefined || next === undefined || next === trial ? trials : { ...trials, [trial.id]: next };
}

const isCount = (c: unknown): c is ArmCount => {
  const { right, total } = (c ?? {}) as ArmCount;
  return Number.isInteger(right) && Number.isInteger(total) && right >= 0 && right <= total;
};

function isResult(value: unknown): value is TrialResult {
  const r = value as TrialResult | null;
  if (!r || typeof r !== "object" || !Array.isArray(r.counts) || !Array.isArray(r.medianDays)) return false;
  return r.counts.length === 2 && r.counts.every(isCount) && r.medianDays.length === 2 && r.medianDays.every((d) => d === null || (Number.isInteger(d) && d >= OUTCOME_DAYS));
}

/** What can be used of stored trials: each under its own name, one running at most (the latest). */
export function normalizeTrials(value: unknown): Trials {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const kept = Object.entries(value).flatMap(([id, t]) => (isTrial(t) && t.id === id ? [t] : []));
  const latest = Math.max(...kept.filter((t) => t.endedAt === undefined).map((t) => t.startedAt));
  return Object.fromEntries(kept.map((t) => [t.id, t.endedAt === undefined && t.startedAt < latest ? endTrial(t, latest) : t]));
}

export const areTrials = (value: unknown): value is Trials =>
  !!value && typeof value === "object" && !Array.isArray(value) && Object.entries(value).every(([id, t]) => isTrial(t) && t.id === id);

// Object order of `words` carries the pairing (last word of a group), and JSON keeps it.
export function isTrial(value: unknown): value is Trial {
  const t = value as Trial | null;
  if (!t || typeof t !== "object" || !(TRIAL_IDS as readonly string[]).includes(t.id) || !Number.isFinite(t.startedAt)) return false;
  if (t.endedAt !== undefined && !Number.isFinite(t.endedAt)) return false;
  if ((t.endedAt === undefined) !== (t.result === undefined) || (t.result !== undefined && !isResult(t.result))) return false;
  if (t.ordinaryFromNow !== undefined && typeof t.ordinaryFromNow !== "boolean") return false;
  if (!t.words || typeof t.words !== "object" || Array.isArray(t.words)) return false;
  return Object.values(t.words).every(
    (w) => w && typeof w === "object" && (w.arm === 0 || w.arm === 1) && Number.isFinite(w.at) && typeof w.group === "string" && (w.waits === undefined || w.waits === true) && (w.right === undefined) === (w.answeredAt === undefined) && (w.right === undefined || (typeof w.right === "boolean" && Number.isFinite(w.answeredAt) && daysOf(w) >= OUTCOME_DAYS))
  );
}
