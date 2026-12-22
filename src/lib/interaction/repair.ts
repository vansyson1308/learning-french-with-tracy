/**
 * Asking the partner again, said aloud. The construct counts repetition, a slower rate and rephrasing as support
 * (content/fr/interaction/RESEARCH.md §29), so "please say that again" in the course's language does what the button
 * does and is never judged. Before this, it lost the first try, or passed by chance ("I don't understand" was taken
 * for "I don't have a fever").
 *
 * Narrow on purpose: the whole utterance, the recognizer's first result only, phrases reviewed per language. An answer
 * that the author wrote out for this turn always comes first.
 */
import type { LanguageRules } from "../languages/types";
import { gradeSpokenAttempt, normalizeSpoken, wholeReading } from "../speech/grader";

import type { InteractionScenario, LearnerNode } from "./machine";

export type RepairMove = "again" | "simpler";

/** Two sentences with a polite word around each are the longest thing that is still only a request. */
const MAX_PIECES = 6;

type Piece = { text: string; move: RepairMove | null };

const whole = (text: string, rules: LanguageRules) => {
  const normalized = normalizeSpoken(text, rules);
  return wholeReading(normalized, rules) ?? normalized.replace(/ /g, "");
};

/** The phrases as they are compared; they never change while the app runs. */
const pieceCache = new WeakMap<LanguageRules, Piece[]>();
function piecesOf(rules: LanguageRules, repair: NonNullable<LanguageRules["repair"]>): Piece[] {
  const known = pieceCache.get(rules);
  if (known) return known;
  const pieces = ([["simpler", repair.simpler], ["again", repair.again], [null, repair.polite]] as const).flatMap(([move, phrases]) =>
    phrases.map((p) => ({ text: whole(p, rules), move }))
  );
  pieceCache.set(rules, pieces);
  return pieces;
}

export function spokenRepair(
  scenario: Pick<InteractionScenario, "support">,
  node: LearnerNode,
  heard: string,
  rules: LanguageRules
): RepairMove | null {
  const { repair } = rules;
  if (!repair || !(scenario.support.allowRepeat || scenario.support.allowRephrase)) return null;
  const said = whole(heard, rules);
  if (said.length === 0) return null;
  const pieces = piecesOf(rules, repair);
  const read = (rest: string, move: RepairMove | null, left: number): RepairMove | null => {
    if (rest.length === 0) return move;
    if (left === 0) return null;
    for (const p of pieces) {
      if (p.text.length === 0 || !rest.startsWith(p.text)) continue;
      const out = read(rest.slice(p.text.length), move === "simpler" ? move : (p.move ?? move), left - 1);
      if (out !== null) return out;
    }
    return null;
  };
  const move = read(said, null, MAX_PIECES);
  if (move === null) return null;
  const writtenOut = node.expected.some((e) => gradeSpokenAttempt({ finalTranscript: heard, alternatives: [] }, { acceptedVariants: e.acceptedVariants }, rules).correct);
  return writtenOut ? null : move;
}
