/**
 * P5h `predict`: a question BEFORE a word is taught, answered from what the learner already has. Two kinds:
 *  - meaning: the word in its sentence with its Hán-Việt syllables (or the English word it resembles): what does it
 *    mean? A false friend's wrong Vietnamese sense is always one of the choices (EVIDENCE E11).
 *  - sound: how is this unseen character read? The learner sees words they already hold that follow the same rule,
 *    and learns the rule with its real figure only after answering (E12, E13).
 * Neither is evidence: a right guess is not a learned word. The word is taught and reviewed as every other word.
 *
 * Pure: the Today composer passes the data in.
 */
import { exampleTexts } from "../lexicon/example-text";
import { lexemeMetaFor } from "../learning/lexicon-index";
import type { Word } from "../types";

import type { Bridge, BridgeLink, BridgeRule, RuleCase } from "./content";

export type PredictOption = { text: string };
export type PredictQuestion =
  | { kind: "meaning"; target: string; sentence: string; translation: string; from: "vi" | "en"; link: BridgeLink; options: PredictOption[]; correct: number }
  | { kind: "sound"; shown: string; asked: RuleCase; rule: BridgeRule; known: RuleCase[]; options: PredictOption[]; correct: number };

/** At most this many guesses in one Today session, and of them sound questions. */
export const PREDICT_MAX = 5;
export const PREDICT_SOUND_MAX = 2;
/** A sound question needs this many words of its rule that the learner already holds. */
export const PREDICT_KNOWN_MIN = 2;

/** Comparable senses of a Vietnamese gloss ("học sinh, sinh viên" → two). */
export function senses(gloss: string): string[] {
  return gloss
    .toLowerCase()
    .normalize("NFC")
    .replace(/\([^)]*\)/g, " ")
    .split(/[,;/]/)
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter((s) => s.length > 0);
}

const overlap = (a: string, b: string) => senses(a).some((s) => senses(b).includes(s));

/** Looser, for a wrong choice: every word of one sense is in the other ("vui" and "vui vẻ" would both be right). */
const close = (a: string, b: string) => {
  const inside = (x: string[], y: string[]) => x.every((w) => y.includes(w));
  return senses(a).some((s) => senses(b).some((t) => inside(s.split(" "), t.split(" ")) || inside(t.split(" "), s.split(" "))));
};

function withChoices(right: string, wrong: readonly string[], shuffle: <T>(items: T[]) => T[]): { options: PredictOption[]; correct: number } | null {
  const options = shuffle([right, ...wrong]).map((text) => ({ text }));
  return wrong.length === 0 ? null : { options, correct: options.findIndex((o) => o.text === right) };
}

/**
 * The meaning question of one word, or null: no link, no sentence, an English word the learner does not hold, or a
 * Hán-Việt word that IS the answer (học sinh for 学生 "học sinh": nothing to guess).
 */
export function meaningQuestion(args: {
  courseId: string;
  itemId: string;
  word: Word;
  bridge: Bridge;
  holds: (itemId: string) => boolean;
  distractors: readonly string[];
  shuffle: <T>(items: T[]) => T[];
}): PredictQuestion | null {
  const { bridge, word } = args;
  const link = bridge.links[args.itemId];
  if (link === undefined || link.ask === false) return null;
  if (link.enId !== undefined && !args.holds(link.enId)) return null;
  if (bridge.from === "vi" && overlap(word.native, link.word)) return null;
  const example = exampleTexts(args.courseId, lexemeMetaFor(args.courseId, args.itemId)?.example);
  if (example === undefined) return null;
  // The sense the learner would guess wrongly. A shifted sense overlaps the answer, so it is explained, never offered.
  const trap = link.match === "false" && !overlap(link.sense, word.native) ? [link.sense] : [];
  if (link.match === "false" && trap.length === 0) return null;
  const others = args.distractors.filter((d) => !close(d, word.native) && !close(d, link.sense));
  const choices = withChoices(word.native, [...trap, ...new Set(others)].slice(0, 3), args.shuffle);
  if (choices === null) return null;
  return { kind: "meaning", target: word.target, sentence: example.target, translation: example.native, from: bridge.from, link, ...choices };
}

/** A sound question about a character of this word, when the learner already holds enough words of its rule. */
export function soundQuestion(args: { itemId: string; bridge: Bridge; holds: (itemId: string) => boolean; shuffle: <T>(items: T[]) => T[]; used: ReadonlySet<string> }): PredictQuestion | null {
  for (const rule of args.bridge.rules) {
    if (args.used.has(rule.id)) continue;
    const asked = [...rule.heldOut, ...rule.examples].find((c) => c.id === args.itemId && c.shown !== undefined && (c.wrong?.length ?? 0) >= 2);
    if (asked === undefined) continue;
    const known = rule.examples.filter((c) => c.id !== args.itemId && c.char !== asked.char && args.holds(c.id));
    const distinct = known.filter((c, i) => known.findIndex((d) => d.to === c.to) === i);
    if (distinct.length < PREDICT_KNOWN_MIN) continue;
    const choices = withChoices(asked.to, asked.wrong!, args.shuffle);
    if (choices === null) continue;
    return { kind: "sound", shown: asked.shown!, asked, rule, known: args.shuffle(distinct).slice(0, 3), ...choices };
  }
  return null;
}
