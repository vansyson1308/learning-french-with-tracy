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

export function spokenRepair(
  scenario: Pick<InteractionScenario, "support">,
  node: LearnerNode,
  heard: string,
  rules: LanguageRules
): RepairMove | null {
  const { repair } = rules;
  if (!repair || !(scenario.support.allowRepeat || scenario.support.allowRephrase)) return null;
  const whole = (text: string) => {
    const normalized = normalizeSpoken(text, rules);
    return wholeReading(normalized, rules) ?? normalized.replace(/ /g, "");
  };
  const said = whole(heard);
  if (said.length === 0) return null;
  const pieces: { text: string; move: RepairMove | null }[] = [
    ...repair.simpler.map((p) => ({ text: whole(p), move: "simpler" as const })),
    ...repair.again.map((p) => ({ text: whole(p), move: "again" as const })),
    ...repair.polite.map((p) => ({ text: whole(p), move: null })),
  ];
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
