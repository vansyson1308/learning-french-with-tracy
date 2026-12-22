/**
 * The TODAY plan of the current state: one place for the Today tab's preview and for the session itself, so the counts
 * on the tab are those of the session the button opens (§31).
 */
import { bridgeFor } from "../bridge/content";
import { todayRuleSteps } from "../grammar/practice";
import { heldElsewhere } from "../bridge/other-courses";
import { listenWordClipIndex } from "../reception/content";
import { speakExerciseIndex } from "../speech/content";
import { justLookedUp, lookedUpWords } from "../stories/encounters";
import { assessmentFor, useProgress } from "../store";
import { returning } from "../streak";
import type { Pack } from "../types";

import { confusionToContrast } from "./confusions";
import { dailyWordCandidates, syllabusWords } from "./daily-words";
import { composeTodayFromSnapshot, type TodayPlan, type TodayPreset } from "./today";

export function todayPlanOf(
  state: Pick<ReturnType<typeof useProgress.getState>, "activeCourseId" | "courses" | "assessmentByTarget" | "dailyNewWords" | "lastActiveDay" | "activeDays" | "encounters" | "reviewLog" | "trials" | "grammar">,
  pack: Pack,
  options: { preset: TodayPreset; speak: boolean }
): TodayPlan {
  const courseId = state.activeCourseId;
  const course = state.courses[courseId];
  const completedLessons = course?.completedLessons ?? {};
  // P5a: after a pause the short session is the small way back.
  const comeback = options.preset === "short" && returning(state, new Date()) === "back";
  const placementFloor = assessmentFor(state, courseId).placementFloor;
  return composeTodayFromSnapshot({
    courseId,
    pack,
    completedLessons,
    cards: course?.cards,
    preset: options.preset,
    comeback,
    placementFloor,
    listenClips: listenWordClipIndex(courseId),
    // "Can't speak now" (P8 §17): a fully silent session; the due speak cards stay honestly in the backlog.
    speakExercises: options.speak ? speakExerciseIndex(courseId) : undefined,
    // P3e daily new words: unlocked syllabus lexemes, the learner's number a day.
    dailyWords: dailyWordCandidates({ courseId, pack, completedLessons, placementFloor, cards: course?.cards }),
    dailyNewWords: state.dailyNewWords,
    lexiconWords: syllabusWords(courseId),
    // P5h: a guess before a word that Hán-Việt or English already half gives away.
    bridge: bridgeFor(courseId),
    heldElsewhere: heldElsewhere(courseId),
    predictTrial: state.trials.predict,
    lookedUp: lookedUpWords(state.encounters ?? [], courseId, course?.cards, Date.now()),
    justLookedUp: justLookedUp(state.encounters ?? [], courseId, Date.now()),
    confusion: confusionToContrast(state.reviewLog, courseId),
    // P5e: grammar rules wait while the learner finds the way back.
    ruleSteps: comeback ? undefined : todayRuleSteps({ courseId, cards: course?.cards, notes: state.grammar, now: Date.now() }),
  });
}
