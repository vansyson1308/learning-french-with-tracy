/**
 * P5c: a short session over words of an own text: the course words the learner picked there (`picked`, taught and asked
 * like the words of a story), or, without `picked`, the words the learner added that are due. Undo is offered for
 * course words only: a word of the learner's own has no review log to go back in.
 */
import { Redirect, useLocalSearchParams } from "expo-router";
import React, { useMemo } from "react";

import { SessionScreen } from "@/components/session/session-screen";
import { courseProfile } from "@/lib/course-profile";
import { dayString } from "@/lib/dates";
import { useT } from "@/lib/i18n";
import { syllabusWords } from "@/lib/learning/daily-words";
import { lexemeMetaFor } from "@/lib/learning/lexicon-index";
import { ownTextsOffered } from "@/lib/own-text/course-text";
import { ownLibrary, useOwnLibrary } from "@/lib/own-text/library";
import { dueOwnWords } from "@/lib/own-text/own-words";
import { composeOwnWords, composeTextWords } from "@/lib/own-text/review";
import type { SessionDefinition } from "@/lib/session/types";
import { useProgress } from "@/lib/store";

export default function OwnWordsSessionRoute() {
  const { text, picked } = useLocalSearchParams<{ text?: string; picked?: string }>();
  const courseId = useProgress((s) => s.activeCourseId);
  const { ready } = useOwnLibrary();
  const { t, languageName } = useT();
  const { targetCode, targetLanguage } = courseProfile(courseId);
  const course = typeof picked === "string" && picked.length > 0;

  const definition = useMemo<SessionDefinition>(() => {
    // Frozen at entry: our own answers never compose the session anew.
    const common = { courseId, pool: syllabusWords(courseId), day: dayString(new Date()) };
    const steps = course
      ? composeTextWords({ ...common, textId: text ?? "", picked: picked.split(","), cards: useProgress.getState().courses[courseId]?.cards, lookup: (id) => lexemeMetaFor(courseId, id) })
      : composeOwnWords({ ...common, words: dueOwnWords(ownLibrary().words.filter((w) => w.lang === targetCode)) });
    return {
      kind: course ? "story" : "review",
      courseId,
      lessonId: course ? "story" : "srs",
      steps,
      completion: "practice",
      evidenceSource: course ? "story" : "review",
      trackMistakes: false,
      allowUndo: course,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId, text, picked, ready]);

  if (!ownTextsOffered(courseId)) return <Redirect href="/" />;
  if (!ready) return null;
  return <SessionScreen definition={definition} targetLanguage={languageName(targetCode, targetLanguage)} emptyMessage={t("ownText.nothingDue")} />;
}
