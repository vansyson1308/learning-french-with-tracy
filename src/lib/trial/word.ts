/** P5j: a word of a course as a trial sees it. */
import { lexemeMetaFor } from "../learning/lexicon-index";

import type { EligibleWord } from "./trial";

export function trialWord(courseId: string, itemId: string): EligibleWord | null {
  const meta = lexemeMetaFor(courseId, itemId);
  return meta === undefined ? null : { itemId, partOfSpeech: meta.pos, length: [...meta.surface].length };
}
