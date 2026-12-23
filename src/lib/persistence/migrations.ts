/**
 * Pure persisted-state migrations. No React Native imports — every step is a
 * plain (state, now) => state function so the chain is unit-testable and the
 * backup importer can reuse it (see backup-core.ts).
 *
 * Version ladder (the AsyncStorage key stays "progress-v2" — the key name and
 * the schema version are separate concepts):
 *   v0  implicit zustand default — what every install before Phase 0 has
 *   v1  Phase 0: explicit versioning, practice-pollution pruning, local-day
 *       streak grandfathering
 *   v2  Phase 1: fr-en ONLY moves to FSRS — srs → cards (stable ids via
 *       SM-2 estimation) + srsLegacy rollback copy + wordStats re-key;
 *       top-level reviewLog initialized. Every other course byte-preserved.
 *   v3  Phase 6: top-level `assessment` container (checkpoint attempts,
 *       placement result, placement floor). Everything else — srsLegacy
 *       included (§46: its removal needs its own explicit migration
 *       decision) — passes through untouched; placementFloor starts at 0
 *       so existing users behave exactly as before (§89).
 *   v6  P3e: `dailyNewWords` arrives — how many new words the TODAY
 *       session introduces from the course's syllabus each day (0–15);
 *       every existing learner starts at the default (5). Nothing else moves.
 *   v7  P4a: `readingAid` arrives — the per-course "show reading aid"
 *       switch (courseId → boolean; absent = on). Every existing learner
 *       starts with an empty map (all defaults). Nothing else moves.
 *   v8  legacy re-key: a course whose target language gained an id
 *       registry after its learners started (es-en: RC3 progress is keyed
 *       by surface, P3a's registry made new progress keyed by `es:w:` ids)
 *       re-keys wordStats and the legacy srs map surface → id. Shape
 *       unchanged; see migrateV7toV8. German (de-en, P3d(de)) and Italian (it-en,
 *       P3d(it)) are part of the same step: v8 never ran on a learner's device
 *       before their registries shipped, so its data input was extended instead
 *       of adding a step (coordinator QC 2026-10-28).
 *   v9  P4c: `primerPassed` arrives — the courses whose script primer
 *       checkpoint the learner passed (courseId → true). Every existing
 *       learner starts with an empty map (the checkpoint did not exist), so
 *       a course whose profile sets `romajiUntilPrimer` shows its romaji line
 *       until the learner passes. Nothing else moves.
 *   v10 P4e: the same re-key for ko and zh, whose registries shipped after
 *       a v9 build could be on a device (RC5); see V10_REKEYED_TARGETS.
 *   v11 P5h: `keepWarm` arrives — whether Today offers a few reviews of the
 *       learner's other language. Every existing learner starts with it on.
 *   v12 P5a: `memoryFits` arrives — the review schedule fitted to the
 *       learner, per target language (absent = the default schedule). Every
 *       existing learner starts with none; no card and no date moves.
 *   v13 P5i: `encounters` (words met in stories, apart from the review log)
 *       and `storyRecall` (questions inside a story, on by default) arrive.
 *       Every existing learner starts with no encounters.
 *   v15 P5j: `trials` arrives, the trials of two ways of teaching on the
 *       learner's own words. Every existing learner starts with none.
 *   v16 P5e: `grammar` arrives: which grammar rules the learner broke and
 *       when. Every existing learner starts with none.
 *   v17 P5g: `ear` arrives: checks and sessions of the ear lab, as counts
 *       and times. Every existing learner starts with none.
 *   v18 P3d(pt): the re-key of v8 and v10 for pt, whose registry shipped with
 *       pt-vi after v17; see V18_REKEYED_TARGETS.
 *   v14 P5c: nothing in the blob moves. The learner store beside it holds the
 *       learner's own texts and words from here on; the number makes an older
 *       app refuse a backup whose texts it would silently leave out.
 *   v5  P2b: assessment becomes PER TARGET LANGUAGE (`assessmentByTarget`,
 *       decision D-4; attempts and placement record their courseId).
 *   v4  P1d: assessment becomes PER COURSE (`assessmentByCourse`, the v3
 *       data moved under the course it belonged to — French, the only
 *       course with checkpoints/placement before v4); `uiLanguage` arrives
 *       ("system", used by P2a). Cards and the review log leave the blob
 *       for the learner store (SQLite/JSON) on the first launch after v4 —
 *       that move is NOT part of this pure chain (it needs the store): the
 *       bootstrap in persistence/learner.ts imports them and the persist
 *       layer stops serialising them. A v4 state may therefore still carry
 *       `courses[*].cards` / `reviewLog` until that bootstrap ran.
 */

import {
  grandfatherLastActiveDay,
  grandfatherTodayField,
} from "../dates";
import { normalizeGrammar, type GrammarProgress } from "../grammar/progress";
import { serializeCardKey } from "../learning/card-key";
import { FR_COURSE_ID, frItemIdFor, isWordMappedFrSurface } from "../learning/ids-fr";
import { idRegistryForLanguage } from "../learning/ids";
import type { ReviewLogEntry } from "../learning/review-log";
import type { FsrsCardState } from "../learning/scheduler";
import { normalizeDailyNewWords } from "../learning/daily-words-setting";
import { normalizeKeepWarm } from "../learning/keep-warm-setting";
import { normalizeMemoryFits, type MemoryFits } from "../learning/memory-fit";
import { normalizePrimerPassed, type PrimerPassedRecord } from "../learning/primer-progress";
import { normalizeReadingAid, type ReadingAidSettings } from "../learning/reading-aid";
import { estimateFsrsCardFromSm2 } from "../learning/sm2-migration";
import { normalizeEncounters, normalizeStoryRecall, type Encounter } from "../stories/encounters";
import type { SrsEntry } from "../srs";
import { normalizeEar, type EarState } from "../ear/progress";
import { normalizeTrials, type Trials } from "../trial/trial";
import {
  emptyAssessmentState,
  type PersistedAssessmentState,
} from "../assessment/types";

export const PERSIST_VERSION = 18;

/**
 * The course the single v3 `assessment` container belonged to. A MIGRATION
 * constant frozen at the only course that had checkpoints and placement
 * before v4 (French); never read by runtime code.
 */
export const V3_ASSESSMENT_COURSE_ID = "fr-en";

/** UI language preference (P2a reads it): "system" follows the device. */
export type UiLanguagePreference = "system" | "vi" | "en";

/**
 * Course the flat-legacy (pre-per-course, v0) progress nests under. This is
 * a MIGRATION constant frozen at the course the v0 app shipped with; it is
 * deliberately separate from the onboarding default (`DEFAULT_COURSE` in
 * store.ts), which may change without touching persisted data.
 */
export const LEGACY_FLAT_COURSE_ID = "es-en";

export type PersistedWordStat = { correct: number; wrong: number; lastSeen: number };
export type PersistedMistake = { lessonId: string; exerciseId: string };
export type PersistedCourseProgress = {
  xp: number;
  completedLessons: Record<string, true>;
  mistakes: PersistedMistake[];
  wordStats: Record<string, PersistedWordStat>;
  /** Legacy scheduler state. Absent for fr-en from v2 on. */
  srs?: Record<string, SrsEntry>;
  /** FSRS cards keyed by serialized CardKey. fr-en only, from v2. */
  cards?: Record<string, FsrsCardState>;
  /**
   * Rollback copy of the pre-v2 fr srs map. Still retained at v3 — removing
   * rollback data requires a separate explicit migration decision (§46).
   */
  srsLegacy?: Record<string, SrsEntry>;
} & Record<string, unknown>;
export type PersistedDayActivity = {
  xp: number;
  lessons: number;
  perfect: number;
  /** Practice/review sessions (added in v1; absent in older day entries). */
  sessions?: number;
};
export type PersistedProgress = {
  activeCourseId: string;
  streak: number;
  lastActiveDay: string | null;
  dailyGoal: number;
  dailyXp: number;
  dailyXpDay: string | null;
  onboardingDone: boolean;
  themePreference: "system" | "light" | "dark";
  courses: Record<string, PersistedCourseProgress>;
  activeDays: Record<string, PersistedDayActivity>;
  /** Append-only evidence log (added in v2), ring-capped in the store. */
  reviewLog?: ReviewLogEntry[];
  /** Learner assessment state (v3 only; moved under assessmentByCourse in v4). */
  assessment?: PersistedAssessmentState;
  /** Per-course assessment state (v4 only; moved under assessmentByTarget in v5). */
  assessmentByCourse?: Record<string, PersistedAssessmentState>;
  /**
   * Per-TARGET-language assessment state (v5, P2b decision D-4): the
   * checkpoints, placement and estimate are target-level — `fr-en` and
   * `fr-vi` share one French record; each attempt / placement result
   * records the `courseId` it was taken in.
   */
  assessmentByTarget?: Record<string, PersistedAssessmentState>;
  /** UI language preference (v4). */
  uiLanguage?: UiLanguagePreference;
  /** Daily new words from the syllabus, 0–15 (v6, P3e). */
  dailyNewWords?: number;
  /** Per-course reading-aid switch, absent key = on (v7, P4a). */
  readingAid?: ReadingAidSettings;
  /** Courses whose script primer checkpoint the learner passed (v9, P4c). */
  primerPassed?: PrimerPassedRecord;
  /** Offer reviews of the other language in Today (v11, P5h). */
  keepWarm?: boolean;
  /** v12 (P5a). */
  memoryFits?: MemoryFits;
  /** v13 (P5i). */
  encounters?: Encounter[];
  storyRecall?: boolean;
  /** v15 (P5j). */
  trials?: Trials;
  /** v16 (P5e). */
  grammar?: GrammarProgress;
  /** v17 (P5g). */
  ear?: EarState;
} & Record<string, unknown>;

/** Route ids that practice sessions historically wrote into completedLessons. */
const PRACTICE_SENTINELS = ["mistakes", "srs"] as const;

function emptyCourse(): PersistedCourseProgress {
  return { xp: 0, completedLessons: {}, mistakes: [], wordStats: {}, srs: {} };
}

/**
 * The very first schema was flat (no `courses` map). The old in-code migration
 * for it was unreachable (no persist version was ever set) and, had it run,
 * would have dropped `themePreference` and `activeDays` — this version keeps
 * them.
 */
function nestFlatLegacy(old: Record<string, unknown>): PersistedProgress {
  const legacy = old as Partial<PersistedCourseProgress> & Record<string, unknown>;
  return {
    activeCourseId: LEGACY_FLAT_COURSE_ID,
    streak: typeof old.streak === "number" ? old.streak : 0,
    lastActiveDay: typeof old.lastActiveDay === "string" ? old.lastActiveDay : null,
    dailyGoal: typeof old.dailyGoal === "number" ? old.dailyGoal : 20,
    dailyXp: typeof old.dailyXp === "number" ? old.dailyXp : 0,
    dailyXpDay: typeof old.dailyXpDay === "string" ? old.dailyXpDay : null,
    onboardingDone: old.onboardingDone === true,
    themePreference:
      old.themePreference === "light" || old.themePreference === "dark"
        ? old.themePreference
        : "system",
    activeDays:
      old.activeDays && typeof old.activeDays === "object"
        ? (old.activeDays as PersistedProgress["activeDays"])
        : {},
    courses: {
      [LEGACY_FLAT_COURSE_ID]: {
        ...emptyCourse(),
        xp: typeof legacy.xp === "number" ? legacy.xp : 0,
        completedLessons: legacy.completedLessons ?? {},
        mistakes: legacy.mistakes ?? [],
        wordStats: legacy.wordStats ?? {},
        srs: legacy.srs ?? {},
      },
    },
  };
}

function migrateV0toV1(persisted: unknown, now: Date): PersistedProgress {
  const raw =
    persisted && typeof persisted === "object"
      ? (persisted as Record<string, unknown>)
      : {};
  const base: PersistedProgress = raw.courses
    ? ({ ...raw } as PersistedProgress)
    : nestFlatLegacy(raw);

  base.themePreference =
    base.themePreference === "light" || base.themePreference === "dark"
      ? base.themePreference
      : "system";
  base.activeDays =
    base.activeDays && typeof base.activeDays === "object" ? base.activeDays : {};

  // Practice sessions used to write completedLessons["mistakes"|"srs"],
  // inflating lesson counts. Prune the stored pollution.
  const courses: PersistedProgress["courses"] = {};
  for (const [courseId, course] of Object.entries(base.courses ?? {})) {
    const completedLessons = { ...(course?.completedLessons ?? {}) };
    for (const sentinel of PRACTICE_SENTINELS) delete completedLessons[sentinel];
    courses[courseId] = { ...emptyCourse(), ...course, completedLessons };
  }
  base.courses = courses;

  // Day keys were UTC before v1; rewrite live ones to local so nobody's
  // streak or daily goal breaks on update day.
  base.lastActiveDay = grandfatherLastActiveDay(base.lastActiveDay ?? null, now);
  base.dailyXpDay = grandfatherTodayField(base.dailyXpDay ?? null, now);
  if (typeof base.streak !== "number" || !Number.isFinite(base.streak)) base.streak = 0;

  return base;
}

export function mergeWordStats(
  a: PersistedWordStat,
  b: PersistedWordStat
): PersistedWordStat {
  return {
    correct: a.correct + b.correct,
    wrong: a.wrong + b.wrong,
    lastSeen: Math.max(a.lastSeen, b.lastSeen),
  };
}

/**
 * v1 → v2: French-first FSRS. Touches ONLY courses["fr-en"] (plus adding the
 * empty top-level reviewLog); every other course object passes through
 * untouched — asserted byte-identical by tests, not aspirationally.
 *
 * For fr-en:
 * - every srs entry becomes an FSRS card under (stable itemId, "recognize");
 *   unknown surfaces get reversible fr:legacy: ids — zero entries dropped
 * - the old srs map is kept verbatim as srsLegacy (one-release rollback)
 * - wordStats re-key through the same ids; collisions merge sum/sum/max
 */
function migrateV1toV2(persisted: PersistedProgress): PersistedProgress {
  const next: PersistedProgress = {
    ...persisted,
    reviewLog: Array.isArray(persisted.reviewLog) ? persisted.reviewLog : [],
  };
  const fr = persisted.courses?.[FR_COURSE_ID];
  if (!fr) return next;

  const srs = fr.srs ?? {};
  const cards: Record<string, FsrsCardState> = {};
  let orphanCount = 0;
  for (const [surface, entry] of Object.entries(srs)) {
    if (!isWordMappedFrSurface(surface)) orphanCount += 1;
    const key = serializeCardKey({ itemId: frItemIdFor(surface), skill: "recognize" });
    const card = estimateFsrsCardFromSm2(entry, fr.wordStats?.[surface]?.wrong ?? 0);
    const existing = cards[key];
    // Two surfaces can only collide if they map to the same lexeme; keep the
    // more recently reviewed card (defensive — impossible with today's map).
    if (!existing || (card.last_review ?? 0) >= (existing.last_review ?? 0)) {
      cards[key] = card;
    }
  }

  const wordStats: Record<string, PersistedWordStat> = {};
  for (const [surface, stat] of Object.entries(fr.wordStats ?? {})) {
    const id = frItemIdFor(surface);
    wordStats[id] = wordStats[id] ? mergeWordStats(wordStats[id], stat) : { ...stat };
  }

  const { srs: _dropped, ...frRest } = fr;
  next.courses = {
    ...persisted.courses,
    [FR_COURSE_ID]: { ...frRest, cards, srsLegacy: srs, wordStats },
  };
  if (orphanCount > 0 && typeof console !== "undefined") {
    console.info(
      `fr-en migration: ${orphanCount} legacy-keyed card${orphanCount === 1 ? "" : "s"} preserved`
    );
  }
  return next;
}

/**
 * Test seam: force the step that migrates TO the given version to throw, so
 * suites can prove a mid-chain failure leaves stored data untouched.
 */
let failAtVersionForTests: number | null = null;
export function __setMigrationFailureForTests(version: number | null): void {
  failAtVersionForTests = version;
}

function checkFailureSeam(targetVersion: number): void {
  if (failAtVersionForTests === targetVersion) {
    throw new Error(`injected migration failure at v${targetVersion}`);
  }
}

/**
 * v2 → v3: Phase 6 assessment container. Additive only — initializes the
 * `assessment` field (empty attempts, no placement, floor 0). A malformed
 * pre-existing value of the field is replaced by the empty container; a
 * structurally valid one (e.g. re-import of a v3 backup routed through the
 * chain) passes through.
 */
function migrateV2toV3(persisted: PersistedProgress): PersistedProgress {
  const existing = persisted.assessment;
  const valid =
    !!existing &&
    typeof existing === "object" &&
    Array.isArray((existing as PersistedAssessmentState).checkpointAttempts) &&
    typeof (existing as PersistedAssessmentState).placementFloor === "number" &&
    Number.isFinite((existing as PersistedAssessmentState).placementFloor) &&
    (existing as PersistedAssessmentState).placementFloor >= 0;
  return {
    ...persisted,
    assessment: valid ? (existing as PersistedAssessmentState) : emptyAssessmentState(),
  };
}

function validAssessment(value: unknown): value is PersistedAssessmentState {
  return (
    !!value &&
    typeof value === "object" &&
    Array.isArray((value as PersistedAssessmentState).checkpointAttempts) &&
    typeof (value as PersistedAssessmentState).placementFloor === "number" &&
    Number.isFinite((value as PersistedAssessmentState).placementFloor) &&
    (value as PersistedAssessmentState).placementFloor >= 0
  );
}

function assessmentHasData(a: PersistedAssessmentState): boolean {
  return a.checkpointAttempts.length > 0 || a.placement !== undefined || a.placementFloor > 0;
}

/**
 * v3 → v4 (P1d): the global `assessment` container becomes
 * `assessmentByCourse`. The v3 data — if it holds anything — moves under
 * V3_ASSESSMENT_COURSE_ID; an empty container becomes an empty map (no
 * course key is invented). A malformed OBJECT moves as it is: the backup
 * invariants reject it fail-closed and `assessmentFor` reads a malformed
 * live container as empty — nothing is silently "repaired" into valid
 * data. An `assessmentByCourse` already present (re-import of a v4 backup
 * routed through the chain) passes through. `uiLanguage` starts at
 * "system". Cards and the review log are left exactly where they are.
 */
function migrateV3toV4(persisted: PersistedProgress): PersistedProgress {
  const { assessment, assessmentByCourse: existing, uiLanguage, ...rest } = persisted;
  const byCourse: Record<string, PersistedAssessmentState> = {};
  if (existing && typeof existing === "object") {
    for (const [courseId, value] of Object.entries(existing)) {
      if (value && typeof value === "object") byCourse[courseId] = value as PersistedAssessmentState;
    }
  }
  if (assessment && typeof assessment === "object" && byCourse[V3_ASSESSMENT_COURSE_ID] === undefined) {
    const emptyAndValid = validAssessment(assessment) && !assessmentHasData(assessment);
    if (!emptyAndValid) byCourse[V3_ASSESSMENT_COURSE_ID] = assessment as PersistedAssessmentState;
  }
  return {
    ...rest,
    assessmentByCourse: byCourse,
    uiLanguage: uiLanguage === "vi" || uiLanguage === "en" ? uiLanguage : "system",
  };
}

/** Course ids are `<target>-<native>`; a key without a dash is already a target code. */
export function targetCodeOfCourseId(courseId: string): string {
  const at = courseId.indexOf("-");
  return at > 0 ? courseId.slice(0, at) : courseId;
}

/**
 * v4 → v5 (P2b): `assessmentByCourse` becomes `assessmentByTarget`. Two
 * courses of one target (fr-en + fr-vi) merge: attempts are concatenated
 * (each tagged with its course of origin, oldest first), the most recent
 * placement result wins, the accepted floor is the higher one. An
 * `assessmentByTarget` already present (re-import of a v5 backup) is kept
 * and only merged with what v4 data still exists.
 */
function migrateV4toV5(persisted: PersistedProgress): PersistedProgress {
  const { assessmentByCourse, assessmentByTarget: existing, ...rest } = persisted;
  const byTarget: Record<string, PersistedAssessmentState> = {};
  if (existing && typeof existing === "object") {
    for (const [target, value] of Object.entries(existing)) {
      if (value && typeof value === "object") byTarget[target] = value as PersistedAssessmentState;
    }
  }
  if (assessmentByCourse && typeof assessmentByCourse === "object") {
    for (const [courseId, value] of Object.entries(assessmentByCourse)) {
      if (!value || typeof value !== "object") continue;
      const a = value as PersistedAssessmentState;
      const target = targetCodeOfCourseId(courseId);
      const current = byTarget[target];
      const attempts = (Array.isArray(a.checkpointAttempts) ? a.checkpointAttempts : []).map((attempt) =>
        attempt && typeof attempt === "object" && (attempt as { courseId?: unknown }).courseId === undefined ? { ...attempt, courseId } : attempt
      );
      const placement =
        a.placement && typeof a.placement === "object"
          ? (a.placement as { courseId?: unknown }).courseId === undefined
            ? { ...a.placement, courseId }
            : a.placement
          : undefined;
      if (!current) {
        byTarget[target] = { ...a, checkpointAttempts: attempts, ...(placement ? { placement } : {}) };
        continue;
      }
      const mergedAttempts = [...current.checkpointAttempts, ...attempts].sort((x, y) => (x?.completedAt ?? 0) - (y?.completedAt ?? 0));
      const newerPlacement =
        placement && (!current.placement || placement.completedAt > current.placement.completedAt) ? placement : current.placement;
      byTarget[target] = {
        ...current,
        checkpointAttempts: mergedAttempts,
        ...(newerPlacement ? { placement: newerPlacement } : {}),
        placementFloor: Math.max(Number(current.placementFloor) || 0, Number(a.placementFloor) || 0),
      };
    }
  }
  return { ...rest, assessmentByTarget: byTarget };
}

/**
 * v5 → v6 (P3e): add `dailyNewWords`, normalised to 0–15 (a value already
 * present — re-import of a v6 backup routed through the chain — is kept
 * when valid). Idempotent; nothing else changes.
 */
function migrateV5toV6(persisted: PersistedProgress): PersistedProgress {
  return { ...persisted, dailyNewWords: normalizeDailyNewWords(persisted.dailyNewWords) };
}

/**
 * v6 → v7 (P4a): add `readingAid` (courseId → boolean). A map already
 * present (re-import of a v7 backup routed through the chain) keeps its
 * valid entries. Idempotent; nothing else changes.
 */
function migrateV6toV7(persisted: PersistedProgress): PersistedProgress {
  return { ...persisted, readingAid: normalizeReadingAid(persisted.readingAid) };
}

/**
 * Target languages whose registries v8 re-keyed against. A registry that
 * appears after v8 first reaches a device (pt, …) needs its own numbered step
 * that calls rekeyRegistryCourses for it — pinned by migrations-v8.test.ts, so a
 * new registry can never silently strand surface-keyed progress again.
 * v8 has not reached a device yet (RC3, the last device build, predates it), so
 * the registries added before it ships join this list: it, then en (en-vi,
 * P4f; no English-target course ever shipped, so nothing is re-keyed today),
 * then ja (ja-vi, P4c: RC3-era ja-en progress is surface-keyed — みず reaches
 * ja:w:mizu through legacySurfaces, さかな keeps a reversible ja:legacy: id),
 * then zh (zh-vi, P4d: RC3-era zh-en progress is keyed by its hanzi surfaces,
 * every one a zh-vi lexeme; an unknown key keeps a reversible zh:legacy: id).
 */
export const V8_REKEYED_TARGETS: readonly string[] = ["de", "en", "es", "fr", "it", "ja", "zh"];

/**
 * Target languages v10 re-keyed against (P4e). A build made from `main` between
 * v8 and here (RC5, the D-16 closed test) may be on a device: its progress is
 * already at v9 without the zh or ko registry, so v8 will not run for it again.
 * v10 therefore covers ko (ko-vi, P4e) and zh (added to the v8 list after RC5
 * was cut). rekeyRegistryCourses is idempotent: progress v8 already re-keyed
 * is untouched. pt came later and has its own step (v18).
 */
export const V10_REKEYED_TARGETS: readonly string[] = ["ko", "zh"];

/**
 * Target languages v18 re-keyed against (P3d(pt)). Builds of `main` from v11 to v17 have no pt registry, so
 * progress of pt-en that they wrote is still keyed by its words, and v8 and v10 will not run for it again.
 */
export const V18_REKEYED_TARGETS: readonly string[] = ["pt"];

/** Every target whose surface-keyed progress a numbered step re-keyed. */
export const REKEYED_TARGETS: readonly string[] = [...new Set([...V8_REKEYED_TARGETS, ...V10_REKEYED_TARGETS, ...V18_REKEYED_TARGETS])];

const DAY_MS = 86_400_000;

/** The later of two legacy srs entries (by their implied last review), for a re-key collision. */
function newerSrsEntry(a: SrsEntry, b: SrsEntry): SrsEntry {
  const lastReview = (e: SrsEntry) => (Number(e.dueAt) || 0) - (Number(e.interval) || 0) * DAY_MS;
  return lastReview(b) > lastReview(a) ? b : a;
}

/**
 * Re-key the surface-keyed progress of every course of `targets` that has
 * an id registry: each wordStats / srs key that is not already a registry id
 * (`<code>:w:` curated or `<code>:legacy:` reversible) becomes the id the
 * runtime writes today (`itemIdFor`): the curated id when the registry knows
 * the surface, otherwise `<code>:legacy:<encoded surface>` — nothing is ever
 * dropped. Collisions (an RC3 surface key next to the id the same word got
 * after the registry) merge: stats sum/sum/max, srs keeps the more recent
 * review. Idempotent. fr-en is skipped (re-keyed at v2 with its own
 * rollback copy, srsLegacy, which nothing here touches); cards and the
 * review log are untouched (FSRS courses were id-keyed from their start).
 */
export function rekeyRegistryCourses(persisted: PersistedProgress, targets: readonly string[]): PersistedProgress {
  let courses: PersistedProgress["courses"] | null = null;
  for (const [courseId, course] of Object.entries(persisted.courses ?? {})) {
    if (courseId === FR_COURSE_ID || !course || typeof course !== "object") continue;
    const code = targetCodeOfCourseId(courseId);
    if (!targets.includes(code)) continue;
    const registry = idRegistryForLanguage(code);
    if (!registry) continue;
    const isId = (key: string) => key.startsWith(registry.prefix) || key.startsWith(registry.legacyPrefix);
    const idOf = (key: string) =>
      isId(key) ? key : registry.surfaceToId[key] ?? registry.legacySurfaces?.[key] ?? `${registry.legacyPrefix}${encodeURIComponent(key)}`;
    const statKeys = Object.keys(course.wordStats ?? {});
    const srsKeys = Object.keys(course.srs ?? {});
    if (statKeys.every(isId) && srsKeys.every(isId)) continue;

    const wordStats: Record<string, PersistedWordStat> = {};
    for (const [key, stat] of Object.entries(course.wordStats ?? {})) {
      const id = idOf(key);
      wordStats[id] = wordStats[id] ? mergeWordStats(wordStats[id], stat) : { ...stat };
    }
    const next: PersistedCourseProgress = { ...course, wordStats };
    if (course.srs && typeof course.srs === "object") {
      const srs: Record<string, SrsEntry> = {};
      for (const [key, entry] of Object.entries(course.srs)) {
        const id = idOf(key);
        srs[id] = srs[id] ? newerSrsEntry(srs[id], entry) : entry;
      }
      next.srs = srs;
    }
    courses = { ...(courses ?? persisted.courses), [courseId]: next };
  }
  return courses ? { ...persisted, courses } : persisted;
}

/** v7 → v8: re-key surface-keyed progress of the registry courses (see rekeyRegistryCourses). */
function migrateV7toV8(persisted: PersistedProgress): PersistedProgress {
  return rekeyRegistryCourses(persisted, V8_REKEYED_TARGETS);
}

/**
 * v8 → v9 (P4c): add `primerPassed` (courseId → true). A record already
 * present (re-import of a v9 backup routed through the chain) keeps its valid
 * entries. Idempotent; nothing else changes.
 */
function migrateV8toV9(persisted: PersistedProgress): PersistedProgress {
  return { ...persisted, primerPassed: normalizePrimerPassed(persisted.primerPassed) };
}

/** v9 → v10 (P4e): re-key ko and zh progress that v8 could not (their registries came later). */
function migrateV9toV10(persisted: PersistedProgress): PersistedProgress {
  return rekeyRegistryCourses(persisted, V10_REKEYED_TARGETS);
}

/** v10 → v11 (P5h): add `keepWarm` (a value already present is kept when it is a boolean). Idempotent. */
function migrateV10toV11(persisted: PersistedProgress): PersistedProgress {
  return { ...persisted, keepWarm: normalizeKeepWarm(persisted.keepWarm) };
}

/** v11 → v12 (P5a): add `memoryFits` (valid entries already present are kept). Idempotent. */
function migrateV11toV12(persisted: PersistedProgress): PersistedProgress {
  return { ...persisted, memoryFits: normalizeMemoryFits(persisted.memoryFits) };
}

/** v12 → v13 (P5i): add `encounters` and `storyRecall` (valid values already present are kept). Idempotent. */
function migrateV12toV13(persisted: PersistedProgress): PersistedProgress {
  return { ...persisted, encounters: normalizeEncounters(persisted.encounters), storyRecall: normalizeStoryRecall(persisted.storyRecall) };
}

/** Run every step from `fromVersion` up to `toVersion` (default: latest). */
export function migrateProgress(
  persisted: unknown,
  fromVersion: number,
  now: Date,
  toVersion: number = PERSIST_VERSION
): PersistedProgress {
  let state: unknown = persisted;
  if (fromVersion < 1 && toVersion >= 1) {
    checkFailureSeam(1);
    state = migrateV0toV1(state, now);
  }
  if (fromVersion < 2 && toVersion >= 2) {
    checkFailureSeam(2);
    state = migrateV1toV2(state as PersistedProgress);
  }
  if (fromVersion < 3 && toVersion >= 3) {
    checkFailureSeam(3);
    state = migrateV2toV3(state as PersistedProgress);
  }
  if (fromVersion < 4 && toVersion >= 4) {
    checkFailureSeam(4);
    state = migrateV3toV4(state as PersistedProgress);
  }
  if (fromVersion < 5 && toVersion >= 5) {
    checkFailureSeam(5);
    state = migrateV4toV5(state as PersistedProgress);
  }
  if (fromVersion < 6 && toVersion >= 6) {
    checkFailureSeam(6);
    state = migrateV5toV6(state as PersistedProgress);
  }
  if (fromVersion < 7 && toVersion >= 7) {
    checkFailureSeam(7);
    state = migrateV6toV7(state as PersistedProgress);
  }
  if (fromVersion < 8 && toVersion >= 8) {
    checkFailureSeam(8);
    state = migrateV7toV8(state as PersistedProgress);
  }
  if (fromVersion < 9 && toVersion >= 9) {
    checkFailureSeam(9);
    state = migrateV8toV9(state as PersistedProgress);
  }
  if (fromVersion < 10 && toVersion >= 10) {
    checkFailureSeam(10);
    state = migrateV9toV10(state as PersistedProgress);
  }
  if (fromVersion < 11 && toVersion >= 11) {
    checkFailureSeam(11);
    state = migrateV10toV11(state as PersistedProgress);
  }
  if (fromVersion < 12 && toVersion >= 12) {
    checkFailureSeam(12);
    state = migrateV11toV12(state as PersistedProgress);
  }
  if (fromVersion < 13 && toVersion >= 13) {
    checkFailureSeam(13);
    state = migrateV12toV13(state as PersistedProgress);
  }
  // v13 → v14 (P5c): own texts and words live in the learner store; the blob is unchanged.
  if (fromVersion < 14 && toVersion >= 14) checkFailureSeam(14);
  // v14 → v15 (P5j): valid trials already present are kept. Idempotent.
  if (fromVersion < 15 && toVersion >= 15) {
    checkFailureSeam(15);
    state = { ...(state as PersistedProgress), trials: normalizeTrials((state as PersistedProgress).trials) };
  }
  // v15 → v16 (P5e): valid notes already present are kept. Idempotent.
  if (fromVersion < 16 && toVersion >= 16) {
    checkFailureSeam(16);
    state = { ...(state as PersistedProgress), grammar: normalizeGrammar((state as PersistedProgress).grammar) };
  }
  // v16 → v17 (P5g): sound results already present are kept. Idempotent.
  if (fromVersion < 17 && toVersion >= 17) {
    checkFailureSeam(17);
    state = { ...(state as PersistedProgress), ear: normalizeEar((state as PersistedProgress).ear) };
  }
  // v17 → v18 (P3d(pt)): re-key pt progress that v8 could not (its registry came later). Idempotent.
  if (fromVersion < 18 && toVersion >= 18) {
    checkFailureSeam(18);
    state = rekeyRegistryCourses(state as PersistedProgress, V18_REKEYED_TARGETS);
  }
  return state as PersistedProgress;
}
