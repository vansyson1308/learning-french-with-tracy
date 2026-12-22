import type { SelectExercise, TypeAnswerExercise, WordBankExercise } from "../types";

/**
 * Whether an exercise's `audioTarget` says the answer the learner has to find:
 * the prompt is in the learner's language and the target sentence is the key.
 * Its speaker button then waits until the answer is judged. Before 2026-12-22
 * it was there from the start, so one tap read the key aloud, in checkpoints
 * and exam practice too (D-10 review of ko-vi).
 */
export function audioRevealsAnswer(exercise: SelectExercise | WordBankExercise | TypeAnswerExercise): boolean {
  switch (exercise.type) {
    case "select":
      return exercise.mode === "nativeToTarget";
    case "wordBank":
      return exercise.direction === "nativeToTarget";
    case "typeAnswer":
      return exercise.mode === "produceTarget";
  }
}
