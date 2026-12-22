/**
 * Which story to read next (P5b). Pure: the learner's knowledge is read
 * from the card states, never from a separate "read" list — once a story's
 * new words have recognition cards, its unknown count drops and the next
 * story takes its place.
 *
 * A lexeme counts as known when it has a recognition card (taught and
 * retrieved at least once). The target window is 3–6 unknown lexemes:
 * comprehensible input with a few new words. Order:
 *   1. "target"  — 3–6 unknown, lowest band first, then reading order;
 *   2. "stretch" — more than 6 unknown, the fewest first (a beginner's
 *                  closest story);
 *   3. "easy"    — fewer than 3 unknown, the most unknown first (rereading
 *                  material once everything is known).
 * P5i: with a time given, a story of the first or the last tier that holds more
 * words due for review comes before one with fewer; "stretch" keeps the closest
 * story first, because a hard story is not made easier by its due words.
 */

import { STORY_BANDS } from "./bands";
import type { CompiledStory } from "./content";

export const STORY_TARGET_MIN_UNKNOWN = 3;
export const STORY_TARGET_MAX_UNKNOWN = 6;

/**
 * QC 2026-10-30 §2.2: TODAY suggests a story only when it is readable for
 * this learner — at most this many unknown words (from the card states).
 */
export const TODAY_STORY_MAX_UNKNOWN = 10;

export type StoryPickReason = "target" | "stretch" | "easy";
export type StoryPick = { story: CompiledStory; unknown: string[]; reason: StoryPickReason };

type Cards = Record<string, unknown> | undefined;

/** How many of the story's words are due for a review of their meaning. */
export function dueLexemes(story: Pick<CompiledStory, "lexemes">, cards: Cards, now: number): number {
  return story.lexemes.filter((id) => {
    const card = cards?.[`${id}|recognize`] as { due?: number; last_review?: number } | undefined;
    return card?.last_review !== undefined && card.due !== undefined && card.due <= now;
  }).length;
}

export function isKnownLexeme(cards: Cards, lexemeId: string): boolean {
  return cards?.[`${lexemeId}|recognize`] !== undefined;
}

export function unknownLexemes(story: Pick<CompiledStory, "lexemes">, cards: Cards): string[] {
  return story.lexemes.filter((id) => !isKnownLexeme(cards, id));
}

const BAND_ORDER: readonly string[] = STORY_BANDS;

const NONE: ReadonlySet<string> = new Set();

/**
 * Every story with its unknown words and reason, in recommendation order. `readNow`: stories read in the last days. They
 * come after every other readable story, because otherwise one story stays first for weeks.
 */
export function rankStories(stories: readonly CompiledStory[], cards: Cards, now?: number, readNow: ReadonlySet<string> = NONE): StoryPick[] {
  const picks = stories.map((story, i) => {
    const unknown = unknownLexemes(story, cards);
    const n = unknown.length;
    const reason: StoryPickReason = n < STORY_TARGET_MIN_UNKNOWN ? "easy" : n > STORY_TARGET_MAX_UNKNOWN ? "stretch" : "target";
    return { story, unknown, reason, i, due: now === undefined || reason === "stretch" ? 0 : dueLexemes(story, cards, now) };
  });
  const tier = { target: 0, stretch: 1, easy: 2 } as const;
  const turn = (p: { story: CompiledStory; unknown: string[] }) =>
    readNow.size === 0 ? 0 : readNow.has(p.story.id) ? 1 : p.unknown.length <= TODAY_STORY_MAX_UNKNOWN ? 0 : 2;
  return picks
    .sort((a, b) => {
      const group = turn(a) - turn(b);
      if (group !== 0) return group;
      if (tier[a.reason] !== tier[b.reason]) return tier[a.reason] - tier[b.reason];
      const band = BAND_ORDER.indexOf(a.story.band) - BAND_ORDER.indexOf(b.story.band);
      // Longer stories of a higher band hold more due words: where words are still missing, the band goes first.
      if (a.reason === "target" && band !== 0) return band;
      if (a.due !== b.due) return b.due - a.due;
      if (a.reason === "stretch" && a.unknown.length !== b.unknown.length) return a.unknown.length - b.unknown.length;
      if (a.reason === "easy" && a.unknown.length !== b.unknown.length) return b.unknown.length - a.unknown.length;
      return band !== 0 ? band : a.i - b.i;
    })
    .map(({ story, unknown, reason }) => ({ story, unknown, reason }));
}

export function nextStory(stories: readonly CompiledStory[], cards: Cards, now?: number, readNow?: ReadonlySet<string>): StoryPick | null {
  return rankStories(stories, cards, now, readNow)[0] ?? null;
}

export type TodayStorySuggestion =
  | { kind: "story"; pick: StoryPick }
  /** No story is readable yet: learn `n` more words (the closest story's unknown count above the cap). */
  | { kind: "learnMore"; n: number }
  | null;

/** The first readable story in recommendation order; else how many words are missing. */
export function todayStorySuggestion(stories: readonly CompiledStory[], cards: Cards, now?: number, readNow?: ReadonlySet<string>): TodayStorySuggestion {
  const ranked = rankStories(stories, cards, now, readNow);
  if (ranked.length === 0) return null;
  const readable = ranked.find((p) => p.unknown.length <= TODAY_STORY_MAX_UNKNOWN);
  if (readable) return { kind: "story", pick: readable };
  const fewest = Math.min(...ranked.map((p) => p.unknown.length));
  return { kind: "learnMore", n: fewest - TODAY_STORY_MAX_UNKNOWN };
}
