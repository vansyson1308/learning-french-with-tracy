/**
 * Session model (Phase 3). One session architecture powers PATH lessons,
 * replays, SRS review, mistakes review, and TODAY — the definition makes
 * policies explicit instead of encoding them in magic route strings.
 */

import type { WritingPointsSpec } from "../writing/message-points";
import type { PredictQuestion } from "../bridge/predict";
import type { EligibleWord, TrialId } from "../trial/trial";
import type { Skill } from "../learning/card-key";
import type { EvidenceSource, SrsRole } from "../learning/evidence";
import type { Exercise, Word } from "../types";

export type SessionKind =
  | "path"
  | "replay"
  | "review"
  | "mistakes"
  | "today"
  | "checkpoint"
  | "placement"
  /** P5b: the word check after a graded story (completion "practice"). */
  | "story";

/** TODAY session phases (informational on steps; drives summary grouping). */
export type TodayPhase = "warmup" | "new" | "mixed" | "finale";

/**
 * Explicit evidence plan attached by the session source/planner. Generated
 * steps (review/TODAY) carry their target here — they never fake authored
 * pack metadata. Authored PATH steps may omit it; the evidence layer then
 * derives eligibility from the exercise's compiler-emitted gradeTargets.
 */
export type StepEvidencePlan = {
  /** Stable item id (French) or raw surface (legacy courses). */
  itemId: string;
  /** Planner-designated role for the FIRST attempt at this step. */
  srsRole: SrsRole;
  /** Card skill dimension; omitted means "recognize" (pre-Phase-7 shape). */
  skill?: Skill;
};

/**
 * P5e: this step is about a grammar rule. "repair" = written again right after the correction (no evidence, no
 * progress, not part of the plan); "block" = sentences of one rule in a row; "mixed" = several rules together, so the
 * screen does not name the rule before the answer.
 */
export type RuleStep = {
  id: string;
  /** The wrong sentence shown above the task. */
  wrong: string;
  kind: "repair" | "block" | "mixed";
  /** The first mixed step of a session: one line says why mixing feels harder. */
  first?: true;
};

export type ExerciseStep = {
  type: "exercise";
  /** Unique within the session; retry re-queues the same stepId. */
  stepId: string;
  exercise: Exercise;
  evidence?: StepEvidencePlan;
  phase?: TodayPhase;
  /** Exam listening parts (QC 2026-10-29 §1.4): plays allowed, overriding the clip's scored policy. */
  maxPlays?: number;
  /** P5i: the word the learner took this one for; both are shown side by side after the answer. */
  contrastWith?: string;
  /** P5j: this word joins the learner's running trial when the step is answered. */
  trial?: { id: TrialId; word: EligibleWord };
  /** A track above its course's level: words the course has not taught, to tap for their meaning (QC 2026-11-01 §2.5). */
  glossary?: { surface: string; gloss: string }[];
  /** P5k: show the glossary only once the item is answered. */
  glossaryAfterAnswer?: true;
  /** Exam message parts (QC 2026-10-29 §1.5): score the first answer in points with this rubric spec. */
  writingPoints?: WritingPointsSpec;
  /** P5k: an exam conversation scored by the share of its turns answered at the first try. */
  pointsPerTurn?: true;
  rule?: RuleStep;
};

export type TeachStep = {
  type: "teach";
  stepId: string;
  itemId: string;
  word: Word;
  phase?: TodayPhase;
};

/**
 * Continue-only pedagogy step (Phase 5B): renders an authored concept and
 * advances on acknowledge. Never grades, never emits evidence, never
 * touches FSRS/wordStats/XP — structurally identical to a teach step in
 * the machine, with content resolved from the compiled concepts artifact.
 */
export type ConceptStep = {
  type: "concept";
  stepId: string;
  conceptId: string;
  phase?: TodayPhase;
};

/**
 * P5h: a guess before a word is taught, from Hán-Việt or English. Like a teach step to the machine: no grading, no
 * evidence, no XP; the screen shows the answer after the guess and only then lets the learner go on.
 */
export type PredictStep = {
  type: "predict";
  stepId: string;
  itemId: string;
  question: PredictQuestion;
  phase?: TodayPhase;
};

export type SessionStep = ExerciseStep | TeachStep | ConceptStep | PredictStep;

/**
 * What finishing the session does:
 *  - "lesson":     completeLesson(lessonId, perfect) — XP, unlock, streak
 *  - "practice":   recordPracticeSession() — activity only
 *  - "today":      completeTodaySession(...) — activity + bounded TODAY XP
 *  - "checkpoint": recordCheckpointAttempt(...) — assessment record ONLY:
 *                  no XP, no streak, no lesson completion (§59)
 *  - "placement":  the placement route stores the result — no XP, no
 *                  learning-memory mutation of any kind (§78)
 *  - "exam":       the exam route (P3d) records the attempt itself — no XP,
 *                  no FSRS, no CEFR objective state
 */
export type CompletionPolicy =
  | "lesson"
  | "practice"
  | "today"
  | "checkpoint"
  | "placement"
  | "exam";

/**
 * Scored-assessment plan attached to checkpoint/placement definitions: the
 * step→objective map the completion scorer needs (§52-53). Steps in scored
 * sessions are exercises only — no teach/concept steps (§108).
 */
export type SessionAssessmentPlan = {
  checkpointId: string;
  checkpointVersion: number;
  /** Which parallel form this sitting administers (P9 §38-§39). */
  formId: string;
  formVersion: number;
  criteria: { minItemsPerObjective: number; demonstratedShare: number };
  /** stepId → objective ids the item assesses. */
  itemObjectives: Record<string, string[]>;
};

export type SessionDefinition = {
  kind: SessionKind;
  courseId: string;
  /** Real lesson id for PATH; sentinel ("srs"/"mistakes"/"today") otherwise. */
  lessonId: string;
  steps: SessionStep[];
  completion: CompletionPolicy;
  evidenceSource: EvidenceSource;
  /** PATH lessons record/clear mistakes; practice surfaces do not add new ones. */
  trackMistakes: boolean;
  /** French review surfaces offer undo after a scheduler mutation. */
  allowUndo: boolean;
  /**
   * Wrong-answer policy (§55, §105): "untilCorrect" (default when absent —
   * every pre-Phase-6 session) re-queues wrong steps; "none" records the
   * first attempt and moves on — scored assessments never drill.
   */
  retryPolicy?: "untilCorrect" | "none";
  /**
   * Answer-feedback depth (§118): "full" (default when absent) shows the
   * correct answer and post-answer teaching; "minimal" acknowledges that the
   * answer was recorded without revealing it — a diagnostic must not teach
   * mid-test or leak answers into a retake.
   */
  feedbackPolicy?: "full" | "minimal";
  /**
   * P5h: a check of words that were never taught. Only a right first answer gives such a word its card; after a wrong
   * one it stays new and is taught like any other, with its example and note.
   */
  untaughtWords?: boolean;
  /**
   * Present for checkpoint sessions (§104): the step→objective scoring plan.
   * Placement sessions resolve scoring from the compiled placement plan in
   * the route instead, so they carry no per-session plan here.
   */
  assessment?: SessionAssessmentPlan;
};
