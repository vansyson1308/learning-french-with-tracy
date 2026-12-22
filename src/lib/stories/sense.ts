/**
 * P5i: does a word stand in a sentence with the meaning the lexicon gives it? The links between story words and lexemes
 * follow the spelling, so German "Sie" (you) can lead to "sie" (she) and Italian "ora" (now) to "l'ora" (hour). That is
 * harmless on a tap; a question, a shown meaning or an example must not use such a link.
 *
 * The test is the sentence's own translation: one of the word's meanings has to stand in it. Where a translator wrote
 * it another way the sentence is left out, which costs a question and never asks a wrong one. Grammar words, and words
 * spelled like another word of the course, are left out always, because their meanings also turn up by chance.
 */
import { memoByCourse } from "../content-registry";
import { allLexemeMeta, lexemeMetaFor } from "../learning/lexicon-index";

const GRAMMAR_POS = new Set(["pronoun", "determiner", "preposition", "conjunction"]);
const plain = (s: string) => s.toLowerCase().normalize("NFC").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** The single meanings of a gloss, without notes in brackets and without an English "to" or article. */
export function glossSenses(gloss: string): string[] {
  return gloss
    .replace(/\([^)]*\)/g, " ")
    .split(/[,;/]/)
    .map((s) => plain(s).replace(/^(to|the|a|an) /, ""))
    .filter((s) => s.length > 0);
}

export function shareSense(a: string, b: string): boolean {
  const other = new Set(glossSenses(b));
  return glossSenses(a).some((s) => other.has(s));
}

/** Spellings that several lexemes of the course have. */
const sharedSpellings = memoByCourse<ReadonlySet<string>>((courseId) => {
  const ids = new Map<string, string>();
  const shared = new Set<string>();
  for (const m of allLexemeMeta(courseId)) {
    for (const form of new Set([m.lookupForm, m.lemma].map(plain))) {
      if ((ids.get(form) ?? m.id) !== m.id) shared.add(form);
      ids.set(form, m.id);
    }
  }
  return shared;
});

export function senseStandsIn(courseId: string, lexemeId: string, translation: string): boolean {
  const meta = lexemeMetaFor(courseId, lexemeId);
  if (!meta || GRAMMAR_POS.has(meta.pos)) return false;
  const shared = sharedSpellings(courseId);
  if (shared.has(plain(meta.lookupForm)) || shared.has(plain(meta.lemma))) return false;
  const text = ` ${plain(translation)} `;
  return glossSenses(meta.gloss).some((s) => text.includes(` ${s} `));
}
