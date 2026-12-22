/**
 * The OPTIONAL AI-help seam (P9 §50-§61, P5f): what a task holds and what may come back.
 *
 *  - Default: the build has no AI help at all (./flag.ts). No setting, no button, no route, no request.
 *  - In a build with the flag, the app holds the key the LEARNER typed for a provider the learner chose, in the phone's
 *    secure store and nowhere else (./vault.ts), and calls that provider directly from the phone. The project has no key
 *    and no server in between, so nobody else sees the text and nobody else can stop a leaked key: the key must be one the
 *    learner can delete at the provider. Until P5f this header said that the app never holds a key; that is still true of
 *    every build without the flag.
 *  - It explains and suggests, it never grades (§56, §69). Grading, assessment, learning, session, exam, trial and ear
 *    code may not import this folder, and this folder may not import them (src/lib/__tests__/tutor-seam.test.ts). An
 *    answer lives in the component that asked for it and is gone when the learner moves on.
 *  - A task holds the current exercise and the learner's own words for it: no history, level, name, id or transcript.
 *  - Nothing is sent before the learner turned the help on for one named provider (§59), and then only on a press.
 *  - Tests and CI use the deterministic mock or an injected transport, never a paid call (§61).
 */

/** A mistake the app has already found and named by itself; only the wording is asked for. */
export type ExplainTask = {
  kind: "explain";
  /** Not sent: the app checks the model's example with its own detectors. */
  courseId: string;
  ruleId: string;
  targetLanguage: string;
  explainIn: string;
  rule: { title: string; text: string };
  /** What the learner had to say, when the exercise shows it. */
  meaning: string;
  wrong: string;
  right: string[];
};

/** Advice on a text of the learner's own. `missing` is what the app's rubric did not find. */
export type HintsTask = {
  kind: "hints";
  targetLanguage: string;
  explainIn: string;
  instruction: string;
  missing: string[];
  text: string;
};

export type TutorTask = ExplainTask | HintsTask;

/** Display-only. Never a score, never a verdict. */
export type Explanation = { kind: "explain"; explanation: string; example: { wrong: string; right: string } | null };
export type Hints = { kind: "hints"; hints: { quote: string; hint: string }[] };
export type TutorFeedback = Explanation | Hints;

/** Why there is no answer. A provider's own words and the key are never part of it. */
export type TutorFailure = "off" | "tooLong" | "busy" | "stopped" | "offline" | "timeout" | "refusedKey" | "quota" | "badModel" | "provider" | "unusable";
export type TutorOutcome = { ok: true; feedback: TutorFeedback } | { ok: false; reason: TutorFailure };

export interface TutorProvider {
  /** Never throws: whatever goes wrong is a reason. */
  ask(task: TutorTask, signal?: AbortSignal): Promise<TutorOutcome>;
}
