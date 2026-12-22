/**
 * Deterministic mock of the AI help (P9 §61): no network, no randomness, never imported by production code. It exists so
 * the contract (structured feedback in, no influence on grading out) can be used in tests without a paid call.
 */
import type { TutorOutcome, TutorProvider, TutorTask } from "./provider";

export class MockTutorProvider implements TutorProvider {
  ask(task: TutorTask): Promise<TutorOutcome> {
    return Promise.resolve({
      ok: true,
      feedback:
        task.kind === "explain"
          ? { kind: "explain", explanation: `${task.rule.title}: ${task.right[0] ?? ""}`, example: null }
          : { kind: "hints", hints: task.missing.map((point) => ({ quote: "", hint: point })) },
    });
  }
}
