/**
 * Placement diagnostic runner (§73-80, §115-120): stage sessions on the
 * shared session engine (minimal feedback, "I don't know", no retries),
 * stage 2 only when stage 1 came back all-comfortable, then the pure
 * deterministic engine turns answers into a recommended starting lesson.
 * Learning memory is mutated by NOTHING here (§78); accepting a result
 * stores it in assessment state only (§81-83).
 */
import { Redirect, router } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";

import { useT } from "@/lib/i18n";
import { PlacementResults } from "@/components/assessment/placement-results";
import { SessionScreen } from "@/components/session/session-screen";
import { placementContent, placementEnginePlan } from "@/lib/assessment/content";
import {
  advanceToNextStage,
  answersFromSession,
  buildPlacementResult,
  recommendPlacement,
  type PlacementAnswers,
} from "@/lib/assessment/placement";
import { useCourseContent } from "@/lib/content";
import type { SessionController } from "@/lib/session/controller";
import { isListeningType, type ListeningSkips } from "@/lib/assessment/listening-skips";
import type { SessionMachineState } from "@/lib/session/reducer";
import { buildPlacementStageSessionDefinition } from "@/lib/session/sources";
import { probeSpeechCapabilityOnce } from "@/lib/speech/use-speech-session";
import { courseProfile, hasCapability } from "@/lib/course-profile";
import { useProgress } from "@/lib/store";

/**
 * First-attempt answers for a finished stage: true/false, null for IDK,
 * audio_unavailable for skips on audio-dependent steps (P7 §110).
 */
function stageAnswers(state: SessionMachineState): PlacementAnswers {
  const exerciseSteps = state.steps.filter((s) => s.type === "exercise");
  return answersFromSession({
    stepIds: exerciseSteps.map((s) => s.stepId),
    firstResults: state.firstResults,
    skipped: state.skipped,
    audioStepIds: new Set(
      exerciseSteps
        .filter((s) => isListeningType(s.exercise.type))
        .map((s) => s.stepId)
    ),
    speechStepIds: new Set(
      exerciseSteps
        .filter(
          (s) =>
            s.exercise.type === "speakProduction" || s.exercise.type === "speakRepetition"
        )
        .map((s) => s.stepId)
    ),
  });
}

/** Listening items of the stages that ran: skipped because the device could not play them, and answered. */
function placementListening(plan: ReturnType<typeof placementContent>, answers: PlacementAnswers): ListeningSkips {
  const outcomes = plan.stages
    .flatMap((stage) => stage.clusters.flatMap((cluster) => cluster.items))
    .filter((item) => isListeningType(item.exercise.type))
    .map((item) => answers[item.id]);
  return {
    skipped: outcomes.filter((a) => a === "audio_unavailable").length,
    answered: outcomes.filter((a) => typeof a === "boolean").length,
  };
}

/** Does this stage require scored speech capture? */
function stageNeedsSpeech(stage: ReturnType<typeof placementContent>["stages"][number]): boolean {
  return stage.clusters.some((cluster) =>
    cluster.items.some(
      (item) =>
        item.exercise.type === "speakProduction" || item.exercise.type === "speakRepetition"
    )
  );
}

/**
 * Rendered by SessionScreen when a stage finishes; merges the stage's
 * answers upward exactly once (an effect, never during render).
 */
function StageBridge({
  controller,
  onStageDone,
}: {
  controller: SessionController;
  onStageDone: (answers: PlacementAnswers) => void;
}) {
  const { state } = controller;
  useEffect(() => {
    onStageDone(stageAnswers(state));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

/**
 * Course guard (P0): this surface exists only for courses that have the
 * capability; a deep link while another course is active goes home instead
 * of routing evidence to a course the content does not describe.
 */
export default function PlacementRunScreen() {
  const activeCourseId = useProgress((s) => s.activeCourseId);
  if (!hasCapability(activeCourseId, "placement")) return <Redirect href="/" />;
  return <PlacementRunScreenBody courseId={activeCourseId} />;
}

function PlacementRunScreenBody({ courseId }: { courseId: string }) {
  const plan = placementContent(courseId);
  const enginePlan = useMemo(() => placementEnginePlan(courseId), [courseId]);
  const { getLesson } = useCourseContent(courseId);
  const profile = courseProfile(courseId);
  const { languageName } = useT();
  const progress = useProgress();

  const [stageIndex, setStageIndex] = useState(0);
  const [answers, setAnswers] = useState<PlacementAnswers>({});
  const [finished, setFinished] = useState(false);

  // Scored speech is capability-gated (P8 §22): probed once up front; a
  // speech stage on an incapable device is never administered — its items
  // record speech_unavailable, the estimate says not_estimated, and the
  // floor is never lowered by a device state. Until the probe resolves we
  // stay conservative (not eligible).
  const [speechEligible, setSpeechEligible] = useState(false);
  useEffect(() => {
    let live = true;
    void probeSpeechCapabilityOnce(profile.recognitionLocale).then((capability) => {
      if (live) setSpeechEligible(capability.scoredEligible);
    });
    return () => {
      live = false;
    };
  }, [profile.recognitionLocale]);

  const speechStages = useMemo(() => plan.stages.map(stageNeedsSpeech), [plan]);

  /**
   * Advance to the next RUNNABLE stage from `index` with `merged` answers:
   * speech stages an incapable device cannot administer are auto-marked
   * and passed over (pure logic in advanceToNextStage, P8 §22); when
   * nothing remains, the run is finished.
   */
  const advanceFrom = (index: number, merged: PlacementAnswers) => {
    const step = advanceToNextStage(enginePlan, index, merged, speechStages, speechEligible);
    setAnswers(step.answers);
    if (step.kind === "run") setStageIndex(step.stageIndex);
    else setFinished(true);
  };

  const stage = plan.stages[stageIndex];
  // One seed per run (Phase 10 Gate 3): captured at mount so the option
  // order of every stage is fixed for this sitting and differs next time.
  const [runSeed] = useState(() => `run${Date.now()}`);
  const definition = useMemo(
    () => buildPlacementStageSessionDefinition(courseId, stage, runSeed),
    [courseId, stage, runSeed]
  );

  if (finished) {
    const recommendation = recommendPlacement(enginePlan, answers);
    const recommendedRef = getLesson(recommendation.recommendedLessonId);
    const recommendedFloorIndex = recommendedRef?.globalIndex ?? 0;
    const storeResult = (acceptedFloorIndex: number) => {
      progress.setPlacementResult(
        buildPlacementResult({
          plan: enginePlan,
          answers,
          recommendedFloorIndex,
          completedAt: Date.now(),
        }),
        acceptedFloorIndex
      );
      router.replace("/");
    };
    return (
      <PlacementResults
        courseId={courseId}
        recommendation={recommendation}
        recommendedRef={recommendedRef}
        listening={placementListening(plan, answers)}
        targetLanguage={languageName(profile.targetCode, profile.targetLanguage)}
        onStartHere={() => storeResult(recommendedFloorIndex)}
        onStartFromBeginning={() => storeResult(0)}
      />
    );
  }

  return (
    <SessionScreen
      definition={definition}
      targetLanguage={languageName(profile.targetCode, profile.targetLanguage)}
      renderFinished={(controller) => (
        <StageBridge
          key={stage.id}
          controller={controller}
          onStageDone={(stageResult) => {
            advanceFrom(stageIndex, { ...answers, ...stageResult });
          }}
        />
      )}
    />
  );
}
