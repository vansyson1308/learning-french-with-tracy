/**
 * P5h "Giữ ấm": a few due reviews of the learner's other language beside today's session. At most five, the most at
 * risk first, and never a word that means the same as one of today's words in the language being learned (E17). A
 * separate short session: the learner chooses to open it, and can turn the card off for good in the profile.
 */
import { dailyWordFromMeta } from "../learning/daily-words";
import { dueReviewQueue } from "../learning/engine";
import { lexemeMetaFor } from "../learning/lexicon-index";
import type { FsrsCardState } from "../learning/scheduler";
import { buildSelect } from "../learning/today";
import { hashSeed, seededRng } from "../review-builder";
import type { SessionStep } from "../session/types";
import type { Word } from "../types";

import { senses } from "./predict";

export const KEEP_WARM_MAX = 5;

export type WarmPick = { courseId: string; itemIds: string[]; due: number };

/** The item ids a session plan touches. */
export function planItemIds(steps: readonly SessionStep[]): string[] {
  const ids = steps.flatMap((s) => (s.type === "teach" || s.type === "predict" ? [s.itemId] : s.type === "exercise" && s.evidence ? [s.evidence.itemId] : []));
  return [...new Set(ids)];
}

/** Every sense of these words, in the language the learner speaks. */
export function sensesOf(courseId: string, itemIds: readonly string[]): Set<string> {
  return new Set(itemIds.flatMap((id) => senses(lexemeMetaFor(courseId, id)?.gloss ?? "")));
}

/**
 * The other course to keep warm, with the words to review: the one with most due words. Null when nothing is due, or
 * when all of it means what today's session teaches.
 */
export function pickKeepWarm(args: { others: Readonly<Record<string, Record<string, FsrsCardState>>>; todaySenses: ReadonlySet<string>; now: number }): WarmPick | null {
  let best: WarmPick | null = null;
  for (const [courseId, cards] of Object.entries(args.others)) {
    const due = dueReviewQueue(courseId, cards, args.now);
    const itemIds: string[] = [];
    for (const d of due) {
      if (itemIds.length >= KEEP_WARM_MAX) break;
      const itemId = d.key.slice(0, d.key.lastIndexOf("|"));
      const gloss = lexemeMetaFor(courseId, itemId)?.gloss;
      if (gloss === undefined || senses(gloss).some((s) => args.todaySenses.has(s))) continue;
      itemIds.push(itemId);
    }
    if (itemIds.length > 0 && (best === null || due.length > best.due)) best = { courseId, itemIds, due: due.length };
  }
  return best;
}

/** Recognition steps for these words, through the normal evidence gate. Words that cannot be shown are left out. */
export function composeWordCheck(args: { courseId: string; itemIds: readonly string[]; pool: readonly Word[]; day: string; prefix: string }): SessionStep[] {
  const rng = seededRng(hashSeed(`${args.prefix}|${args.courseId}|${args.day}`));
  return args.itemIds.flatMap((itemId): SessionStep[] => {
    const meta = lexemeMetaFor(args.courseId, itemId);
    const word = meta?.gloss ? dailyWordFromMeta(meta) : undefined;
    const exercise = word && buildSelect({ courseId: args.courseId, id: `${args.prefix}-${itemId}`, word, pool: args.pool, rng, direction: "targetToNative" });
    return exercise ? [{ type: "exercise", stepId: exercise.id, exercise, evidence: { itemId, srsRole: "assessment" } }] : [];
  });
}
