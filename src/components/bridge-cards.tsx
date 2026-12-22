/**
 * P5h: what the learner's other languages give today: words of this course they nearly know, and a few reviews that
 * keep the other language warm. Neither shows when there is nothing to offer.
 */
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { DuoButton } from "@/components/duo-button";
import { bridgeFor } from "@/lib/bridge/content";
import { pickKeepWarm, todayWords } from "@/lib/bridge/keep-warm";
import { nearlyKnown, NEAR_CARD_MIN } from "@/lib/bridge/near";
import { useOtherCourses } from "@/lib/bridge/other-courses";
import { courseProfile } from "@/lib/course-profile";
import { useT } from "@/lib/i18n";
import type { SessionStep } from "@/lib/session/types";
import { useProgress } from "@/lib/store";
import { makeThemedStyles, radius, useThemeColors } from "@/lib/theme";

export function BridgeCards({ steps }: { steps: readonly SessionStep[] }) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { t, languageName } = useT();
  const courseId = useProgress((s) => s.activeCourseId);
  const cards = useProgress((s) => s.courses[s.activeCourseId]?.cards);
  const keepWarm = useProgress((s) => s.keepWarm);
  const others = useOtherCourses();
  // The tab stays mounted for days: "today" is read again each time the learner comes back to it.
  const [now, setNow] = useState(() => Date.now());
  useFocusEffect(useCallback(() => setNow(Date.now()), []));
  const loaded = others.forCourse === courseId;

  const near = useMemo(() => (loaded ? nearlyKnown(bridgeFor(courseId), others.held, cards) : []), [loaded, courseId, others.held, cards]);
  const warm = useMemo(
    () => (loaded && keepWarm ? pickKeepWarm({ others: others.cards, glossCourses: others.glossCourses, today: { courseId, words: todayWords(steps, cards, now) }, now }) : null),
    [loaded, keepWarm, others.cards, others.glossCourses, courseId, cards, steps, now]
  );
  const warmName = warm ? languageName(courseProfile(warm.courseId).targetCode, warm.courseId) : "";

  return (
    <>
      {near.length >= NEAR_CARD_MIN ? (
        <View style={styles.card} testID="today-near">
          <View style={styles.header}>
            <Ionicons name="git-merge-outline" size={24} color={colors.indigo} />
            <Text style={styles.title}>{t("near.title", { n: near.length })}</Text>
          </View>
          <Text style={styles.body}>{t("near.card")}</Text>
          <DuoButton label={t("near.open")} variant="secondary" onPress={() => router.push("/near")} testID="today-near-open" />
        </View>
      ) : null}
      {warm ? (
        <View style={styles.card} testID="today-warm">
          <View style={styles.header}>
            <Ionicons name="flame-outline" size={24} color={colors.orange} />
            <Text style={styles.title}>{t("warm.title", { language: warmName })}</Text>
          </View>
          <Text style={styles.body}>{t("warm.body", { n: warm.itemIds.length })}</Text>
          <DuoButton
            label={t("warm.open")}
            variant="secondary"
            onPress={() => router.push({ pathname: "/session/words", params: { course: warm.courseId, ids: warm.itemIds.join(",") } })}
            testID="today-warm-open"
          />
        </View>
      ) : null}
    </>
  );
}

const useStyles = makeThemedStyles((colors) =>
  StyleSheet.create({
    card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 2, borderColor: colors.neutral200, padding: 16, gap: 14 },
    header: { flexDirection: "row", alignItems: "center", gap: 10 },
    title: { fontSize: 18, fontWeight: "800", color: colors.neutral700, flexShrink: 1 },
    body: { fontSize: 14, color: colors.textMuted, lineHeight: 20 },
  })
);
