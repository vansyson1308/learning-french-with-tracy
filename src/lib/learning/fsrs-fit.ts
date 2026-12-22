/**
 * P5a: fit the schedule to the learner's own review history, on the device. ts-fsrs 5.4.1 ships no optimizer in
 * JavaScript, so this is a small one of our own: a maximum-a-posteriori fit of eight of the 21 FSRS-6 weights, the ones
 * a few hundred reviews can say something about. Every other weight keeps its default.
 *
 * It is careful on purpose. Each weight is pulled towards its default and stays in a narrow range around it: the check
 * below only sees gaps as long as the learner has already had, so a fit may never plan far beyond them. The fit sees
 * only the first 80 % of the history, and is offered only when it predicts the LAST 20 %, which it never saw, better
 * than the defaults by more than two standard errors and by at least 1 %. Otherwise the defaults stay. The history
 * grows in steps of FIT_STEP reviews, so asking again gives the same answer until there is something new to learn from. Pure: no clock, no store, no ts-fsrs. A test holds the forward
 * pass equal to ts-fsrs.
 */
import { isRuleItemId } from "./card-key";
import { D_MAX, D_MIN, FSRS_W, S_MAX, S_MIN } from "./fsrs-defaults";
import type { ReviewLogEntry } from "./review-log";

/** One review of one card: whole days since the review before it (0 on the same day), and the grade, 1 to 4. */
export type FitReview = { days: number; grade: 1 | 2 | 3 | 4; at: number };
export type FitHistory = readonly (readonly FitReview[])[];

/** Reviews a day or more after the last one: the only ones that say how fast this learner forgets. */
export const FIT_MIN_REVIEWS = 400;
/** Reviews that must be added before the answer can change. */
export const FIT_STEP = 200;
const TRAIN_SHARE = 0.8;
const MAX_SWEEPS = 12;

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const DAY_MS = 86_400_000;

/** The fitted weights and how far one unit of the prior moves each (as a factor, in logs): initial stability after
 *  Again / Hard / Good, first difficulty, growth, the gain from a late review, stability after a lapse, the decay.
 *  The ranges keep the gaps after a row of right answers within about twice the default ones (tested). */
const FITTED: readonly { index: number; spread: number; min: number; max: number }[] = [
  { index: 0, spread: 1, min: 0.1, max: 1 },
  { index: 1, spread: 1, min: 0.2, max: 2.2 },
  { index: 2, spread: 1, min: 0.3, max: 3.5 },
  { index: 4, spread: 0.1, min: 5.8, max: 8 },
  { index: 8, spread: 0.25, min: 1, max: 1.95 },
  { index: 10, spread: 0.3, min: 0.4, max: 0.85 },
  { index: 11, spread: 0.3, min: 0.7, max: 2.5 },
  { index: 20, spread: 0.3, min: 0.1, max: 0.3 },
];

export type Memory = { stability: number; difficulty: number };

export function recallAfter(w: readonly number[], days: number, stability: number): number {
  const decay = -w[20]!;
  const factor = Math.exp(Math.log(0.9) / decay) - 1;
  return Math.pow(1 + (factor * days) / stability, decay);
}

/** FSRS-6, one review further (short-term steps on, as in FSRS_PARAMS). */
export function nextMemory(w: readonly number[], m: Memory | null, days: number, grade: number): Memory {
  const first = (g: number) => w[4]! - Math.exp((g - 1) * w[5]!) + 1;
  if (m === null) return { stability: Math.max(w[grade - 1]!, 0.1), difficulty: clamp(first(grade), D_MIN, D_MAX) };
  const { stability: s, difficulty: d } = m;
  const r = recallAfter(w, days, s);
  let next: number;
  if (days === 0) {
    const inc = Math.pow(s, -w[19]!) * Math.exp(w[17]! * (grade - 3 + w[18]!));
    next = s * (grade >= 2 ? Math.max(inc, 1) : inc);
  } else if (grade === 1) {
    const forgot = w[11]! * Math.pow(d, -w[12]!) * (Math.pow(s + 1, w[13]!) - 1) * Math.exp((1 - r) * w[14]!);
    next = Math.min(s / Math.exp(w[17]! * w[18]!), clamp(forgot, S_MIN, S_MAX));
  } else {
    const bonus = (grade === 2 ? w[15]! : 1) * (grade === 4 ? w[16]! : 1);
    next = s * (1 + Math.exp(w[8]!) * (11 - d) * Math.pow(s, -w[9]!) * (Math.exp((1 - r) * w[10]!) - 1) * bonus);
  }
  const moved = d + (-w[6]! * (grade - 3) * (10 - d)) / 9;
  return { stability: clamp(next, S_MIN, S_MAX), difficulty: clamp(w[7]! * first(4) + (1 - w[7]!) * moved, D_MIN, D_MAX) };
}

const GRADES = { again: 1, hard: 2, good: 3, easy: 4 } as const;

/**
 * The histories of one language's cards, oldest first. A card whose first review is no longer in the log starts in the
 * middle: its memory before that is unknown, so it is left out.
 */
export function cardHistories(log: readonly ReviewLogEntry[], inTarget: (courseId: string) => boolean): Map<string, FitReview[]> {
  const cards = new Map<string, FitReview[] | null>();
  for (const e of [...log].sort((a, b) => a.at - b.at)) {
    // P5e: the fit describes the memory of words; grammar rules keep the default schedule.
    if (!e.mutation || !inTarget(e.courseId) || isRuleItemId(e.cardKey)) continue;
    const { grade, prevCard } = e.mutation;
    const seen = cards.get(e.cardKey);
    if (seen === null) continue;
    if (seen === undefined) {
      cards.set(e.cardKey, prevCard.reps === 0 ? [{ days: 0, grade: GRADES[grade], at: e.at }] : null);
      continue;
    }
    const last = seen[seen.length - 1]!;
    seen.push({ days: utcDays(last.at, e.at), grade: GRADES[grade], at: e.at });
  }
  return new Map([...cards].filter((e): e is [string, FitReview[]] => e[1] !== null));
}

/** What the weights make of a whole history. */
export function memoryAfter(w: readonly number[], history: readonly FitReview[]): Memory | null {
  return history.reduce<Memory | null>((m, r) => nextMemory(w, m, r.days, r.grade), null);
}

/** Days as ts-fsrs counts them: calendar days, in UTC. */
function utcDays(from: number, to: number): number {
  return Math.max(0, Math.floor(to / DAY_MS) - Math.floor(from / DAY_MS));
}

type Loss = { sum: number; each: number[] };

/** Log loss of the predicted recall, over the reviews a day or more apart with `from <= at < to`. */
function lossOf(w: readonly number[], histories: FitHistory, from: number, to: number, keep: boolean): Loss {
  let sum = 0;
  const each: number[] = [];
  for (const h of histories) {
    let m: Memory | null = null;
    for (const { days, grade, at } of h) {
      if (at >= to) break;
      if (m !== null && days >= 1 && at >= from) {
        const p = clamp(recallAfter(w, days, m.stability), 1e-4, 1 - 1e-4);
        const loss = -Math.log(grade === 1 ? 1 - p : p);
        sum += loss;
        if (keep) each.push(loss);
      }
      m = nextMemory(w, m, days, grade);
    }
  }
  return { sum, each };
}

export type FitResult =
  | { kind: "too_few"; reviews: number; needed: number }
  /** The defaults already predict this learner as well as the fit does. */
  | { kind: "keep_defaults"; reviews: number; checkedOn: number; /** How many more reviews until asking again can say something else. */ more: number }
  | { kind: "fitted"; w: number[]; reviews: number; checkedOn: number; lossBefore: number; lossAfter: number };

function weightsAt(x: readonly number[]): number[] {
  const w = [...FSRS_W];
  FITTED.forEach((f, i) => (w[f.index] = clamp(FSRS_W[f.index]! * Math.exp(x[i]! * f.spread), f.min, f.max)));
  // A surer first answer never starts weaker than a less sure one.
  w[1] = Math.max(w[1]!, w[0]!);
  w[2] = Math.max(w[2]!, w[1]!);
  return w;
}

/**
 * The fit, one sweep over the weights per step, so that the caller can let the screen breathe between steps and stop
 * when its time is up (`return()` is never needed: a stopped fit is judged like a finished one through `finish`).
 */
export function startFit(histories: FitHistory): { reviews: number; sweep: () => boolean; finish: () => FitResult } {
  const times = histories.flatMap((h) => h.filter((r) => r.days >= 1).map((r) => r.at)).sort((a, b) => a - b);
  if (times.length < FIT_MIN_REVIEWS) return { reviews: times.length, sweep: () => false, finish: () => ({ kind: "too_few", reviews: times.length, needed: FIT_MIN_REVIEWS }) };
  const reviews = times.length - ((times.length - FIT_MIN_REVIEWS) % FIT_STEP);
  const end = times[reviews - 1]! + 1;
  const split = times[Math.floor(reviews * TRAIN_SHARE)]!;
  const cost = (x: readonly number[]) => lossOf(weightsAt(x), histories, -Infinity, split, false).sum + x.reduce((a, v) => a + v * v, 0) / 2;

  let x = FITTED.map(() => 0);
  let best = cost(x);
  const step = FITTED.map(() => 0.5);
  let sweeps = 0;
  const sweep = () => {
    if (sweeps >= MAX_SWEEPS || Math.max(...step) < 0.03) return false;
    sweeps += 1;
    FITTED.forEach((_, i) => {
      for (const dir of [1, -1]) {
        const y = x.map((v, j) => (j === i ? v + dir * step[i]! : v));
        const c = cost(y);
        if (c < best) {
          best = c;
          x = y;
          step[i]! *= 1.5;
          return;
        }
      }
      step[i]! /= 2;
    });
    return true;
  };

  const finish = (): FitResult => {
    const w = weightsAt(x).map((v) => Math.round(v * 1e4) / 1e4);
    const before = lossOf(FSRS_W, histories, split, end, true).each;
    const after = lossOf(w, histories, split, end, true).each;
    const n = before.length;
    const gain = before.map((b, i) => b - after[i]!);
    const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const m = mean(gain);
    const se = Math.sqrt(mean(gain.map((g) => (g - m) ** 2)) / n);
    if (!(m > 2 * se && m > 0.01 * mean(before))) return { kind: "keep_defaults", reviews, checkedOn: n, more: reviews + FIT_STEP - times.length };
    return { kind: "fitted", w, reviews, checkedOn: n, lossBefore: mean(before), lossAfter: mean(after) };
  };
  return { reviews, sweep, finish };
}

/** Weights read back from storage: 21 finite numbers inside the ranges of the fit, or nothing. */
export function validWeights(w: unknown): w is number[] {
  return (
    Array.isArray(w) &&
    w.length === FSRS_W.length &&
    w.every((v, i) => {
      if (typeof v !== "number" || !Number.isFinite(v)) return false;
      const f = FITTED.find((x) => x.index === i);
      return f ? v >= f.min && v <= f.max : v === FSRS_W[i];
    })
  );
}
