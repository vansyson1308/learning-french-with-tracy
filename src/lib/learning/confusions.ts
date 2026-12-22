/**
 * P5i: words the learner takes for each other. The review log notes which wrong option was chosen; when the same wrong
 * word was chosen for a target twice and the two LOOK alike, one exercise puts them side by side. Contrast helps with
 * words that look alike and was not shown to help with words alike in meaning (EVIDENCE E23), so only the spelling counts here. A pair that
 * shares a meaning is left out, because both answers would be right.
 */
import { memoByCourse } from "../content-registry";
import { hashSeed, seededRng } from "../review-builder";
import type { ExerciseStep } from "../session/types";
import { shareSense } from "../stories/sense";
import type { Exercise, Word } from "../types";

import { parseCardKey } from "./card-key";
import { isCuratedItemId, itemIdFor } from "./ids";
import { allLexemeMeta, lexemeMetaFor } from "./lexicon-index";
import type { ReviewLogEntry } from "./review-log";

export const CONFUSED_AFTER = 2;

const idsByGloss = memoByCourse<Map<string, string[]>>((courseId) => {
  const out = new Map<string, string[]>();
  for (const m of allLexemeMeta(courseId)) out.set(m.gloss, [...(out.get(m.gloss) ?? []), m.id]);
  return out;
});

/** Edit distance over the smallest written units: letters, kana, and the letters inside a Hangul syllable. */
function distance(a: readonly string[], b: readonly string[]): number {
  let row = b.map((_, j) => j + 1);
  for (let i = 0; i < a.length; i++) {
    let left = i + 1;
    let diagonal = i;
    row = row.map((above, j) => {
      const here = Math.min(above + 1, left + 1, diagonal + (a[i] === b[j] ? 0 : 1));
      diagonal = above;
      left = here;
      return here;
    });
  }
  return row[row.length - 1] ?? a.length;
}

const HAN = /\p{Script=Han}/u;
const units = (s: string) => [...s.toLowerCase().normalize("NFC")].flatMap((c) => (/[가-힣]/.test(c) ? [...c.normalize("NFD")] : [c]));

/** Two written words look alike: one letter apart, a third of the letters at most, or half of their Chinese characters shared. */
export function looksAlike(a: string, b: string): boolean {
  if (a === b || !a || !b) return false;
  if (HAN.test(a) || HAN.test(b)) return [...a].filter((c) => HAN.test(c) && b.includes(c)).length >= Math.max([...a].length, [...b].length) / 2;
  const [x, y] = [units(a), units(b)];
  const longest = Math.max(x.length, y.length);
  const d = distance(x, y);
  return longest >= 2 && (d === 1 || d / longest <= 1 / 3);
}

function lexemesLookAlike(courseId: string, a: string, b: string): boolean {
  const [x, y] = [lexemeMetaFor(courseId, a), lexemeMetaFor(courseId, b)];
  return x !== undefined && y !== undefined && !shareSense(x.gloss, y.gloss) && looksAlike(x.lookupForm, y.lookupForm);
}

/**
 * The word behind the wrong option of a one-word question, or undefined when the option names no single word of the
 * course. Of several words with the same meaning, the one that looks like the target is the likely mix-up.
 */
export function chosenWord(courseId: string, targetId: string, exercise: Exercise, answer: unknown): string | undefined {
  if (exercise.type !== "select" && exercise.type !== "listeningComprehension") return undefined;
  if (typeof answer !== "number" || answer === exercise.correct || !isCuratedItemId(courseId, targetId)) return undefined;
  const text = exercise.options[answer]?.text;
  if (text === undefined) return undefined;
  const written = itemIdFor(courseId, text);
  const native = exercise.type === "listeningComprehension" || exercise.mode === "targetToNative";
  const ids = (native ? (idsByGloss(courseId).get(text) ?? []) : isCuratedItemId(courseId, written) ? [written] : []).filter((id) => id !== targetId);
  return ids.find((id) => lexemesLookAlike(courseId, targetId, id)) ?? (ids.length === 1 ? ids[0] : undefined);
}

export type Confusion = { target: string; chosen: string };

const contrastId = (c: Confusion) => `contrast-${c.target}--${c.chosen}`;

/** The latest pair mixed up CONFUSED_AFTER times since it was last contrasted; null without one. */
export function confusionToContrast(log: readonly ReviewLogEntry[], courseId: string): Confusion | null {
  const settled = new Set<string>();
  const counts = new Map<string, number>();
  for (let i = log.length - 1; i >= 0; i--) {
    const e = log[i]!;
    if (e.courseId !== courseId) continue;
    if (e.exerciseId.startsWith("contrast-")) {
      settled.add(e.exerciseId);
      continue;
    }
    if (e.chosen === undefined || e.correct) continue;
    const target = parseCardKey(e.cardKey)?.itemId;
    if (target === undefined) continue;
    const pair = { target, chosen: e.chosen };
    const id = contrastId(pair);
    if (settled.has(id)) continue;
    const n = (counts.get(id) ?? 0) + 1;
    counts.set(id, n);
    if (n >= CONFUSED_AFTER && lexemesLookAlike(courseId, target, e.chosen)) return pair;
  }
  return null;
}

/** One question with the two words as its only options. Practice: it never moves a review date. */
export function contrastStep(pair: Confusion, words: { target: Word; chosen: Word }, seed: number): ExerciseStep {
  const id = contrastId(pair);
  const first = seededRng(hashSeed(`${id}|${seed}`))() < 0.5;
  const options = (first ? [words.target, words.chosen] : [words.chosen, words.target]).map((w) => ({ text: w.target }));
  return {
    type: "exercise",
    stepId: id,
    exercise: { type: "select", id, mode: "nativeToTarget", prompt: words.target.native, audioTarget: words.target.target, options, correct: first ? 0 : 1 },
    evidence: { itemId: pair.target, srsRole: "practice" },
    phase: "mixed",
    contrastWith: pair.chosen,
  };
}
