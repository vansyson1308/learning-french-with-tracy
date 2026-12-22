/**
 * P5a: what the learner may see of the review schedule. Everything here is worked out from the cards on the device;
 * nothing is stored, and none of it says anything about a language level.
 */
import { courseProfile } from "../course-profile";
import { addDays, dayString } from "../dates";
import { curatedSurface } from "./engine";
import { schedulerWith } from "./fsrs-adapter";
import type { FsrsCardState } from "./scheduler";

type Cards = Record<string, FsrsCardState> | undefined;
const DAY_MS = 86_400_000;

/** More words waiting than this are never counted out loud: they are work for several days, not a debt. */
export const BACKLOG_SHOWN_MAX = 30;
/** Reviews a day when waiting words are spread out: what a regular session holds. */
export const SPREAD_PER_DAY = 10;

/** The word cards of a course that a review can show (reading recall, like the review queue of the Practice tab). */
export function wordCards(courseId: string, cards: Cards): FsrsCardState[] {
  return Object.entries(cards ?? {})
    .filter(([key]) => key.endsWith("|recognize") && curatedSurface(courseId, key.slice(0, key.lastIndexOf("|"))) !== undefined)
    .map(([, card]) => card);
}

export type ForecastDay = { day: string; weekdayIndex: number; count: number };

/**
 * Words that come up for review today (with those already waiting) and on each of the next days, by local calendar
 * day. `perDay` spreads them: a day holds at most that many and passes the rest on.
 */
export function reviewForecast(cards: readonly FsrsCardState[], now: Date, options: { days?: number; perDay?: number } = {}): ForecastDay[] {
  const { days = 7, perDay = Infinity } = options;
  const noon = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  const out = Array.from({ length: days }, (_, i) => {
    const date = addDays(noon, i);
    return { day: dayString(date), weekdayIndex: date.getDay(), count: 0 };
  });
  for (const card of cards) {
    const day = dayString(new Date(Math.max(card.due, now.getTime())));
    const at = out.find((d) => d.day === day);
    if (at) at.count += 1;
  }
  let carried = 0;
  for (const d of out) {
    const all = d.count + carried;
    d.count = Math.min(all, perDay);
    carried = all - d.count;
  }
  return out;
}

/** Average estimated recall right now over the words reviewed at least once; null without any. */
export function estimatedRetention(cards: readonly FsrsCardState[], now: number, weights?: readonly number[]): number | null {
  const reviewed = cards.filter((c) => c.last_review !== undefined);
  if (reviewed.length === 0) return null;
  try {
    const scheduler = schedulerWith(weights);
    return reviewed.reduce((sum, c) => sum + scheduler.retrievability(c, now), 0) / reviewed.length;
  } catch {
    return null;
  }
}

/** Upper bounds, in days, of the bands of "memory health". Stability: days until recall falls to an estimated 90 %. */
export const MEMORY_BANDS = [7, 30, 90, Infinity] as const;

/** How many words sit in each band of MEMORY_BANDS. */
export function memoryHealth(cards: readonly FsrsCardState[]): number[] {
  const counts = MEMORY_BANDS.map(() => 0);
  for (const c of cards) {
    if (c.last_review === undefined) continue;
    counts[MEMORY_BANDS.findIndex((max) => c.stability < max)]! += 1;
  }
  return counts;
}

export type CardWhy = {
  /** Whole days since the last review (0 = less than a day). */
  daysSince: number;
  recallPercent: number;
  /** Days until the estimated recall falls to 90 %, at least 1. */
  stabilityDays: number;
};

/** Why a card is asked at `at`: null for a card never reviewed, or a broken one. */
export function whyNow(card: FsrsCardState, at: number, weights?: readonly number[]): CardWhy | null {
  if (card.last_review === undefined) return null;
  try {
    return {
      daysSince: Math.max(0, Math.floor((at - card.last_review) / DAY_MS)),
      recallPercent: Math.round(schedulerWith(weights).retrievability(card, at) * 100),
      stabilityDays: Math.max(1, Math.round(card.stability)),
    };
  } catch {
    return null;
  }
}

/** True when a course schedules with FSRS, so that these views have something to say. */
export const hasMemoryView = (courseId: string): boolean => courseProfile(courseId).capabilities.fsrs;
