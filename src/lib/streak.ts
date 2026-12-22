/**
 * The gentle streak (P5a, E39: people who last also pause). Two days off in a calendar week never end a run; they are
 * free, need no action and cannot be bought. After a longer pause nothing is taken away: the days practised stay, the
 * app says the streak is resting, and the next session starts a new run.
 *
 * Worked out from the days already kept, so nothing new is stored. Days are local calendar days; a week starts on
 * Monday.
 */
import { addDays, dayString } from "./dates";

export const REST_DAYS_A_WEEK = 2;

type Day = { lessons?: number; sessions?: number };
export type StreakState = { streak: number; lastActiveDay: string | null; activeDays: Readonly<Record<string, Day | undefined>> };

/** A local date at noon: day arithmetic around it never meets a clock change. */
function noonOf(day: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y!, m! - 1, d!, 12);
}

const mondayOf = (day: string): string => {
  const date = noonOf(day);
  return dayString(addDays(date, -((date.getDay() + 6) % 7)));
};

const practised = (d: Day | undefined) => (d?.lessons ?? 0) + (d?.sessions ?? 0) > 0;

/** Days off already taken in the week of `lastActiveDay`, inside the current run. */
function takenBefore(s: StreakState, lastActiveDay: string): number {
  const monday = mondayOf(lastActiveDay);
  let found = 1; // lastActiveDay itself
  let taken = 0;
  let pending = 0;
  for (let i = 1; found < s.streak; i++) {
    const day = dayString(addDays(noonOf(lastActiveDay), -i));
    if (day < monday) return taken + pending;
    if (practised(s.activeDays[day])) {
      found += 1;
      taken += pending;
      pending = 0;
    } else {
      pending += 1;
    }
  }
  return taken; // the run began inside this week
}

export type StreakStatus =
  | { kind: "none" }
  /** `restLeft`: days off still free this week, today not counted. */
  | { kind: "running"; days: number; doneToday: boolean; restLeft: number }
  /** A longer pause: `days` is the run that rests. */
  | { kind: "resting"; days: number };

export function streakStatus(s: StreakState, now: Date): StreakStatus {
  if (!s.lastActiveDay || s.streak <= 0) return { kind: "none" };
  const today = dayString(now);
  const last = s.lastActiveDay;
  // A clock set back: the last day lies ahead. Nobody is punished for that.
  const taken = new Map([[mondayOf(last), takenBefore(s, last)]]);
  for (let day = dayString(addDays(noonOf(last), 1)); day < today; day = dayString(addDays(noonOf(day), 1))) {
    const week = mondayOf(day);
    const used = (taken.get(week) ?? 0) + 1;
    if (used > REST_DAYS_A_WEEK) return { kind: "resting", days: s.streak };
    taken.set(week, used);
  }
  return { kind: "running", days: s.streak, doneToday: last >= today, restLeft: Math.max(0, REST_DAYS_A_WEEK - (taken.get(mondayOf(today)) ?? 0)) };
}

/** The run after practising today. */
export function streakAfterToday(s: StreakState, now: Date): number {
  const status = streakStatus(s, now);
  if (status.kind !== "running") return 1;
  return status.doneToday ? status.days : status.days + 1;
}

/** Whole days since the last practice (0 = today); null for somebody who never practised. */
export function daysAway(lastActiveDay: string | null, now: Date): number | null {
  if (!lastActiveDay) return null;
  return Math.max(0, Math.round((noonOf(dayString(now)).getTime() - noonOf(lastActiveDay).getTime()) / 86_400_000));
}

/** Three days off or more is a pause (E39): the way back is small and counts nothing that was missed. */
export const PAUSE_DAYS = 3;
/** For how many days after a pause the words that waited stay spread out. */
const SETTLING_DAYS = 7;

/** "back": a pause just ends with today's first session; "settling": it ended within the last week; null: neither. */
export function returning(s: Pick<StreakState, "lastActiveDay" | "activeDays">, now: Date): "back" | "settling" | null {
  const away = daysAway(s.lastActiveDay, now);
  if (away === null) return null;
  if (away > PAUSE_DAYS) return "back";
  const days = Object.keys(s.activeDays).filter((d) => practised(s.activeDays[d])).sort();
  for (let i = days.length - 1; i > 0 && daysAway(days[i]!, now)! < SETTLING_DAYS; i--) {
    if (daysAway(days[i - 1]!, noonOf(days[i]!))! > PAUSE_DAYS) return "settling";
  }
  return null;
}

/** Days practised among the last `span`, today included. */
export function daysPractised(s: Pick<StreakState, "activeDays">, now: Date, span = 30): number {
  const from = dayString(addDays(noonOf(dayString(now)), 1 - span));
  const today = dayString(now);
  return Object.keys(s.activeDays).filter((d) => d >= from && d <= today && practised(s.activeDays[d])).length;
}
