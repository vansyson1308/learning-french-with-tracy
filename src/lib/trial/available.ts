import { bridgeFor } from "../bridge/content";
import { hasCapability } from "../course-profile";

import { TRIAL_IDS, type TrialId } from "./trial";

/** What this course can compare: a guess needs a bridge to Vietnamese or English, the others need stories. */
export function trialsOf(courseId: string): TrialId[] {
  if (!hasCapability(courseId, "fsrs")) return [];
  return TRIAL_IDS.filter((id) => (id === "predict" ? bridgeFor(courseId) !== null : hasCapability(courseId, "stories")));
}
