import { hasCapability } from "../course-profile";
import { assessmentFor, type useProgress } from "../store";
import type { LearnerSoFar } from "./sentences";

/** What "Nói theo" reads of the learner's progress in the active course. It only reads. */
export function shadowLearner(state: ReturnType<typeof useProgress.getState>): LearnerSoFar {
  const { completedLessons, mistakes, cards } = state.course();
  const placed = hasCapability(state.activeCourseId, "placement");
  return { completedLessons, mistakes, cards, encounters: state.encounters, placementFloor: placed ? assessmentFor(state, state.activeCourseId).placementFloor : 0 };
}
