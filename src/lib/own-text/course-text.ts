/**
 * P5c: an own text in a course. Builds the word reader of the course's language from its lexicon and compiled forms,
 * and turns the result into what the story reader shows. Nothing here writes: looking at a text changes no card.
 */
import { FORMS_LOADERS } from "../../content/forms/loaders";
import { courseProfile, hasCapability } from "../course-profile";
import { languageRules } from "../languages";
import { allLexemeMeta } from "../learning/lexicon-index";
import type { FsrsCardState } from "../learning/scheduler";
import type { StoryPieceTuple } from "../stories/content";

import type { LanguageForms } from "./forms";
import { ownWordForms, type OwnWord } from "./own-words";
import { createTextReader, deviceSegmenter, NO_FORMS, type TextReader, type TextToken } from "./tokens";
import { wordKeyOf, type TextWord } from "./words";

/** Own texts need a lexicon to compare with and a schedule to put words on. */
export const ownTextsOffered = (courseId: string) => hasCapability(courseId, "lexicon") && hasCapability(courseId, "fsrs");

const forms = new Map<string, Promise<LanguageForms>>();
function formsFor(target: string): Promise<LanguageForms> {
  let loaded = forms.get(target);
  if (loaded === undefined) {
    // Without its forms a text still reads, by dictionary forms alone.
    loaded = (FORMS_LOADERS[target]?.() ?? Promise.resolve(NO_FORMS)).catch((error) => {
      console.warn("own texts: written forms unavailable", error);
      forms.delete(target);
      return NO_FORMS;
    });
    forms.set(target, loaded);
  }
  return loaded;
}

export async function courseTextReader(courseId: string, ownWords: readonly OwnWord[]): Promise<TextReader> {
  const { targetCode, script } = courseProfile(courseId);
  const rules = languageRules(targetCode);
  return createTextReader({
    script,
    rules,
    lexemes: allLexemeMeta(courseId),
    forms: await formsFor(targetCode),
    ownWords: ownWords.filter((w) => w.lang === targetCode).map(ownWordForms),
    // Only a script without spaces asks the device where a word ends.
    segmenter: script === "japanese" || script === "han" ? deviceSegmenter(rules.ttsLocale) : null,
  });
}

/** Sentences on one page of the reader. */
export const PAGE_SENTENCES = 40;
export const pageOf = (sentence: number, count: number) => Math.min(Math.floor(sentence / PAGE_SENTENCES), Math.max(0, Math.ceil(count / PAGE_SENTENCES) - 1));

/** The pieces the story reader draws; every word is a tap target under its key, function words are not. */
export const piecesOf = (tokens: readonly TextToken[]): StoryPieceTuple[] =>
  tokens.map((t): StoryPieceTuple => (t.kind === "text" || t.kind === "function" ? [t.text] : [t.text, wordKeyOf(t)!]));

/** From this stability (days) on a word is no longer shown as being learned. */
const LEARNED_DAYS = 7;

export type WordMarks = {
  /** Ids the learner has a recognition card for, own words included. */
  known: ReadonlySet<string>;
  /** Known, but only just. */
  learning: ReadonlySet<string>;
};

export function wordMarks(cards: Record<string, FsrsCardState> | undefined, ownWords: readonly OwnWord[]): WordMarks {
  const known = new Set<string>();
  const learning = new Set<string>();
  const add = (id: string, card: FsrsCardState) => {
    known.add(id);
    if (card.stability < LEARNED_DAYS) learning.add(id);
  };
  for (const [key, card] of Object.entries(cards ?? {})) if (key.endsWith("|recognize")) add(key.slice(0, -"|recognize".length), card);
  for (const w of ownWords) if (w.card !== undefined) add(w.id, w.card);
  return { known, learning };
}

export type PieceMark = "unknown" | "learning";

/** How each word of a text is shown; a known word has no mark. */
export function marksOf(words: readonly TextWord[], { known, learning }: WordMarks): Map<string, PieceMark> {
  const out = new Map<string, PieceMark>();
  for (const w of words) {
    const ids = w.ids.filter((id) => known.has(id));
    if (ids.length === 0) out.set(w.key, "unknown");
    else if (ids.every((id) => learning.has(id))) out.set(w.key, "learning");
  }
  return out;
}

/** The stories' notes of what was read and looked up, kept for a text under this id. */
export const encounterIdOf = (textId: string) => `own:${textId}`;
