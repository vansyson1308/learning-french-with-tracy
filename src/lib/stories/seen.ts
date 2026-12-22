/**
 * P5i: meanings and translations seen since the app started, by story, so that closing and opening a story does not
 * bring back a question whose answer was just read. In memory only: nothing is stored.
 */
import { ASK_AGAIN_AFTER_MS } from "./encounters";

export type Seen = { at: number; glosses: ReadonlySet<string>; translations: ReadonlySet<number> };

const byStory = new Map<string, Seen>();
const key = (courseId: string, storyId: string) => `${courseId}|${storyId}`;

export function seenIn(courseId: string, storyId: string, now = Date.now()): Seen {
  const before = byStory.get(key(courseId, storyId));
  return before && now - before.at < ASK_AGAIN_AFTER_MS ? before : { at: now, glosses: new Set(), translations: new Set() };
}

export const keepSeen = (courseId: string, storyId: string, seen: Seen): void => void byStory.set(key(courseId, storyId), seen);

/** A start of the app. */
export const forgetSeen = (): void => byStory.clear();
