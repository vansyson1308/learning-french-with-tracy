/**
 * P5h: a short recognition check over given words: the reviews that keep another language warm, or a sample of the
 * words a second course shares with one the learner has. Answers go through the normal evidence gate.
 *
 * A session, its audio and its cards belong to the active course, so the words of another course are checked with that
 * course active; the course the learner came from is active again when they leave.
 */

import { Redirect, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { View } from "react-native";

import { SessionScreen } from "@/components/session/session-screen";
import { composeWordCheck } from "@/lib/bridge/keep-warm";
import { hasCourse, loadCourse } from "@/lib/course-bundle";
import { courseProfile } from "@/lib/course-profile";
import { dayString } from "@/lib/dates";
import { useT } from "@/lib/i18n";
import { syllabusWords } from "@/lib/learning/daily-words";
import type { SessionDefinition } from "@/lib/session/types";
import { useProgress } from "@/lib/store";

export default function WordsSessionRoute() {
  const { course, ids } = useLocalSearchParams<{ course?: string; ids?: string }>();
  const valid = typeof course === "string" && hasCourse(course) && typeof ids === "string" && ids.length > 0;
  const [from] = useState(() => useProgress.getState().activeCourseId);
  const ready = useProgress((s) => valid && s.activeCourseId === course && s.courses[course]?.cards !== undefined);

  useEffect(() => {
    if (!valid || course === from) return;
    let left = false;
    void loadCourse(course).then(() => {
      if (!left) useProgress.getState().setActiveCourse(course);
    });
    return () => {
      left = true;
      if (useProgress.getState().activeCourseId === course) useProgress.getState().setActiveCourse(from);
    };
  }, [valid, course, from]);

  if (!valid) return <Redirect href="/" />;
  if (!ready && course !== from) return <View testID="words-loading" />;
  return <WordsSession courseId={course} ids={ids} />;
}

function WordsSession({ courseId, ids }: { courseId: string; ids: string }) {
  const { t, languageName } = useT();
  const definition = useMemo<SessionDefinition>(
    () => ({
      kind: "review",
      courseId,
      lessonId: "srs",
      steps: composeWordCheck({ courseId, itemIds: ids.split(","), pool: syllabusWords(courseId), day: dayString(new Date()), prefix: "words" }),
      completion: "practice",
      evidenceSource: "review",
      trackMistakes: false,
      allowUndo: true,
      untaughtWords: true,
    }),
    [courseId, ids]
  );
  const code = courseProfile(courseId).targetCode;
  return <SessionScreen definition={definition} targetLanguage={languageName(code, code)} emptyMessage={t("today.allCaughtUp")} />;
}
