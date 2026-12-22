import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import {
  capCheckpointAttempts,
  emptyAssessmentState,
  type CheckpointAttempt,
  type PersistedAssessmentState,
  type PlacementResult,
} from "./assessment/types";
import { forgetOtherCourses } from "./bridge/other-courses";
import { normalizeGrammar, noteFixed, noteHits, RULE_FIRST_DAYS, wantsCard, type GrammarProgress, type NewHit } from "./grammar/progress";
import { defaultCourseId, hasCapability } from "./course-profile";
import { dayString, localWeek } from "./dates";
import { isRuleItemId, parseCardKey, serializeCardKey } from "./learning/card-key";
import { DAILY_NEW_WORDS_DEFAULT, normalizeDailyNewWords } from "./learning/daily-words-setting";
import { KEEP_WARM_DEFAULT } from "./learning/keep-warm-setting";
import { FSRS_W } from "./learning/fsrs-defaults";
import { cardHistories, type FitResult } from "./learning/fsrs-fit";
import { isMemoryFit, memoryFitOf, replan, runFit, type MemoryFit, type MemoryFits } from "./learning/memory-fit";
import { reviewOwnWord } from "./own-text/library";
import { isOwnWordId } from "./own-text/own-words";
import { appendEncounters, STORY_RECALL_DEFAULT, type Encounter } from "./stories/encounters";
import type { PrimerPassedRecord } from "./learning/primer-progress";
import type { ReadingAidSettings } from "./learning/reading-aid";
import { applyEvidence } from "./learning/engine";
import type { ReviewEvidence } from "./learning/evidence";
import { msg, type Message } from "./i18n/message";
import { fsrsScheduler } from "./learning/fsrs-adapter";
import { lastMutationIndex, type ReviewLogEntry } from "./learning/review-log";
import type { FsrsCardState } from "./learning/scheduler";
import {
  bootstrapLearner,
  flushLearnerWrites,
  loadWholeLearner,
  loadCourseLearnerSlice,
  mergeCourseSlice,
  recordLearnerDelta,
  writeLearnerSafetyCopy,
} from "./persistence/learner";
import { logRefOf, targetCodeOfCourse } from "./persistence/learner-types";
import {
  migrateProgress,
  PERSIST_VERSION,
  type UiLanguagePreference,
} from "./persistence/migrations";
import { isDue, reviewWord, type SrsEntry } from "./srs";
import { streakAfterToday, streakStatus } from "./streak";
import { EAR_DEFAULT, normalizeEar, recordDiagnosis, recordProbe, recordSession, type EarState, type ProbeKind } from "./ear/progress";
import type { TrainingState } from "./ear/training";
import type { EarContrast } from "./ear/types";
import { answerIn, joinIn, normalizeTrials, runningTrial, startIn, stopIn, takeBackIn, type EligibleWord, type TrialId, type Trials } from "./trial/trial";

export const XP_PER_LESSON = 15;
export const XP_PERFECT_BONUS = 5;
export const DAILY_GOAL_OPTIONS = [10, 20, 30, 50] as const;
export const DEFAULT_DAILY_GOAL = 20;
/**
 * Course preselected at onboarding and used as the initial active course:
 * the compiler's `defaultCourseId` (the most complete course — French today;
 * P0 replaced the inherited Spanish default). The v0 flat-legacy migration
 * keeps its own `LEGACY_FLAT_COURSE_ID` in persistence/migrations.ts.
 */
export const DEFAULT_COURSE = defaultCourseId();
/** The AsyncStorage key. Never renamed — schema changes bump PERSIST_VERSION. */
export const PROGRESS_STORAGE_KEY = "progress-v2";
/** Days of per-day history kept for the streak calendar and quests. */
const DAY_HISTORY_LIMIT = 70;

export type ThemePreference = "system" | "light" | "dark";
export type WordStat = { correct: number; wrong: number; lastSeen: number };
export type MistakeRef = { lessonId: string; exerciseId: string };
export type DayActivity = {
  xp: number;
  lessons: number;
  perfect: number;
  /** Practice/review sessions and lesson replays (added in v1). */
  sessions?: number;
};

export type CourseProgress = {
  xp: number;
  completedLessons: Record<string, true>;
  mistakes: MistakeRef[];
  wordStats: Record<string, WordStat>;
  /** Legacy scheduler state — courses without the fsrs capability (from v2). */
  srs?: Record<string, SrsEntry>;
  /**
   * FSRS cards keyed by serialized CardKey — fsrs courses (from v2). In
   * MEMORY only since v4: persisted by the learner store (SQLite/JSON),
   * loaded per course on hydration / course switch, never serialised into
   * the AsyncStorage blob.
   */
  cards?: Record<string, FsrsCardState>;
  /** One-release rollback copy of the pre-v2 fr srs map. */
  srsLegacy?: Record<string, SrsEntry>;
};

function emptyCourseProgress(): CourseProgress {
  return {
    xp: 0,
    completedLessons: {},
    mistakes: [],
    wordStats: {},
    srs: {},
  };
}

type ProgressState = {
  activeCourseId: string;
  streak: number;
  lastActiveDay: string | null;
  dailyGoal: number;
  dailyXp: number;
  dailyXpDay: string | null;
  onboardingDone: boolean;
  /** "system" follows the device's light/dark setting. */
  themePreference: ThemePreference;
  /** UI language (v4; P2a renders it): "system" follows the device locale. */
  uiLanguage: UiLanguagePreference;
  /** P3e: new words a day from the course syllabus (0–15, default 5). */
  dailyNewWords: number;
  /** P4a (v7): per-course "show reading aid" switch; absent key = on. */
  readingAid: ReadingAidSettings;
  /** P4c (v9): courses whose script primer checkpoint the learner passed; absent key = not passed. */
  primerPassed: PrimerPassedRecord;
  /** P5h (v11): Today offers a few reviews of the other language. */
  keepWarm: boolean;
  /** P5a (v12): the review schedule fitted to the learner, per TARGET language; absent key = the default schedule. */
  memoryFits: MemoryFits;
  /** P5i (v13): words met in stories, latest last; exposure, never the review log (stories/encounters.ts). */
  encounters: Encounter[];
  /** P5i (v13): a story may stop to ask for a due word. */
  storyRecall: boolean;
  /** P5j (v15): trials of two ways of teaching on the learner's own words; none runs until they start one. */
  trials: Trials;
  /** P5g (v17): what the ear lab keeps: counts and days per contrast. Nothing else in this store reads it. */
  ear: EarState;
  /** P5e (v16): grammar rules the learner broke, per rule id; no answer is kept (grammar/progress.ts). */
  grammar: GrammarProgress;
  courses: Record<string, CourseProgress>;
  /** Per-day activity across courses, for the streak calendar and quests. */
  activeDays: Record<string, DayActivity>;
  /**
   * Append-only evidence log (v2) — in MEMORY only since v4 (the learner
   * store keeps the full history; memory holds each loaded course's recent
   * window plus this session's entries), ring-capped at REVIEW_LOG_CAP.
   */
  reviewLog: ReviewLogEntry[];
  /** Per-course learner assessment state (checkpoints + placement, v4). */
  /** Assessment per TARGET language (v5, D-4): `fr-en` and `fr-vi` share one French record. */
  assessmentByTarget: Record<string, PersistedAssessmentState>;
  /**
   * When the learner acknowledged the network-backed speech recognition
   * disclosure (P9 §7); null/absent = not yet shown-and-acknowledged.
   * Additive optional field — no persist-version bump, backups pass it
   * through, and older states hydrate without it.
   */
  speechNoticeAckAt?: number | null;
  /** True once the learner store has loaded the active course (never persisted). */
  learnerReady: boolean;

  /** Acknowledge the §7 network-recognition disclosure (once, persisted). */
  acknowledgeSpeechNotice: () => void;
  /**
   * Records a completed checkpoint attempt (§60) for the active course.
   * Assessment record ONLY: no XP, no streak, no lesson completion, no
   * FSRS/wordStats writes (§59). Retention: most recent attempts per
   * checkpoint, capped; the latest is never dropped (§164).
   */
  recordCheckpointAttempt: (attempt: CheckpointAttempt) => void;
  /**
   * Store a completed placement diagnostic (§78-83) for the active course:
   * the result plus the floor the learner ACCEPTED (their recommendation,
   * or 0 for "start from the beginning"). Mutates assessment state only —
   * no completedLessons, no XP, no streak, no learning memory of any kind.
   */
  setPlacementResult: (result: PlacementResult, acceptedFloorIndex: number) => void;
  /** Clear the active course's placement floor (§86). The result record is kept as history. */
  resetPlacement: () => void;

  course: () => CourseProgress;
  completeLesson: (lessonId: string, perfect: boolean) => void;
  /** Mistake/review practice: counts as activity, never as lesson completion. */
  recordPracticeSession: () => void;
  /**
   * TODAY completion (§58-61): counts as daily activity and streak, adds
   * bounded XP (1 per completed designated assessment, capped at
   * XP_PER_LESSON) to course + daily XP — never writes completedLessons,
   * never counts as a lesson or a perfect lesson.
   */
  completeTodaySession: (assessmentXp: number) => void;
  addMistake: (mistake: MistakeRef) => void;
  clearMistake: (exerciseId: string) => void;
  recordWord: (target: string, correct: boolean) => void;
  reviewSrsWord: (target: string, correct: boolean) => void;
  /**
   * The single evidence path for all courses: fsrs courses → evidence gate
   * → FSRS; every other course → exact legacy recordWord/reviewSrsWord
   * translation. `courseId` is the SESSION's course (definition.courseId)
   * and must equal the active course — evidence never crosses courses.
   * Returns true when the FSRS scheduler was mutated (enables undo).
   */
  submitEvidence: (ev: ReviewEvidence, courseId?: string) => boolean;
  /** Reverts the course's most recent scheduler mutation (card + log entry). */
  undoLastReview: (courseId: string) => boolean;
  setActiveCourse: (courseId: string) => void;
  setThemePreference: (preference: ThemePreference) => void;
  setUiLanguage: (language: UiLanguagePreference) => void;
  /** P3e: 0–15 new syllabus words a day in TODAY (clamped). */
  setDailyNewWords: (n: number) => void;
  /** P4a: turn the reading aid (romanization) on or off for one course. */
  setReadingAid: (courseId: string, on: boolean) => void;
  /**
   * P4c: record that the learner passed the script primer checkpoint of a
   * course. Nothing else moves — no XP, no streak, no lesson, no scheduler
   * evidence; only a pass is ever stored.
   */
  markPrimerPassed: (courseId: string) => void;
  setKeepWarm: (on: boolean) => void;
  setStoryRecall: (on: boolean) => void;
  /** P5j. Only ever called from the trial screen; starting one ends the one that runs. */
  startTrial: (id: TrialId) => void;
  stopTrial: (id: TrialId) => void;
  /** After a trial found the ordinary way better: use it for every word from now on, or go back. */
  setOrdinaryFromNow: (id: TrialId, on: boolean) => void;
  joinTrial: (id: TrialId, words: readonly EligibleWord[]) => void;
  /**
   * P5e: rules a wrong answer broke. The second different sentence gives a rule its review card, first due tomorrow; a
   * card that exists is left alone, because a mistake inside another exercise is no review of the rule.
   */
  noteRules: (courseId: string, hits: readonly NewHit[]) => void;
  /** P5e: the learner typed or built a right sentence with the rule. */
  ruleFixed: (rule: string) => void;
  /** P5c: remove the encounters of a text the learner deletes. */
  forgetEncounters: (story: string) => void;
  /** P5g: results of the ear lab. Each is written only when that step is due. */
  recordEarDiagnosis: (id: string, right: number, total: number) => void;
  recordEarProbe: (contrast: EarContrast, kind: ProbeKind, right: number) => void;
  recordEarSession: (id: string, done: Pick<TrainingState, "asked" | "right" | "mode">) => void;
  /** Today shows its suggestion on one day, then not again for a week. */
  markEarSuggested: () => void;
  /** P5i: add to the story encounters. Touches no card and no review log. */
  recordEncounters: (added: readonly Encounter[]) => void;
  /**
   * P5a: fit the schedule of a course's language to the whole stored review history. Only ever called from the Profile
   * screen, and it rejects, changing nothing, when
   * an answer, an undo or a restore came in while it worked. Reviews already planned keep their dates.
   */
  fitMemory: (courseId: string) => Promise<FitResult>;
  /** Back to the default schedule for a course's language; reviews that it would ask sooner move to that day. */
  resetMemoryFit: (courseId: string) => Promise<void>;
  finishOnboarding: (courseId: string, goal: number) => void;
  /** Commit the pending learner-store buffer (one transaction); safe when empty. */
  flushLearner: () => Promise<void>;
  /** Bring a course's cards + recent log into memory (hydration, course switch). */
  loadLearnerCourse: (courseId: string) => Promise<void>;
};

/**
 * The assessment state of a course (empty for a course that never assessed
 * anything). A malformed container — corrupt storage that a migration
 * moved rather than repaired — reads as empty: the UI never dereferences
 * it, and a backup of it still fails the import invariants.
 */
export function assessmentFor(
  state: Pick<ProgressState, "assessmentByTarget">,
  courseId: string
): PersistedAssessmentState {
  const a = state.assessmentByTarget?.[targetCodeOfCourse(courseId)];
  if (
    !a ||
    typeof a !== "object" ||
    !Array.isArray(a.checkpointAttempts) ||
    typeof a.placementFloor !== "number" ||
    !Number.isFinite(a.placementFloor) ||
    a.placementFloor < 0
  ) {
    return emptyAssessmentState();
  }
  return a;
}

const checkedFits = new WeakMap<object, boolean>();

/** The fit in use for a course's language; undefined = the default schedule, also when the stored entry is broken. */
export function memoryFitFor(state: Pick<ProgressState, "memoryFits">, courseId: string): MemoryFit | undefined {
  const fit: unknown = state.memoryFits?.[targetCodeOfCourse(courseId)];
  if (typeof fit !== "object" || fit === null) return undefined;
  if (!checkedFits.has(fit)) checkedFits.set(fit, isMemoryFit(fit));
  return checkedFits.get(fit) ? (fit as MemoryFit) : undefined;
}

export function memoryWeightsFor(state: Pick<ProgressState, "memoryFits">, courseId: string): readonly number[] | undefined {
  return memoryFitFor(state, courseId)?.w;
}

/** Cards of one language written over the ones in memory, wherever they are loaded, and into the learner store. */
function withCards(state: ProgressState, target: string, cards: Record<string, FsrsCardState>): Pick<ProgressState, "courses"> {
  recordLearnerDelta({ cardUpserts: Object.entries(cards).map(([cardKey, card]) => ({ courseId: target, cardKey, card })), logAppends: [], logRemovals: [] });
  return {
    courses: Object.fromEntries(
      Object.entries(state.courses).map(([id, course]) => {
        if (targetCodeOfCourse(id) !== target || !course.cards) return [id, course];
        const held = Object.keys(course.cards).filter((key) => cards[key]);
        return [id, { ...course, cards: { ...course.cards, ...Object.fromEntries(held.map((key) => [key, cards[key]!])) } }];
      })
    ),
  };
}

function bumpDailyXp(state: ProgressState, amount: number, today: string) {
  const dailyXp = state.dailyXpDay === today ? state.dailyXp + amount : amount;
  return { dailyXp, dailyXpDay: today };
}

/** Streak/day fields shared by lesson completion, replays and practice. */
function activityBase(state: ProgressState, now: Date) {
  return { today: dayString(now), streak: streakAfterToday(state, now) };
}

function pruneDays(days: Record<string, DayActivity>) {
  const keys = Object.keys(days).sort();
  if (keys.length <= DAY_HISTORY_LIMIT) return days;
  const keep = new Set(keys.slice(-DAY_HISTORY_LIMIT));
  return Object.fromEntries(Object.entries(days).filter(([k]) => keep.has(k)));
}

function updateCourse(
  state: ProgressState,
  courseId: string,
  fn: (c: CourseProgress) => CourseProgress
): Partial<ProgressState> {
  const prev = state.courses[courseId] ?? emptyCourseProgress();
  return { courses: { ...state.courses, [courseId]: fn(prev) } };
}

function updateAssessment(
  state: ProgressState,
  courseId: string,
  fn: (a: PersistedAssessmentState) => PersistedAssessmentState
): Partial<ProgressState> {
  return {
    assessmentByTarget: {
      ...state.assessmentByTarget,
      [targetCodeOfCourse(courseId)]: fn(assessmentFor(state, courseId)),
    },
  };
}

/**
 * The blob: everything except what the learner store owns (cards, review
 * log) and the runtime-only readiness flag. Unknown forward-compatible
 * fields a newer build may have written survive (they are plain data);
 * functions are dropped by JSON serialisation as before.
 */
function partializeForPersist(state: ProgressState) {
  const { reviewLog: _log, learnerReady: _ready, courses, ...rest } = state;
  return { ...rest, courses: withoutLearnerData(courses) };
}

/** Strip the learner-owned fields from memory once the store holds them. */
function withoutLearnerData(courses: Record<string, CourseProgress>): Record<string, CourseProgress> {
  const out: Record<string, CourseProgress> = {};
  for (const [courseId, course] of Object.entries(courses)) {
    const { cards: _cards, ...rest } = course;
    out[courseId] = rest;
  }
  return out;
}

/** P5j: the trials just before the answer that ended one, so that undoing that answer brings the trial back. Not stored. */
let beforeTrialEnd: { at: number; trials: Trials } | null = null;

export const useProgress = create<ProgressState>()(
  persist(
    (set, get) => ({
      activeCourseId: DEFAULT_COURSE,
      streak: 0,
      lastActiveDay: null,
      dailyGoal: DEFAULT_DAILY_GOAL,
      dailyXp: 0,
      dailyXpDay: null,
      onboardingDone: false,
      themePreference: "system",
      uiLanguage: "system",
      dailyNewWords: DAILY_NEW_WORDS_DEFAULT,
      readingAid: {},
      primerPassed: {},
      keepWarm: KEEP_WARM_DEFAULT,
      memoryFits: {},
      encounters: [],
      storyRecall: STORY_RECALL_DEFAULT,
      trials: {},
      ear: EAR_DEFAULT,
      grammar: {},
      courses: {},
      activeDays: {},
      reviewLog: [],
      assessmentByTarget: {},
      speechNoticeAckAt: null,
      learnerReady: false,

      acknowledgeSpeechNotice: () => set({ speechNoticeAckAt: Date.now() }),

      course: () => get().courses[get().activeCourseId] ?? emptyCourseProgress(),

      completeLesson: (lessonId, perfect) =>
        set((state) => {
          const { today, streak } = activityBase(state, new Date());
          const prevDay = state.activeDays[today] ?? {
            xp: 0,
            lessons: 0,
            perfect: 0,
          };
          const alreadyCompleted =
            !!state.courses[state.activeCourseId]?.completedLessons[lessonId];

          if (alreadyCompleted) {
            // Replaying a finished lesson counts as activity, not as a fresh
            // completion — no XP, no lesson count (closes the replay-farming
            // exploit while keeping the streak reachable).
            const activeDays = pruneDays({
              ...state.activeDays,
              [today]: { ...prevDay, sessions: (prevDay.sessions ?? 0) + 1 },
            });
            return { streak, lastActiveDay: today, activeDays };
          }

          const earned = XP_PER_LESSON + (perfect ? XP_PERFECT_BONUS : 0);
          const daily = bumpDailyXp(state, earned, today);
          const activeDays = pruneDays({
            ...state.activeDays,
            [today]: {
              xp: prevDay.xp + earned,
              lessons: prevDay.lessons + 1,
              perfect: prevDay.perfect + (perfect ? 1 : 0),
              sessions: prevDay.sessions ?? 0,
            },
          });
          const courseUpdate = updateCourse(state, state.activeCourseId, (c) => ({
            ...c,
            xp: c.xp + earned,
            completedLessons: { ...c.completedLessons, [lessonId]: true },
          }));
          return { streak, lastActiveDay: today, activeDays, ...daily, ...courseUpdate };
        }),

      recordCheckpointAttempt: (attempt) =>
        set((state) =>
          updateAssessment(state, state.activeCourseId, (a) => ({
            ...a,
            // The course is provenance; the record is the target language's (D-4).
            checkpointAttempts: capCheckpointAttempts([...a.checkpointAttempts, { ...attempt, courseId: state.activeCourseId }]),
          }))
        ),
      setPlacementResult: (result, acceptedFloorIndex) =>
        set((state) =>
          updateAssessment(state, state.activeCourseId, (a) => ({
            ...a,
            placement: { ...result, courseId: state.activeCourseId },
            placementFloor:
              Number.isFinite(acceptedFloorIndex) && acceptedFloorIndex > 0
                ? Math.floor(acceptedFloorIndex)
                : 0,
          }))
        ),
      resetPlacement: () =>
        set((state) =>
          updateAssessment(state, state.activeCourseId, (a) => ({ ...a, placementFloor: 0 }))
        ),
      recordPracticeSession: () =>
        set((state) => {
          const { today, streak } = activityBase(state, new Date());
          const prevDay = state.activeDays[today] ?? {
            xp: 0,
            lessons: 0,
            perfect: 0,
          };
          const activeDays = pruneDays({
            ...state.activeDays,
            [today]: { ...prevDay, sessions: (prevDay.sessions ?? 0) + 1 },
          });
          return { streak, lastActiveDay: today, activeDays };
        }),

      completeTodaySession: (assessmentXp) =>
        set((state) => {
          const { today, streak } = activityBase(state, new Date());
          const prevDay = state.activeDays[today] ?? {
            xp: 0,
            lessons: 0,
            perfect: 0,
          };
          const earned = Number.isFinite(assessmentXp)
            ? Math.max(0, Math.min(Math.round(assessmentXp), XP_PER_LESSON))
            : 0;
          const daily = bumpDailyXp(state, earned, today);
          const activeDays = pruneDays({
            ...state.activeDays,
            [today]: {
              ...prevDay,
              xp: prevDay.xp + earned,
              sessions: (prevDay.sessions ?? 0) + 1,
            },
          });
          const courseUpdate = updateCourse(state, state.activeCourseId, (c) => ({
            ...c,
            xp: c.xp + earned,
          }));
          return { streak, lastActiveDay: today, activeDays, ...daily, ...courseUpdate };
        }),

      addMistake: (mistake) =>
        set((state) =>
          updateCourse(state, state.activeCourseId, (c) =>
            c.mistakes.some((m) => m.exerciseId === mistake.exerciseId)
              ? c
              : { ...c, mistakes: [...c.mistakes, mistake] }
          )
        ),

      clearMistake: (exerciseId) =>
        set((state) =>
          updateCourse(state, state.activeCourseId, (c) => ({
            ...c,
            mistakes: c.mistakes.filter((m) => m.exerciseId !== exerciseId),
          }))
        ),

      recordWord: (target, correct) =>
        set((state) =>
          updateCourse(state, state.activeCourseId, (c) => {
            const prev = c.wordStats[target] ?? { correct: 0, wrong: 0, lastSeen: 0 };
            const quality = correct ? (prev.wrong > prev.correct ? 1 : 2) : 0;
            return {
              ...c,
              wordStats: {
                ...c.wordStats,
                [target]: {
                  correct: prev.correct + (correct ? 1 : 0),
                  wrong: prev.wrong + (correct ? 0 : 1),
                  lastSeen: Date.now(),
                },
              },
              srs: { ...c.srs, [target]: reviewWord(c.srs?.[target], quality) },
            };
          })
        ),

      reviewSrsWord: (target, correct) =>
        set((state) =>
          updateCourse(state, state.activeCourseId, (c) => ({
            ...c,
            srs: { ...c.srs, [target]: reviewWord(c.srs?.[target], correct ? 2 : 0) },
          }))
        ),

      submitEvidence: (ev, sessionCourseId) => {
        let mutated = false;
        if (sessionCourseId !== undefined && sessionCourseId !== get().activeCourseId) {
          console.warn(
            `submitEvidence: session course ${sessionCourseId} is not the active course ${get().activeCourseId} — evidence dropped`
          );
          return false;
        }
        // P5c: a word the learner added keeps its schedule apart from every course card.
        if (isOwnWordId(ev.cardKey.itemId)) return reviewOwnWord(ev, memoryWeightsFor(get(), get().activeCourseId));
        set((state) => {
          const courseId = state.activeCourseId;
          const out = applyEvidence({
            courseId,
            course: state.courses[courseId] ?? emptyCourseProgress(),
            reviewLog: state.reviewLog,
            ev,
            now: Date.now(),
            weights: isRuleItemId(ev.cardKey.itemId) ? undefined : memoryWeightsFor(state, courseId),
          });
          mutated = out.mutated;
          // The delta the learner store must eventually commit: the log entry
          // this evidence produced and, when the scheduler moved, the card.
          const entry = out.reviewLog[out.reviewLog.length - 1];
          const cardKey = serializeCardKey(ev.cardKey);
          const card = out.mutated ? out.course.cards?.[cardKey] : undefined;
          recordLearnerDelta({
            cardUpserts: card ? [{ courseId, cardKey, card }] : [],
            logAppends: entry ? [entry] : [],
            logRemovals: [],
          });
          const at = entry?.at ?? Date.now();
          const trials = answerIn(state.trials, {
            itemId: ev.cardKey.itemId,
            skill: ev.cardKey.skill,
            at,
            correct: ev.correct,
            assessment: out.mutated && ev.srsRole === "assessment",
            helped: ev.hinted || ev.assisted,
            attemptIndex: ev.attemptIndex,
            inStory: ev.source === "story",
          });
          if (runningTrial(state.trials) && !runningTrial(trials)) beforeTrialEnd = { at, trials: state.trials };
          return { courses: { ...state.courses, [courseId]: out.course }, reviewLog: out.reviewLog, trials };
        });
        return mutated;
      },

      undoLastReview: (courseId) => {
        const state = get();
        const idx = lastMutationIndex(state.reviewLog, courseId);
        if (idx < 0) return false;
        const entry = state.reviewLog[idx];
        const fr = state.courses[courseId];
        const current = fr?.cards?.[entry.cardKey];
        if (!fr || !current || !entry.mutation) return false;
        // Integrity guard: only roll back the exact card this mutation
        // produced (its last_review IS the entry timestamp). A log entry
        // whose key resolves to some other card — e.g. a pre-fix entry
        // written under the wrong skill — is refused, never "restored"
        // onto a card the review never touched.
        if (current.last_review !== entry.at) return false;
        const restored = fsrsScheduler.rollback(current, {
          grade: entry.mutation.grade,
          at: entry.at,
          prevCard: entry.mutation.prevCard,
          fsrsLog: entry.mutation.fsrsLog,
        });
        set({
          courses: {
            ...state.courses,
            [courseId]: {
              ...fr,
              cards: { ...fr.cards, [entry.cardKey]: restored },
            },
          },
          // Card and log move together: the undone review never happened.
          reviewLog: [
            ...state.reviewLog.slice(0, idx),
            ...state.reviewLog.slice(idx + 1),
          ],
          // The answer that ended a trial: the trial goes on as it was before it.
          trials: beforeTrialEnd?.at === entry.at ? beforeTrialEnd.trials : takeBackIn(state.trials, parseCardKey(entry.cardKey)?.itemId ?? "", entry.at),
        });
        recordLearnerDelta({
          cardUpserts: [{ courseId, cardKey: entry.cardKey, card: restored }],
          logAppends: [],
          logRemovals: [logRefOf(entry)],
        });
        return true;
      },

      setActiveCourse: (courseId) => {
        set({ activeCourseId: courseId });
        void get().loadLearnerCourse(courseId);
      },

      setThemePreference: (preference) => set({ themePreference: preference }),

      setUiLanguage: (language) => set({ uiLanguage: language }),
      setDailyNewWords: (n) => set({ dailyNewWords: normalizeDailyNewWords(n) }),
      setReadingAid: (courseId, on) => set((s) => ({ readingAid: { ...s.readingAid, [courseId]: on } })),
      markPrimerPassed: (courseId) => set((s) => ({ primerPassed: { ...s.primerPassed, [courseId]: true } })),
      setKeepWarm: (on) => set({ keepWarm: on }),
      // Without the questions there is nothing left to compare.
      setStoryRecall: (on) => set((s) => ({ storyRecall: on, ...(on ? {} : { trials: stopIn(s.trials, "storyRecall", Date.now()) }) })),
      startTrial: (id) => set((s) => ({ trials: startIn(s.trials, id, Date.now()), ...(id === "storyRecall" ? { storyRecall: true } : {}) })),
      stopTrial: (id) => set((s) => ({ trials: stopIn(s.trials, id, Date.now()) })),
      setOrdinaryFromNow: (id, on) =>
        set((s) => {
          const trial = s.trials[id];
          return trial?.endedAt === undefined ? {} : { trials: { ...s.trials, [id]: { ...trial, ordinaryFromNow: on } } };
        }),
      joinTrial: (id, words) => {
        const next = joinIn(get().trials, id, words, Date.now());
        if (next !== get().trials) set({ trials: next });
      },
      recordEarDiagnosis: (id, right, total) => set((s) => ({ ear: recordDiagnosis(s.ear, id, right, total, Date.now()) })),
      recordEarProbe: (contrast, kind, right) => set((s) => ({ ear: recordProbe(s.ear, contrast, kind, right, Date.now()) })),
      recordEarSession: (id, done) => set((s) => ({ ear: recordSession(s.ear, id, done, Date.now()) })),
      markEarSuggested: () => set((s) => ({ ear: { ...s.ear, suggestedDay: dayString(new Date()) } })),
      noteRules: (courseId, hits) => {
        if (hits.length === 0) return;
        const now = Date.now();
        set((s) => {
          const grammar = noteHits(s.grammar, hits, now);
          const course = s.courses[courseId];
          // Cards of this course are in memory only when it is the active one and its data has been read.
          if (!s.learnerReady || courseId !== s.activeCourseId || !hasCapability(courseId, "fsrs")) return { grammar };
          const keys = [...new Set(hits.map((h) => h.rule))]
            .filter((rule) => wantsCard(grammar[rule]))
            .map((rule) => serializeCardKey({ itemId: rule, skill: "recognize" }))
            .filter((key) => course?.cards?.[key] === undefined);
          if (keys.length === 0) return { grammar };
          const card = fsrsScheduler.initialCard(now + RULE_FIRST_DAYS * 86_400_000);
          recordLearnerDelta({ cardUpserts: keys.map((cardKey) => ({ courseId, cardKey, card })), logAppends: [], logRemovals: [] });
          return {
            grammar,
            ...updateCourse(s, courseId, (c) => ({ ...c, cards: { ...c.cards, ...Object.fromEntries(keys.map((key) => [key, card])) } })),
          };
        });
      },
      ruleFixed: (rule) => set((s) => ({ grammar: noteFixed(s.grammar, rule, Date.now()) })),
      recordEncounters: (added) => {
        if (added.length > 0) set((s) => ({ encounters: appendEncounters(s.encounters ?? [], added) }));
      },
      forgetEncounters: (story) => set((s) => ({ encounters: (s.encounters ?? []).filter((e) => e.story !== story) })),
      fitMemory: async (courseId) => {
        const target = targetCodeOfCourse(courseId);
        const before = get().reviewLog;
        const learner = await loadWholeLearner();
        const histories = cardHistories(learner.reviewLog, (id) => targetCodeOfCourse(id) === target);
        const result = await runFit([...histories.values()]);
        if (result.kind === "too_few") return result;
        if (result.kind === "keep_defaults") {
          if (memoryFitFor(get(), courseId)) await get().resetMemoryFit(courseId);
          return result;
        }
        if (get().reviewLog !== before) throw new Error("the review log changed while the fit was working");
        set((s) => ({
          ...withCards(s, target, replan(learner.cards[target] ?? {}, histories, result.w, false)),
          memoryFits: { ...s.memoryFits, [target]: memoryFitOf(result, Date.now()) },
        }));
        return result;
      },
      resetMemoryFit: async (courseId) => {
        const target = targetCodeOfCourse(courseId);
        set((s) => {
          const { [target]: _old, ...others } = s.memoryFits;
          return { memoryFits: others };
        });
        // An answer that comes in meanwhile is already on the default schedule: read again with it.
        for (let tries = 0; tries < 5; tries++) {
          const before = get().reviewLog;
          const learner = await loadWholeLearner();
          if (get().reviewLog !== before) continue;
          const histories = cardHistories(learner.reviewLog, (id) => targetCodeOfCourse(id) === target);
          set((s) => withCards(s, target, replan(learner.cards[target] ?? {}, histories, FSRS_W, true)));
          return;
        }
      },

      finishOnboarding: (courseId, goal) => {
        set({ activeCourseId: courseId, dailyGoal: goal, onboardingDone: true });
        void get().loadLearnerCourse(courseId);
      },

      flushLearner: () => flushLearnerWrites(),

      loadLearnerCourse: async (courseId) => {
        try {
          // Flushes the pending buffer first, so the store is the truth and
          // memory may drop every other course's learner data (it only ever
          // holds the active course's window — same as after the bootstrap).
          const slice = await loadCourseLearnerSlice(courseId);
          set((state) => {
            const isActive = state.activeCourseId === courseId;
            const memoryLog = isActive ? state.reviewLog.filter((e) => e.courseId === courseId) : state.reviewLog;
            const merged = mergeCourseSlice(state.courses[courseId]?.cards, memoryLog, courseId, slice);
            const courses = isActive ? withoutLearnerData(state.courses) : state.courses;
            return {
              courses: {
                ...courses,
                [courseId]: { ...(state.courses[courseId] ?? emptyCourseProgress()), cards: merged.cards },
              },
              reviewLog: merged.reviewLog,
            };
          });
        } catch (error) {
          console.warn(`learner store: could not load ${courseId}`, error);
        }
      },
    }),
    {
      name: PROGRESS_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      version: PERSIST_VERSION,
      partialize: (state) => partializeForPersist(state) as unknown as ProgressState,
      migrate: (persisted, version) =>
        migrateProgress(persisted, version, new Date()) as unknown as ProgressState,
      // Migration checks a blob only when its version changes; a broken trial, grammar note or ear result must not stop Today.
      merge: (persisted, current) => {
        const stored = (persisted ?? {}) as Partial<ProgressState>;
        return {
          ...current,
          ...stored,
          trials: normalizeTrials(stored.trials),
          grammar: normalizeGrammar(stored.grammar),
          ear: normalizeEar(stored.ear),
        };
      },
      onRehydrateStorage: () => (_state, error) => {
        // No readable storage (the static-export render pass in Node, a
        // broken store): never touch the store here — a write would fail
        // the same way and surface as an unhandled rejection. The client
        // rehydrates again with real storage and bootstraps then.
        if (error) return;
        void runLearnerBootstrap();
      },
    }
  )
);

/**
 * After the blob hydrates: replay a left-over pending buffer, move a
 * pre-v4 blob's cards/review log into the learner store (once, safety copy
 * first), load the active course, and only then declare the store ready.
 * Fail-soft: a learner-store failure never blocks the app — memory keeps
 * whatever the blob carried and the next launch retries.
 */
let bootstrapPromise: Promise<void> = Promise.resolve();

/** Resolves when the most recent learner bootstrap has finished (tests, import). */
export function whenLearnerReady(): Promise<void> {
  return bootstrapPromise;
}

/**
 * Drop the in-memory learner data (cards, review log) and mark the store
 * not ready. Used before re-reading a different blob + learner store (backup
 * import, rollback) so the bootstrap loads from the store instead of
 * treating memory as a pre-v4 blob to import.
 */
export function resetLearnerMemory(): void {
  forgetOtherCourses();
  useProgress.setState((current) => ({
    courses: withoutLearnerData(current.courses),
    reviewLog: [],
    learnerReady: false,
  }));
}

export function runLearnerBootstrap(): Promise<void> {
  bootstrapPromise = runLearnerBootstrapNow();
  return bootstrapPromise;
}

async function runLearnerBootstrapNow(): Promise<void> {
  const state = useProgress.getState();
  try {
    const result = await bootstrapLearner({
      courses: state.courses,
      reviewLog: state.reviewLog,
      activeCourseId: state.activeCourseId,
      writeSafetyCopy: writeLearnerSafetyCopy,
    });
    useProgress.setState((current) => ({
      courses: {
        ...withoutLearnerData(current.courses),
        [current.activeCourseId]: {
          ...(current.courses[current.activeCourseId] ?? emptyCourseProgress()),
          cards: result.active.cards,
        },
      },
      // Memory keeps the loaded window; a pre-v4 log is now in the store.
      reviewLog: result.active.reviewLog,
      learnerReady: true,
    }));
  } catch (error) {
    console.warn("learner store: bootstrap failed — continuing with in-memory learner data", error);
    useProgress.setState({ learnerReady: true });
  }
}

/**
 * The "current" lesson on the PATH: the first incomplete lesson at or after
 * the accepted placement floor (§87-88). With no placement, the floor is 0
 * and this is simply the first incomplete lesson. Placement-cleared lessons
 * before the floor stay open (§81-84) — they are just never "current".
 */
export function currentLessonIndex(
  completed: Record<string, true>,
  lessonIds: string[],
  floorIndex = 0
) {
  const floor = Math.max(0, Math.min(Math.floor(floorIndex), lessonIds.length));
  const firstIncomplete = lessonIds.findIndex((id, i) => i >= floor && !completed[id]);
  return firstIncomplete === -1 ? lessonIds.length : firstIncomplete;
}

export function dailyXpToday(state: Pick<ProgressState, "dailyXp" | "dailyXpDay">) {
  const today = dayString(new Date());
  return state.dailyXpDay === today ? state.dailyXp : 0;
}

/**
 * The streak as it should be displayed *now*: 0 while a longer pause rests it (two days off a week are free, see
 * streak.ts); the stored value is only recomputed when the learner practises.
 */
export function currentStreak(
  state: Pick<ProgressState, "streak" | "lastActiveDay" | "activeDays">,
  now = new Date()
) {
  const status = streakStatus(state, now);
  return status.kind === "running" ? status.days : 0;
}

/** True once a lesson or practice session finished today (lights the flame). */
export function activeToday(state: Pick<ProgressState, "lastActiveDay">) {
  return state.lastActiveDay === dayString(new Date());
}

export function todayActivity(
  state: Pick<ProgressState, "activeDays">
): DayActivity {
  return (
    state.activeDays[dayString(new Date())] ?? { xp: 0, lessons: 0, perfect: 0 }
  );
}

export type Quest = {
  id: string;
  label: Message;
  target: number;
  value: number;
  done: boolean;
};

export function dailyQuests(
  state: Pick<ProgressState, "activeDays" | "dailyGoal">
): Quest[] {
  const today = todayActivity(state);
  const make = (id: string, label: Message, target: number, value: number): Quest => ({
    id,
    label,
    target,
    value: Math.min(value, target),
    done: value >= target,
  });
  return [
    make("xp", msg("quest.xp", { goal: state.dailyGoal }), state.dailyGoal, today.xp),
    make("lessons", msg("quest.lessons"), 3, today.lessons + (today.sessions ?? 0)),
    make("perfect", msg("quest.perfect"), 1, today.perfect),
  ];
}

/** Rolling 7-day window ending today, for the streak calendar strip. */
export function lastSevenDays(state: Pick<ProgressState, "activeDays">) {
  return localWeek(new Date()).map((d) => {
    const activity = state.activeDays[d.day];
    return {
      ...d,
      active: (activity?.lessons ?? 0) + (activity?.sessions ?? 0) > 0,
    };
  });
}

export function dueSrsWords(srs: Record<string, SrsEntry>, now = Date.now()) {
  return Object.entries(srs)
    .filter(([, entry]) => isDue(entry, now))
    .map(([target]) => target);
}
