import { bridgeFor } from "../bridge/content";
import { heldElsewhere } from "../bridge/other-courses";
import { meaningQuestion, soundQuestion } from "../bridge/predict";
import { hasCapability } from "../course-profile";
import { dailyWordEntries, dailyWordFromMeta } from "../learning/daily-words";
import { lexemeMetaFor } from "../learning/lexicon-index";
import type { FsrsCardState } from "../learning/scheduler";
import { storyList } from "../stories/content";
import { wordsWithOtherSentence } from "../stories/other-sentence";
import { sentencesInSense } from "../stories/recall";

import { TRIAL_IDS, type TrialId } from "./trial";

/**
 * Words a course must have for a trial to be offered. A result needs 60 answered words in each group, and only a part
 * of the words is ever answered again.
 */
export const TRIAL_MIN_WORDS = 200;

/** Words of the course that could join, at most. `cards`: those of the course; a guess is only for a word without one. */
export function wordsFor(id: TrialId, courseId: string, cards: Record<string, FsrsCardState> | undefined): number {
  if (id === "otherSentence") return wordsWithOtherSentence(courseId);
  if (id === "storyRecall") {
    const words = new Set<string>();
    for (const story of storyList(courseId)) {
      const introduced = new Set(story.newLexemes);
      for (const lexeme of story.lexemes) {
        if (!words.has(lexeme) && !introduced.has(lexeme) && sentencesInSense(courseId, story, lexeme).length > 0) words.add(lexeme);
      }
    }
    return words.size;
  }
  const bridge = bridgeFor(courseId);
  if (!bridge) return 0;
  // Words of this course will be learned on the way; those of another one count only when the learner has them.
  const elsewhere = heldElsewhere(courseId);
  const own = `${courseId.split("-")[0]}:`;
  const holds = (item: string) => item.startsWith(own) || elsewhere.has(item);
  const shuffle = <T>(items: T[]) => items;
  return dailyWordEntries(courseId).filter(({ id: itemId }) => {
    const meta = lexemeMetaFor(courseId, itemId);
    if (!meta?.gloss || cards?.[`${itemId}|recognize`]) return false;
    return (
      meaningQuestion({ courseId, itemId, word: dailyWordFromMeta(meta), bridge, holds, distractors: ["1", "2", "3"], shuffle }) !== null ||
      soundQuestion({ itemId, bridge, holds, shuffle, used: new Set() }) !== null
    );
  }).length;
}

/** What this course can compare: a guess needs a bridge to Vietnamese or English, the others need stories. */
export function trialsOf(courseId: string, cards?: Record<string, FsrsCardState>): TrialId[] {
  if (!hasCapability(courseId, "fsrs")) return [];
  return TRIAL_IDS.filter((id) => (id === "predict" || hasCapability(courseId, "stories")) && wordsFor(id, courseId, cards) >= TRIAL_MIN_WORDS);
}
