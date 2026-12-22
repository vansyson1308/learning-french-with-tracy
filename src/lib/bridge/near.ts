/**
 * P5h: words of one course that the learner nearly knows because they hold the same word in another course (学生 in
 * Chinese, 학생 in Korean; information in English, información in Spanish). Computed from cards the learner really has;
 * the pairs come from reviewed data (scripts/lib/bridge.ts `nearWords`).
 */
import type { FsrsCardState } from "../learning/scheduler";
import { hashSeed } from "../review-builder";

import type { Bridge } from "./content";

type Cards = Record<string, FsrsCardState> | undefined;

/** A word counts as held when its recognition card has left the learning steps. */
export function heldWords(courses: Readonly<Record<string, { cards?: Cards } | undefined>>, except?: string): Set<string> {
  const out = new Set<string>();
  for (const [courseId, course] of Object.entries(courses)) {
    if (courseId === except) continue;
    for (const [key, card] of Object.entries(course?.cards ?? {})) {
      if (key.endsWith("|recognize") && card.state === "review") out.add(key.slice(0, key.lastIndexOf("|")));
    }
  }
  return out;
}

export type NearWord = { itemId: string; via: string };

/** Words of the course with a held twin and no card of their own yet, in course order. */
export function nearlyKnown(bridge: Bridge | null, held: ReadonlySet<string>, cards: Cards): NearWord[] {
  if (bridge === null) return [];
  return Object.entries(bridge.near).flatMap(([itemId, twins]) => {
    // "new": its only answer was undone, so the word was never asked.
    const card = cards?.[`${itemId}|recognize`];
    if (card !== undefined && card.state !== "new") return [];
    const via = twins.find((id) => held.has(id));
    return via === undefined ? [] : [{ itemId, via }];
  });
}

/** The Today card shows from this many words; the check asks at most this many of them. */
export const NEAR_CARD_MIN = 6;
export const NEAR_CHECK_SIZE = 6;

/** The words to ask today: spread over the list, another part of it each day. */
export function nearSample(near: readonly NearWord[], day: string): string[] {
  const order = near.map((w) => ({ id: w.itemId, at: hashSeed(`${day}|${w.itemId}`) })).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
  return order.slice(0, NEAR_CHECK_SIZE).map((w) => w.id);
}
