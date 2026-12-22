/**
 * Per-course artifact registry (P1b). The compiler generates one module per
 * course under src/content/artifacts/<courseId>.ts with STATIC imports of
 * that course's compiled artifacts (Metro needs static requires). Since
 * P3g they reach the app inside the course's bundle (src/lib/course-bundle.ts),
 * loaded on demand. Content modules (assessment, reception, speech, writing,
 * interaction, concepts, lexicon index) resolve their data through
 * `artifactsFor(courseId)` and treat a missing artifact as "no such
 * content for this course" — never as an error.
 */

import { courseBundle } from "./course-bundle";

export type CourseArtifacts = {
  ids?: unknown;
  lexiconIndex?: unknown;
  lexiconFallback?: unknown;
  concepts?: unknown;
  objectives?: unknown;
  checkpoints?: unknown;
  placement?: unknown;
  attainment?: unknown;
  claim?: unknown;
  listening?: unknown;
  reading?: unknown;
  /** clipId → bundled audio module (require()). */
  clipAssets?: Record<string, number>;
  speech?: unknown;
  writing?: unknown;
  scenarios?: unknown;
  examTracks?: unknown;
  dailyWords?: unknown;
  /** P5h: bridge links, word pairs with other courses, sound rules. */
  bridge?: unknown;
  /** P5e: grammar rules with their mistake detectors. */
  grammar?: unknown;
  /** P5b graded stories + assetKey → bundled sentence audio module. */
  stories?: unknown;
  storyAssets?: Record<string, number>;
  /** P5g: contrasts of the ear lab + clip key → bundled audio module. */
  ear?: unknown;
  earAssets?: Record<string, number>;
};

const EMPTY: CourseArtifacts = {};

/**
 * Test seam (P1c): artifacts of TEST-ONLY courses (compiled under
 * src/content/test-only, never bundled) are registered here by a test so
 * the synthetic language flows through the very same registry. Never
 * called by app code.
 */
const TEST_ARTIFACTS = new Map<string, CourseArtifacts>();

export function __registerCourseArtifactsForTests(courseId: string, artifacts: CourseArtifacts | null): void {
  if (artifacts === null) TEST_ARTIFACTS.delete(courseId);
  else TEST_ARTIFACTS.set(courseId, artifacts);
}

export function artifactsFor(courseId: string): CourseArtifacts {
  return TEST_ARTIFACTS.get(courseId) ?? courseBundle(courseId)?.artifacts ?? EMPTY;
}

/** Whether a course's artifacts are available now (loaded bundle or test registration). */
function artifactsReady(courseId: string): boolean {
  return TEST_ARTIFACTS.has(courseId) || courseBundle(courseId) !== undefined;
}

/** Small per-course memo for derived views (built once per course). */
export function memoByCourse<T>(build: (courseId: string) => T): (courseId: string) => T {
  const cache = new Map<string, T>();
  return (courseId) => {
    const hit = cache.get(courseId);
    if (hit !== undefined) return hit;
    const value = build(courseId);
    // P3g: never memoise the empty view of a course that is not loaded yet.
    if (artifactsReady(courseId)) cache.set(courseId, value);
    return value;
  };
}
