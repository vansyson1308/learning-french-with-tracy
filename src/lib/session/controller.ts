/**
 * Session controller (Phase 3): the thin React layer between the pure
 * session reducer and the world. Owns ONLY side effects — sound, haptics,
 * speech, evidence submission, mistakes bookkeeping, completion policy,
 * AppState-aware latency — and delegates every session rule to the reducer.
 */

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { AppState } from "react-native";

import { speakTarget, useSfx } from "../audio";
import { behaviorFor } from "../exercise-registry";
import { evaluateWrittenAnswer, isSpokenAnswer, readingOnlyAnswer } from "../grading";
import { brokenRules, repairStep, type BrokenRule } from "../grammar/practice";
import { ruleOfStep, type GrammarRule } from "../grammar/content";
import { haptics } from "../haptics";
import { serializeCardKey } from "../learning/card-key";
import { useProgress, XP_PER_LESSON } from "../store";

import { buildCheckpointAttempt } from "../assessment/checkpoint";
import { buildCheckEvidence, buildMatchWordEvidence } from "./evidence";
import {
  currentStep,
  emptySessionState,
  isPerfect,
  sessionReducer,
  skipAllowed,
  type SessionMachineState,
} from "./reducer";
import {
  isActiveAppState,
  pauseClock,
  readClockMs,
  resumeClock,
  startClock,
} from "./timing";
import type { SessionDefinition } from "./types";

export function newSessionId(): string {
  return `s-${Date.now().toString(36)}-${Math.floor(Math.random() * 0xffffffff).toString(36)}`;
}

export type SessionController = {
  state: SessionMachineState;
  definition: SessionDefinition;
  /** True right after an answer that mutated the FSRS scheduler. */
  lastMutated: boolean;
  /** Scheduler mutations so far (undo-adjusted) — drives TODAY XP. */
  assessmentsCompleted: number;
  /** P5e: after a wrong answer, the grammar rule to show: the one it broke, or the one the step is about. */
  brokenRule: GrammarRule | null;
  /** The accepted answer that rule was read from, when it is not the one shown as correct. */
  brokenRuleNear: string | null;
  onAnswer: (value: SessionMachineState["answer"]) => void;
  onCheck: () => void;
  /** "I don't know" (§117) — placement only; records a declared gap. */
  onSkip: () => void;
  /** "I don't know" (placement): a skip that is about the learner, not the device. */
  onDeclareUnknown: () => void;
  onContinue: () => void;
  onTeachContinue: () => void;
  onMatchComplete: (wrongAttempts: number) => void;
  onMatchWordResult: (surface: string, correct: boolean) => void;
  onUndo: () => void;
};

export function useSessionController(definition: SessionDefinition): SessionController {
  const progress = useProgress();
  const sfx = useSfx();
  const [state, dispatch] = useReducer(sessionReducer, undefined, emptySessionState);
  const [lastMutated, setLastMutated] = useState(false);
  const [assessmentsCompleted, setAssessmentsCompleted] = useState(0);
  const clockRef = useRef(startClock(0));
  const startedAtRef = useRef(0);
  const finishedRef = useRef(false);

  // One session per definition: identity, plan and timers reset together.
  // The definition is frozen by the route (memo over a state snapshot), so
  // store writes made DURING the session never re-run this.
  useEffect(() => {
    dispatch({
      type: "start",
      courseId: definition.courseId,
      sessionId: newSessionId(),
      steps: definition.steps,
      retryPolicy: definition.retryPolicy ?? "untilCorrect",
    });
    clockRef.current = startClock(Date.now());
    startedAtRef.current = Date.now();
    finishedRef.current = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLastMutated(false);
    setAssessmentsCompleted(0);
  }, [definition]);

  // Active-time latency: background/inactive time never counts (§19).
  useEffect(() => {
    const sub = AppState.addEventListener("change", (next) => {
      clockRef.current = isActiveAppState(next)
        ? resumeClock(clockRef.current, Date.now())
        : pauseClock(clockRef.current, Date.now());
    });
    return () => sub.remove();
  }, []);

  // Completion policy — runs exactly once when the machine finishes.
  const { finished } = state;
  useEffect(() => {
    if (!finished || finishedRef.current || state.steps.length === 0) return;
    finishedRef.current = true;
    if (definition.completion === "lesson") {
      progress.completeLesson(definition.lessonId, isPerfect(state));
    } else if (definition.completion === "practice") {
      progress.recordPracticeSession();
    } else if (definition.completion === "checkpoint") {
      // Assessment record only (§59): zero XP, no streak, no completion.
      if (definition.assessment) {
        progress.recordCheckpointAttempt(
          buildCheckpointAttempt({
            plan: definition.assessment,
            firstResults: state.firstResults,
            startedAt: startedAtRef.current,
            completedAt: Date.now(),
          })
        );
      }
    } else if (definition.completion === "placement" || definition.completion === "exam") {
      // The placement / exam route reads the machine state and stores the
      // result itself; completing here must mutate nothing (§78, P3d).
    } else {
      progress.completeTodaySession(
        Math.min(assessmentsCompleted, XP_PER_LESSON)
      );
    }
    // P1d: one learner-store transaction per completed session (every
    // answered step is already in the crash-safe pending buffer).
    void progress.flushLearner();
    sfx.playFinish();
    haptics.celebrate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  const latencyNow = () => readClockMs(clockRef.current, Date.now());
  const resetClock = () => {
    clockRef.current = startClock(Date.now());
  };

  const onAnswer = useCallback<SessionController["onAnswer"]>((value) => {
    dispatch({ type: "answer", value });
  }, []);

  const onCheck = useCallback(() => {
    const step = currentStep(state);
    if (!step || step.type !== "exercise" || state.status !== "idle") return;
    const behavior = behaviorFor(step.exercise);
    const scored = definition.kind === "checkpoint" || definition.kind === "placement";

    // P9 §17: in SCORED sessions a writing submission the deterministic
    // engine genuinely cannot classify is INSUFFICIENT EVIDENCE — recorded
    // through the skip channel (excluded from every scoring denominator),
    // never as a wrong answer. Learning sessions fall through and show the
    // honest local feedback instead.
    if (
      scored &&
      (step.exercise.type === "guidedWriting" || step.exercise.type === "simpleForm")
    ) {
      const evaluation = evaluateWrittenAnswer(step.exercise, state.answer, definition.courseId);
      if (evaluation?.verdict === "insufficiently_scorable") {
        haptics.tap();
        resetClock();
        dispatch({ type: "skip" });
        return;
      }
    }

    const correct = behavior.check(step.exercise, state.answer, definition.courseId);
    // Minimal feedback (§118) hides the verdict — the sound and haptic must
    // not reveal what the screen deliberately withholds.
    const silentVerdict = definition.feedbackPolicy === "minimal";
    if (correct) {
      if (silentVerdict) {
        haptics.tap();
      } else {
        sfx.playCorrect();
        haptics.success();
      }
      // Scored assessments never touch the mistakes system, either way (§58). A repair (P5e) is written with the
      // answer just seen: the exercise itself still has to be answered.
      if (!scored && step.rule?.kind !== "repair") progress.clearMistake(step.exercise.id);
    } else {
      if (silentVerdict) {
        haptics.tap();
      } else {
        sfx.playIncorrect();
        haptics.error();
      }
      if (definition.trackMistakes && step.rule === undefined) {
        progress.addMistake({
          lessonId: definition.lessonId,
          exerciseId: step.exercise.id,
        });
      }
    }

    const evidence = buildCheckEvidence({
      definition,
      step,
      sessionId: state.sessionId,
      correct,
      attemptIndex: state.attempts[step.stepId] ?? 0,
      latencyMs: Math.max(0, latencyNow()),
      assisted: isSpokenAnswer(state.answer) ? state.answer.assisted : false,
      answer: state.answer,
      readingOnly: correct && readingOnlyAnswer(step.exercise, state.answer, definition.courseId),
    });
    const untaught =
      definition.untaughtWords === true &&
      evidence !== null &&
      !(correct && evidence.attemptIndex === 0) &&
      progress.courses[definition.courseId]?.cards?.[serializeCardKey(evidence.cardKey)] === undefined;
    if (evidence && !untaught) {
      const mutated = progress.submitEvidence(evidence, definition.courseId);
      if (step.trial) progress.joinTrial(step.trial.id, [step.trial.word]);
      setLastMutated(mutated);
      if (mutated) setAssessmentsCompleted((n) => n + 1);
    } else {
      setLastMutated(false);
    }

    if (
      correct &&
      !silentVerdict &&
      step.exercise.type === "select" &&
      step.exercise.mode === "nativeToTarget" &&
      step.exercise.audioTarget
    ) {
      speakTarget(definition.courseId, step.exercise.audioTarget);
    }

    dispatch({ type: "check" });
  }, [state, definition, progress, sfx]);

  const skip = useCallback((declaredUnknown?: true) => {
    // Declared-unknown + device-dependent escapes: the rule itself is the
    // reducer module's pure skipAllowed (§117; P7 §69-70/§104; P8 §24;
    // P9 §36). No learning memory mutates on a skip anywhere.
    const step = currentStep(state);
    if (!step || step.type !== "exercise" || state.status !== "idle") return;
    if (!skipAllowed(definition.kind, step.exercise.type)) return;
    haptics.tap();
    resetClock();
    dispatch({ type: "skip", ...(declaredUnknown ? { declaredUnknown } : {}) });
  }, [state, definition]);
  const onSkip = useCallback(() => skip(), [skip]);
  const onDeclareUnknown = useCallback(() => skip(true), [skip]);

  // P5e: read off the wrong answer once the verdict stands; it changes no verdict, score or card of a word. Scored
  // sessions never look (nothing is explained there), and an undone answer is noted nowhere.
  const broken = useMemo<BrokenRule[]>(() => {
    const step = currentStep(state);
    const learning = definition.retryPolicy !== "none" && definition.feedbackPolicy !== "minimal" && definition.completion !== "exam";
    if (state.status !== "wrong" || !learning || !step || step.type !== "exercise") return [];
    const own = ruleOfStep(definition.courseId, step);
    if (step.rule?.kind === "repair") return own ? [{ rule: own, ref: "", sentence: step.rule.wrong }] : [];
    const found = brokenRules(definition.courseId, step.exercise, state.answer);
    // A sentence about a rule that went wrong in some other way: still that rule's sentence, but nothing to note.
    return found.length > 0 || !own || !step.rule ? found : [{ rule: own, ref: "", sentence: step.rule.wrong }];
  }, [state, definition]);

  const onContinue = useCallback(() => {
    const step = currentStep(state);
    setLastMutated(false);
    resetClock();
    if (!step || step.type !== "exercise") return;
    if (state.status === "correct" && step.rule) progress.ruleFixed(step.rule.id);
    const first = broken[0];
    if (state.status !== "wrong" || !first || step.rule?.kind === "repair") {
      dispatch({ type: "continue" });
      return;
    }
    // Only the rule that was shown and is practised next: another one would stay open without a word about it.
    if (first.ref !== "") progress.noteRules(definition.courseId, [{ rule: first.rule.id, ref: first.ref }]);
    dispatch({ type: "continue", repair: repairStep(definition.courseId, step, state.attempts[step.stepId] ?? 1, first) });
  }, [state, definition, progress, broken]);

  const onTeachContinue = useCallback(() => {
    resetClock();
    dispatch({ type: "teachContinue" });
  }, []);

  const onMatchComplete = useCallback(
    (wrongAttempts: number) => {
      const step = currentStep(state);
      if (!step || step.type !== "exercise") return;
      if (wrongAttempts > 0) {
        sfx.playIncorrect();
        if (definition.trackMistakes) {
          progress.addMistake({
            lessonId: definition.lessonId,
            exerciseId: step.exercise.id,
          });
        }
      } else {
        sfx.playCorrect();
        progress.clearMistake(step.exercise.id);
      }
      resetClock();
      dispatch({ type: "matchComplete", wrongAttempts });
    },
    [state, definition, progress, sfx]
  );

  const onMatchWordResult = useCallback(
    (surface: string, correct: boolean) => {
      const step = currentStep(state);
      if (!step || step.type !== "exercise") return;
      progress.submitEvidence(
        buildMatchWordEvidence({
          definition,
          step,
          sessionId: state.sessionId,
          surface,
          correct,
          attemptIndex: state.attempts[step.stepId] ?? 0,
          latencyMs: Math.max(0, latencyNow()),
        })
      );
    },
    [state, definition, progress]
  );

  const onUndo = useCallback(() => {
    if (!definition.allowUndo || !lastMutated) return;
    if (!progress.undoLastReview(definition.courseId)) return;
    setLastMutated(false);
    setAssessmentsCompleted((n) => Math.max(0, n - 1));
    resetClock();
    dispatch({ type: "undoCurrent" });
  }, [definition, lastMutated, progress]);

  return {
    state,
    definition,
    lastMutated,
    assessmentsCompleted,
    brokenRule: broken[0]?.rule ?? null,
    brokenRuleNear: broken[0]?.near ?? null,
    onAnswer,
    onCheck,
    onSkip,
    onDeclareUnknown,
    onContinue,
    onTeachContinue,
    onMatchComplete,
    onMatchWordResult,
    onUndo,
  };
}
