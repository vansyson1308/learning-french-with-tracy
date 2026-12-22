/** P5g "Phòng luyện tai": the sounds of this course a Vietnamese ear tends to merge, and where the learner stands. */
import { Ionicons } from "@expo/vector-icons";
import { Redirect, router } from "expo-router";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CloseButton } from "@/components/close-button";
import { earContrasts } from "@/lib/ear/content";
import { nextStep, SESSIONS_TO_PROBE, type EarStep } from "@/lib/ear/progress";
import { useT, type MessageKey } from "@/lib/i18n";
import { useProgress } from "@/lib/store";
import { makeThemedStyles, radius, useThemeColors } from "@/lib/theme";

const STATUS: Record<EarStep["step"], MessageKey> = {
  diagnose: "ear.list.diagnose", hearsIt: "ear.list.hearsIt", probe: "ear.list.probe", train: "ear.list.train", tomorrow: "ear.list.tomorrow", waitLater: "ear.list.waitLater", finished: "ear.list.finished",
};

export default function EarLabScreen() {
  const styles = useStyles();
  const colors = useThemeColors();
  const { t } = useT();
  const courseId = useProgress((s) => s.activeCourseId);
  const ear = useProgress((s) => s.ear);
  const contrasts = earContrasts(courseId);
  if (contrasts.length === 0) return <Redirect href="/practice" />;
  const now = new Date().getTime();

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
      <View style={styles.topBar}>
        <CloseButton />
      </View>
      <ScrollView contentContainerStyle={styles.body} testID="ear-screen">
        <Text style={styles.title} accessibilityRole="header">
          {t("ear.title")}
        </Text>
        <Text style={styles.text}>{t("ear.intro")}</Text>
        <Text style={styles.text}>{t("ear.needsSound")}</Text>
        {contrasts.map((contrast) => {
          const step = nextStep(ear, contrast.id, now);
          return (
            <Pressable key={contrast.id} onPress={() => router.push({ pathname: "/ear/[id]", params: { id: contrast.id } })} accessibilityRole="button" style={styles.card} testID={`ear-contrast-${contrast.id}`}>
              <View style={styles.grow}>
                <Text style={styles.name}>{contrast.name}</Text>
                <Text style={styles.text}>{t(STATUS[step.step], step.step === "train" ? { n: step.session, of: Math.max(step.session, SESSIONS_TO_PROBE) } : {})}</Text>
                {contrast.synthetic ? <Text style={styles.badge}>{t("ear.synthetic")}</Text> : null}
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
            </Pressable>
          );
        })}
        <Text style={styles.hint}>{t("ear.apart")}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = makeThemedStyles((colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    topBar: { flexDirection: "row", paddingHorizontal: 10, paddingVertical: 8 },
    body: { padding: 20, gap: 12, paddingBottom: 60 },
    title: { fontSize: 26, lineHeight: 34, fontWeight: "800", color: colors.neutral700 },
    text: { fontSize: 15, lineHeight: 22, color: colors.textMuted },
    hint: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
    card: { flexDirection: "row", alignItems: "center", gap: 10, padding: 16, borderWidth: 2, borderColor: colors.neutral200, borderRadius: radius.md, backgroundColor: colors.surface },
    grow: { flex: 1, gap: 6 },
    name: { fontSize: 18, lineHeight: 25, fontWeight: "800", color: colors.neutral700 },
    badge: { alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: colors.neutral300, borderRadius: radius.md, fontSize: 13, fontWeight: "700", color: colors.textMuted },
  })
);
