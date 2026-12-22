/**
 * P5h: the cards of the learner's OTHER languages. The app keeps only the active course's cards in memory, so the
 * bridge reads the others from the learner store on this device, once per course switch, and keeps them here. Nothing
 * is written, and nothing leaves the device. Until they are loaded there are no cross-course guesses.
 */
import { create } from "zustand";

import { loadCourse } from "../course-bundle";
import { hasCapability } from "../course-profile";
import { loadCourseLearnerSlice } from "../persistence/learner";
import { targetCodeOfCourse } from "../persistence/learner-types";
import type { FsrsCardState } from "../learning/scheduler";

import { heldWords } from "./near";

type Loaded = { forCourse: string | null; cards: Record<string, Record<string, FsrsCardState>>; held: ReadonlySet<string> };
const EMPTY: Loaded = { forCourse: null, cards: {}, held: new Set() };

export const useOtherCourses = create<Loaded>()(() => EMPTY);

type Started = Readonly<Record<string, { completedLessons?: Record<string, unknown> } | undefined>>;

/** The learner's other started courses, one per language (cards are shared per language, D-4). */
export function otherStartedCourses(activeCourseId: string, courses: Started): string[] {
  const seen = new Set([targetCodeOfCourse(activeCourseId)]);
  return Object.keys(courses)
    .filter((id) => hasCapability(id, "fsrs") && Object.keys(courses[id]?.completedLessons ?? {}).length > 0)
    .filter((id) => {
      const target = targetCodeOfCourse(id);
      return seen.has(target) ? false : (seen.add(target), true);
    });
}

export async function loadOtherCourses(activeCourseId: string, courses: Started): Promise<void> {
  try {
    const cards: Loaded["cards"] = {};
    for (const id of otherStartedCourses(activeCourseId, courses)) {
      // The due queue and the glosses of that course need its bundle (P3g).
      await loadCourse(id);
      cards[id] = (await loadCourseLearnerSlice(id)).cards;
    }
    useOtherCourses.setState({ forCourse: activeCourseId, cards, held: heldWords(Object.fromEntries(Object.entries(cards).map(([id, c]) => [id, { cards: c }]))) });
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
