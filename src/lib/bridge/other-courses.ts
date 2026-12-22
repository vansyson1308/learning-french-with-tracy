/**
 * P5h: the cards of the learner's OTHER languages. The app keeps only the active course's cards in memory, so the
 * bridge reads the others from the learner store on this device, once per course switch and after a backup is imported,
 * and keeps them here. Nothing
 * is written, and nothing leaves the device. Until they are loaded there are no cross-course guesses.
 */
import { create } from "zustand";

import { hasCourse, loadCourse } from "../course-bundle";
import { allCourseProfiles, courseProfile, hasCapability } from "../course-profile";
import { loadCourseLearnerSlice } from "../persistence/learner";
import { targetCodeOfCourse } from "../persistence/learner-types";
import type { FsrsCardState } from "../learning/scheduler";

import { heldWords } from "./near";

type Loaded = { forCourse: string | null; cards: Record<string, Record<string, FsrsCardState>>; glossCourses: Record<string, string>; held: ReadonlySet<string> };
const EMPTY: Loaded = { forCourse: null, cards: {}, glossCourses: {}, held: new Set() };

export const useOtherCourses = create<Loaded>()(() => EMPTY);

type Started = Readonly<Record<string, { completedLessons?: Record<string, unknown>; xp?: number } | undefined>>;

/** A course learned only through Today finishes no lesson of the path, but it has points. */
const started = (course: Started[string]) => Object.keys(course?.completedLessons ?? {}).length > 0 || (course?.xp ?? 0) > 0;

/** The learner's other started courses, one per language (cards are shared per language, D-4). */
export function otherStartedCourses(activeCourseId: string, courses: Started): string[] {
  const seen = new Set([targetCodeOfCourse(activeCourseId)]);
  return Object.keys(courses)
    .filter((id) => hasCapability(id, "fsrs") && started(courses[id]))
    .filter((id) => {
      const target = targetCodeOfCourse(id);
      return seen.has(target) ? false : (seen.add(target), true);
    });
}

/** The course of the same language whose glosses are in the language of the active course's glosses. */
export function glossCourseFor(courseId: string, activeCourseId: string): string | undefined {
  const native = courseProfile(activeCourseId).nativeCode;
  if (courseProfile(courseId).nativeCode === native) return courseId;
  const target = targetCodeOfCourse(courseId);
  return allCourseProfiles().find((p) => p.role === undefined && p.nativeCode === native && p.targetCode === target && hasCourse(p.id))?.id;
}

let newest = 0;

/** What was read is no longer true: the learner's data was replaced. A load that still runs is dropped. */
export function forgetOtherCourses(): void {
  newest += 1;
  useOtherCourses.setState(EMPTY);
}

export async function loadOtherCourses(activeCourseId: string, courses: Started): Promise<void> {
  const mine = ++newest;
  try {
    const cards: Loaded["cards"] = {};
    const glossCourses: Loaded["glossCourses"] = {};
    for (const id of otherStartedCourses(activeCourseId, courses)) {
      // The due queue and the glosses of that course need its bundle (P3g).
      await loadCourse(id);
      const gloss = glossCourseFor(id, activeCourseId);
      if (gloss !== undefined) {
        await loadCourse(gloss);
        glossCourses[id] = gloss;
      }
      cards[id] = (await loadCourseLearnerSlice(id)).cards;
    }
    // The learner switched course meanwhile, or a later load has begun: that one is right.
    if (mine !== newest) return;
    useOtherCourses.setState({ forCourse: activeCourseId, cards, glossCourses, held: heldWords(Object.fromEntries(Object.entries(cards).map(([id, c]) => [id, { cards: c }]))) });
  } catch (error) {
    console.warn("bridge: could not read the other courses", error);
  }
}

const NONE: ReadonlySet<string> = new Set();

/** Words held in other languages, when they were loaded for this course. */
export function heldElsewhere(courseId: string): ReadonlySet<string> {
  const s = useOtherCourses.getState();
  return s.forCourse === courseId ? s.held : NONE;
}
