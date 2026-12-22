/**
 * P5h "N từ bạn gần như đã biết": words of this course whose twin the learner holds in another language. They are not
 * counted as known: a sample is asked, and only an answer moves a word.
 */
import React, { useMemo, useState } from "react";
import { router } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CloseButton } from "@/components/close-button";
import { DuoButton } from "@/components/duo-button";
import { bridgeFor } from "@/lib/bridge/content";
import { nearlyKnown, nearSample } from "@/lib/bridge/near";
import { useOtherCourses } from "@/lib/bridge/other-courses";
import { dayString } from "@/lib/dates";
import { useT } from "@/lib/i18n";
import { surfaceFor } from "@/lib/learning/ids";
import { lexemeMetaFor } from "@/lib/learning/lexicon-index";
import { targetCodeOfCourse } from "@/lib/persistence/learner-types";
import { useProgress } from "@/lib/store";
import { makeThemedStyles, radius } from "@/lib/theme";

const SHOWN = 12;

export default function NearScreen() {
  const styles = useStyles();
  const { t } = useT();
  const courseId = useProgress((s) => s.activeCourseId);
  const cards = useProgress((s) => s.courses[s.activeCourseId]?.cards);
  const others = useOtherCourses();
  const [day] = useState(() => dayString(new Date()));
  const near = useMemo(() => (others.forCourse === courseId ? nearlyKnown(bridgeFor(courseId), others.held, cards) : []), [others, courseId, cards]);
  const surfaceOfTwin = (id: string) => {
    const other = Object.keys(others.cards).find((c) => id.startsWith(`${targetCodeOfCourse(c)}:`));
    return other === undefined ? undefined : surfaceFor(other, id);
  };

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
      <View style={styles.topBar}>
        <CloseButton />
      </View>
      <ScrollView contentContainerStyle={styles.body} testID="near-screen">
        <Text style={styles.title}>{t("near.title", { n: near.length })}</Text>
        <Text style={styles.text}>{t("near.body")}</Text>
        {near.slice(0, SHOWN).map(({ itemId, via }) => (
          <View key={itemId} style={styles.row}>
            <Text style={styles.twin}>{surfaceOfTwin(via) ?? ""}</Text>
            <Text style={styles.arrow}>→</Text>
            <Text style={styles.word}>{lexemeMetaFor(courseId, itemId)?.surface ?? ""}</Text>
          </View>
        ))}
        {near.length > 0 ? (
          <DuoButton
            label={t("near.check", { n: nearSample(near, day).length })}
            onPress={() => router.replace({ pathname: "/session/words", params: { course: courseId, ids: nearSample(near, day).join(",") } })}
            testID="near-check"
          />
        ) : (
          <Text style={styles.text}>{t("near.none")}</Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = makeThemedStyles((colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    topBar: { flexDirection: "row", paddingHorizontal: 10, paddingVertical: 8 },
    body: { padding: 20, gap: 12, paddingBottom: 60 },
    title: { fontSize: 26, fontWeight: "800", color: colors.neutral700 },
    text: { fontSize: 15, lineHeight: 22, color: colors.textMuted },
    row: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderWidth: 2, borderColor: colors.neutral200, borderRadius: radius.md, backgroundColor: colors.surface },
    twin: { flex: 1, fontSize: 17, fontWeight: "600", color: colors.textMuted, textAlign: "right" },
    arrow: { fontSize: 16, color: colors.textMuted },
    word: { flex: 1, fontSize: 19, fontWeight: "800", color: colors.neutral700 },
  })
);
