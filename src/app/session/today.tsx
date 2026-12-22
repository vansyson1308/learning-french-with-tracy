/**
 * TODAY session route (Phase 3) — a thin adapter like lesson/[id]: freeze a
 * plan from a state snapshot at entry, wrap it in a SessionDefinition, and
 * render the shared SessionScreen. Distinct route on purpose (§54): TODAY
 * is not another magic lesson id, and it runs outside the tab bar (§53).
 */

import { Redirect, useLocalSearchParams } from "expo-router";
import React, { useMemo } from "react";

import { useT } from "@/lib/i18n";
import { SessionScreen } from "@/components/session/session-screen";
import type { TodaySummaryStats } from "@/components/session/session-summary";
import { bridgeFor } from "@/lib/bridge/content";
import { heldElsewhere } from "@/lib/bridge/other-courses";
import { courseProfile, hasCapability } from "@/lib/course-profile";
import { useCourseContent } from "@/lib/content";
import { dueReviewQueue } from "@/lib/learning/engine";
import { listenWordClipIndex } from "@/lib/reception/content";
import { speakExerciseIndex } from "@/lib/speech/content";
import { dailyWordCandidates, syllabusWords } from "@/lib/learning/daily-words";
import {
  composeTodayFromSnapshot,
  TODAY_PRESETS,
  type TodayPlan,
  type TodayPreset,
} from "@/lib/learning/today";
import { firstAttemptAccuracy } from "@/lib/session/reducer";
import type { SessionDefinition } from "@/lib/session/types";
import { assessmentFor, useProgress, XP_PER_LESSON } from "@/lib/store";

function isPreset(value: unknown): value is TodayPreset {
  return typeof value === "string" && value in TODAY_PRESETS;
}

export default function TodaySessionRoute() {
  const { preset: presetParam, speak: speakParam } = useLocalSearchParams<{
    preset?: string;
    speak?: string;
  }>();
  const activeCourseId = useProgress((s) => s.activeCourseId);
  const { pack } = useCourseContent(activeCourseId);
  const { t, languageName } = useT();

  const { definition, plan } = useMemo<{
    definition: SessionDefinition;
    plan: TodayPlan;
  }>(() => {
    // Frozen at entry (§17/§56): the plan is composed once from a snapshot;
    // store writes during the session — including our own evidence — never
    // recompose it, and AppState changes don't touch this memo at all.
    const state = useProgress.getState();
    const course = state.courses[state.activeCourseId];
    const preset = isPreset(presetParam) ? presetParam : "regular";
    const plan = composeTodayFromSnapshot({
      courseId: state.activeCourseId,
      pack,
      completedLessons: course?.completedLessons ?? {},
      cards: course?.cards,
      preset,
      placementFloor: assessmentFor(state, state.activeCourseId).placementFloor,
      listenClips: listenWordClipIndex(state.activeCourseId),
      // "Can't speak now" (P8 §17): speak=0 composes a fully silent session;
      // the due speak cards stay honestly in the backlog.
      speakExercises: speakParam === "0" ? undefined : speakExerciseIndex(state.activeCourseId),
      // P3e daily new words: unlocked syllabus lexemes, the learner's number a day.
      dailyWords: dailyWordCandidates({
        courseId: state.activeCourseId,
        pack,
        completedLessons: course?.completedLessons ?? {},
        placementFloor: assessmentFor(state, state.activeCourseId).placementFloor,
        cards: course?.cards,
      }),
      dailyNewWords: state.dailyNewWords,
      lexiconWords: syllabusWords(state.activeCourseId),
      // P5h: a guess before a word that Hán-Việt or English already half gives away.
      bridge: bridgeFor(state.activeCourseId),
      heldElsewhere: heldElsewhere(state.activeCourseId),
    });
    return {
      plan,
      definition: {
        kind: "today",
        courseId: state.activeCourseId,
        lessonId: "today",
        steps: plan.steps,
        completion: "today",
        evidenceSource: "today",
        trackMistakes: false,
        allowUndo: true,
      },
    };
    // Snapshot semantics: only a fresh navigation composes a fresh session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presetParam, speakParam, activeCourseId]);

  if (!hasCapability(activeCourseId, "dailySession")) {
    return <Redirect href="/" />;
  }

  return (
    <SessionScreen
      definition={definition}
      targetLanguage={languageName(courseProfile(activeCourseId).targetCode, pack.targetLanguage)}
      emptyMessage={t("today.allCaughtUp")}
      buildTodayStats={(controller): TodaySummaryStats => {
        const live = useProgress.getState().courses[definition.courseId];
        // Accuracy over designated assessments only (§64): mixed practice
        // and the finale game are reinforcement, not retrieval measurement.
        const assessmentStepIds = new Set(
          definition.steps
            .filter(
              (s) => s.type === "exercise" && s.evidence?.srsRole === "assessment"
            )
            .map((s) => s.stepId)
        );
        const firsts = Object.entries(controller.state.firstResults).filter(([id]) =>
          assessmentStepIds.has(id)
        );
        return {
          reviewsCompleted: plan.reviewCount,
          newWordsIntroduced: plan.newCount,
          firstAttemptAccuracy:
            firsts.length === 0
              ? firstAttemptAccuracy(controller.state)
              : firsts.filter(([, ok]) => ok).length / firsts.length,
          xpEarned: Math.min(controller.assessmentsCompleted, XP_PER_LESSON),
          remainingBacklog: dueReviewQueue(definition.courseId, live?.cards).length,
        };
      }}
    />
  );
}
