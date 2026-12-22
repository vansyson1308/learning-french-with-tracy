/**
 * Pure session state-machine. Owns queue mechanics, retry insertion, status,
 * answers, first-attempt results, attempt counts and completion — with zero
 * React/store/side-effect knowledge, so every rule is unit-testable.
 *
 * Grading happens here (via the pure grading module); effects — sound,
 * haptics, evidence submission, persistence, navigation — live in the
 * controller, keyed off state transitions.
 */

import { checkAnswer, isInteractionAnswer, isWrittenAnswer, productionWritingEvaluation, readingOnlyAnswer, type Answer } from "../grading";
import { formShare, messagePoints } from "../writing/message-points";
import type { Exercise } from "../types";

import type { ExerciseStep, SessionKind, SessionStep } from "./types";

export type StepStatus = "idle" | "correct" | "wrong";

export type SessionMachineState = {
  /** Stable for the whole session; set once by "start". */
  sessionId: string;
  /** The session's course (grading uses its language rules); "" in bare tests. */
  courseId: string;
  /** Wrong-answer policy (§55): "none" = scored assessment, no re-queue. */
  retryPolicy: "untilCorrect" | "none";
  /** The frozen plan — never changes after start. */
  steps: SessionStep[];
  /** Active queue: plan order plus retries appended at the end. */
  queue: SessionStep[];
  index: number;
  status: StepStatus;
  answer: Answer;
  /** Steps completed (teach continues + correct exercise checks, retries included). */
  completedCount: number;
  /** stepId → times answered wrong (drives perfect + retry bookkeeping). */
  wrongCounts: Record<string, number>;
  /** stepId → attempts made so far (0 before the first check). */
  attempts: Record<string, number>;
  /** stepId → correctness of the FIRST attempt only (exercise steps). */
  firstResults: Record<string, boolean>;
  /** stepId → rubric credit 0..1 of the FIRST attempt, for exam message parts only (QC 2026-10-29 §1.5). */
  firstCredits?: Record<string, number>;
  /**
   * P4b: stepId → accepted only through the reading notation (ja kana / zh
   * pinyin for a target-script key). Practice: such a step has no entry in
   * firstResults, so scored surfaces see no evidence for it. Absent when no
   * step was answered that way (every Latin-script session).
   */
  readingOnly?: Record<string, true>;
  /**
   * stepId → explicitly skipped via "I don't know" (§117). Distinct from a
   * wrong answer: counted once as a gap, never as a failure — skipped steps
   * appear in neither firstResults nor wrongCounts.
   */
  skipped: Record<string, boolean>;
  /** The skipped steps where the learner pressed "I don't know" — not a device that could not play or record. */
  declaredUnknown?: Record<string, true>;
  finished: boolean;
};

export type SessionAction =
  | {
      type: "start";
      sessionId: string;
      steps: SessionStep[];
      retryPolicy?: "untilCorrect" | "none";
      courseId?: string;
    }
  | { type: "answer"; value: Answer }
  | { type: "check" }
  | { type: "skip"; declaredUnknown?: true }
  | { type: "matchComplete"; wrongAttempts: number }
  | { type: "teachContinue" }
  /** `repair` (P5e): the sentence to write again before anything else; taken after a wrong answer only. */
  | { type: "continue"; repair?: ExerciseStep }
  | { type: "undoCurrent" };

export function emptySessionState(): SessionMachineState {
  return {
    sessionId: "",
    courseId: "",
    retryPolicy: "untilCorrect",
    steps: [],
    queue: [],
    index: 0,
    status: "idle",
    answer: null,
    completedCount: 0,
    wrongCounts: {},
    attempts: {},
    firstResults: {},
    skipped: {},
    finished: false,
  };
}

export function currentStep(state: SessionMachineState): SessionStep | undefined {
  return state.queue[state.index];
}

export function isPerfect(state: SessionMachineState): boolean {
  return Object.keys(state.wrongCounts).length === 0;
}

/** First-attempt accuracy over exercise steps that were actually attempted. */
export function firstAttemptAccuracy(state: SessionMachineState): number | null {
  const results = Object.values(state.firstResults);
  if (results.length === 0) return null;
  return results.filter(Boolean).length / results.length;
}

/** Progress toward completion in [0, 1]; retries don't shrink it. */
export function sessionProgress(state: SessionMachineState): number {
  if (state.steps.length === 0) return 0;
  return Math.min(1, state.completedCount / state.steps.length);
}

/** Exercise types whose administration depends on working device hardware
 *  (speaker or microphone) rather than on the learner's knowledge. */
const DEVICE_DEPENDENT_TYPES: ReadonlySet<Exercise["type"]> = new Set([
  "listeningComprehension",
  "dictation",
  "speakRepetition",
  "speakProduction",
  "interactionScenario",
]);

/**
 * The skip gate (§117; P7 §69-70/§104; P8 §24; P9 §36): "I don't know" is
 * placement-wide, and device-dependent steps are skippable EVERYWHERE — a
 * learner without audio or a working microphone continues without penalty;
 * in scored sessions the skipped item yields insufficient evidence, never
 * a failure. Every other step outside placement must be answered.
 */
export function skipAllowed(kind: SessionKind, exerciseType: Exercise["type"]): boolean {
  return kind === "placement" || DEVICE_DEPENDENT_TYPES.has(exerciseType);
}

/** P5e: after this many wrong tries at one repair the session goes on; the rule stays open and comes back another day. */
export const REPAIR_TRIES = 3;

function advance(state: SessionMachineState, requeueCurrent: boolean, next?: SessionStep): SessionMachineState {
  const step = state.queue[state.index];
  const index = state.index + 1;
  const queue = [...state.queue.slice(0, index), ...(next ? [next] : []), ...state.queue.slice(index), ...(requeueCurrent && step ? [step] : [])];
  return {
    ...state,
    queue,
    index,
    status: "idle",
    answer: null,
    finished: index >= queue.length && state.queue.length > 0,
  };
}

/** P5k: the share of an exam conversation's scored turns answered at the first try; null when the run gives no evidence. */
function turnCredit(answer: Answer): number | null {
  if (!isInteractionAnswer(answer) || answer.technicallyIncomplete || answer.scoredTurns === 0) return null;
  return answer.matchedFirstTry / answer.scoredTurns;
}

/**
 * Rubric credit of an exam message (or a form marked per field, P5k) as a share of its points, or null when it is no evidence.
 * Scored per slot on the production view (P4b): a slot realized only through the reading notation earns nothing.
 */
function writingCredit(step: ExerciseStep, answer: Answer, courseId: string | undefined): number | null {
  if (!step.writingPoints || !courseId || (step.exercise.type !== "guidedWriting" && step.exercise.type !== "simpleForm")) return null;
  const evaluation = productionWritingEvaluation(step.exercise, answer, courseId);
  if (evaluation && "fieldSlotIds" in step.writingPoints) return formShare(evaluation, step.writingPoints);
  const points = evaluation && "pointSlotIds" in step.writingPoints ? messagePoints(evaluation, step.writingPoints, isWrittenAnswer(answer) && answer.kind === "text" ? answer.text : undefined) : null;
  return points === null ? null : points.points / points.maxPoints;
}

export function sessionReducer(
  state: SessionMachineState,
  action: SessionAction
): SessionMachineState {
  switch (action.type) {
    case "start":
      return {
        ...emptySessionState(),
        sessionId: action.sessionId,
        courseId: action.courseId ?? "",
        retryPolicy: action.retryPolicy ?? "untilCorrect",
        steps: action.steps,
        queue: action.steps,
        finished: false,
      };

    case "answer": {
      const step = currentStep(state);
      if (!step || step.type !== "exercise" || state.status !== "idle") return state;
      return { ...state, answer: action.value };
    }

    case "check": {
      const step = currentStep(state);
      if (!step || step.type !== "exercise" || state.status !== "idle") return state;
      const correct = checkAnswer(step.exercise, state.answer, state.courseId);
      const attempt = state.attempts[step.stepId] ?? 0;
      // P5e: a repair is not in the plan: no first result, no progress, no mistake.
      if (step.rule?.kind === "repair") {
        return { ...state, status: correct ? "correct" : "wrong", attempts: { ...state.attempts, [step.stepId]: attempt + 1 } };
      }
      // P4b: a reading-notation answer (kana / pinyin for a target-script key)
      // is accepted as practice but yields no first-attempt evidence.
      const readingOnly = correct && readingOnlyAnswer(step.exercise, state.answer, state.courseId);
      const firstResults =
        attempt === 0 && !readingOnly
          ? { ...state.firstResults, [step.stepId]: correct }
          : state.firstResults;
      const credit = attempt > 0 || readingOnly ? null : step.writingPoints ? writingCredit(step, state.answer, state.courseId) : step.pointsPerTurn ? turnCredit(state.answer) : null;
      return {
        ...state,
        ...(credit !== null ? { firstCredits: { ...(state.firstCredits ?? {}), [step.stepId]: credit } } : {}),
        ...(readingOnly ? { readingOnly: { ...(state.readingOnly ?? {}), [step.stepId]: true } } : {}),
        status: correct ? "correct" : "wrong",
        attempts: { ...state.attempts, [step.stepId]: attempt + 1 },
        firstResults,
        completedCount: correct ? state.completedCount + 1 : state.completedCount,
        wrongCounts: correct
          ? state.wrongCounts
          : {
              ...state.wrongCounts,
              [step.stepId]: (state.wrongCounts[step.stepId] ?? 0) + 1,
            },
      };
    }

    case "skip": {
      // "I don't know" (§117): declares the item unknown BEFORE checking.
      // Counted once as a gap by the placement engine — never marked wrong,
      // never re-queued, never punished twice. Advances immediately.
      const step = currentStep(state);
      if (!step || step.type !== "exercise" || state.status !== "idle") return state;
      const attempt = state.attempts[step.stepId] ?? 0;
      if (attempt > 0) return state; // only a first encounter can be declared unknown
      return advance(
        {
          ...state,
          attempts: { ...state.attempts, [step.stepId]: attempt + 1 },
          skipped: { ...state.skipped, [step.stepId]: true },
          ...(action.declaredUnknown ? { declaredUnknown: { ...state.declaredUnknown, [step.stepId]: true as const } } : {}),
          completedCount: state.completedCount + 1,
        },
        false
      );
    }

    case "matchComplete": {
      const step = currentStep(state);
      if (!step || step.type !== "exercise" || state.status !== "idle") return state;
      const wrong = action.wrongAttempts > 0;
      const attempt = state.attempts[step.stepId] ?? 0;
      const next: SessionMachineState = {
        ...state,
        attempts: { ...state.attempts, [step.stepId]: attempt + 1 },
        firstResults:
          attempt === 0
            ? { ...state.firstResults, [step.stepId]: !wrong }
            : state.firstResults,
        completedCount: wrong ? state.completedCount : state.completedCount + 1,
        wrongCounts: wrong
          ? {
              ...state.wrongCounts,
              [step.stepId]: (state.wrongCounts[step.stepId] ?? 0) + 1,
            }
          : state.wrongCounts,
      };
      // Match auto-advances (no feedback footer): wrong plays re-queue —
      // unless the session is a scored assessment (§55).
      const requeueMatch = wrong && state.retryPolicy !== "none";
      return advance(
        requeueMatch || !wrong
          ? next
          : { ...next, completedCount: next.completedCount + 1 },
        requeueMatch
      );
    }

    case "teachContinue": {
      // Acknowledge-only steps: teach cards, concept steps and guesses (P5h) share the
      // same mechanics — advance on Continue, count toward progress, no
      // grading and no retry semantics.
      const step = currentStep(state);
      if (!step || step.type === "exercise") return state;
      return advance({ ...state, completedCount: state.completedCount + 1 }, false);
    }

    case "continue": {
      const step = currentStep(state);
      if (!step || step.type !== "exercise" || state.status === "idle") return state;
      if (step.rule?.kind === "repair") {
        const again = state.status === "wrong" && (state.attempts[step.stepId] ?? 0) < REPAIR_TRIES;
        return advance(state, false, again ? step : undefined);
      }
      const requeue = state.status === "wrong" && state.retryPolicy !== "none";
      // Without a retry, a wrong step is still DONE — progress must reach 1.
      const completedCount =
        state.status === "wrong" && !requeue
          ? state.completedCount + 1
          : state.completedCount;
      return advance({ ...state, completedCount }, requeue, requeue ? action.repair : undefined);
    }

    case "undoCurrent": {
      // Reverts the just-answered check so the learner can retry cleanly.
      // The store-side scheduler/log rollback is the controller's job; this
      // only rewinds session bookkeeping for the CURRENT answered step.
      const step = currentStep(state);
      if (!step || step.type !== "exercise" || state.status === "idle") return state;
      const attempt = state.attempts[step.stepId] ?? 1;
      const wasFirst = attempt === 1;
      const wrongCounts = { ...state.wrongCounts };
      if (state.status === "wrong") {
        const count = (wrongCounts[step.stepId] ?? 1) - 1;
        if (count <= 0) delete wrongCounts[step.stepId];
        else wrongCounts[step.stepId] = count;
      }
      const firstResults = { ...state.firstResults };
      if (wasFirst) delete firstResults[step.stepId];
      return {
        ...state,
        status: "idle",
        answer: null,
        attempts: { ...state.attempts, [step.stepId]: Math.max(0, attempt - 1) },
        firstResults,
        completedCount:
          state.status === "correct"
            ? Math.max(0, state.completedCount - 1)
            : state.completedCount,
        wrongCounts,
      };
    }
  }
}
