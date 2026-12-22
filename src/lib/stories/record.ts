/** P5i: what the story reader writes. Only `recordAnswer` submits a review; the other two note an encounter and nothing else. */
import { useProgress } from "../store";

import { inTextEvidence, sentenceRanges, type InTextAnswer } from "./encounters";

type At = { courseId: string; story: string };

/** Sentences heard to their end, and the whole story when it was read to the end. */
export function recordExposure(at: At, args: { heard: Iterable<number>; readSentences?: number }): void {
  const base = { at: Date.now(), ...at };
  useProgress.getState().recordEncounters([
    ...sentenceRanges(args.heard).map((r) => ({ kind: "passive-listen" as const, ...base, ...r })),
    ...(args.readSentences ? [{ kind: "passive-read" as const, ...base, from: 0, to: args.readSentences - 1 }] : []),
  ]);
}

export function recordLookUp(at: At, sentence: number, lexeme: string): void {
  useProgress.getState().recordEncounters([{ kind: "gloss-tap", at: Date.now(), ...at, sentence, lexeme }]);
}

/** An answered question: one review through the evidence gate, and the encounter. */
export function recordAnswer(
  at: At,
  answer: Pick<InTextAnswer, "sentence" | "lexeme" | "correct">,
  args: { sessionId: string; openedAt: number; chosen?: string }
): void {
  const now = Date.now();
  const encounter: InTextAnswer = { kind: "in-text-answer", at: now, ...at, ...answer };
  const progress = useProgress.getState();
  progress.submitEvidence(inTextEvidence(encounter, { sessionId: args.sessionId, latencyMs: now - args.openedAt, chosen: args.chosen }), at.courseId);
  progress.recordEncounters([encounter]);
}
