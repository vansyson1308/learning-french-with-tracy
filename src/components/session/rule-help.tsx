/**
 * P5e: grammar rules inside a session. RuleBanner stands above a sentence to correct; RuleBox explains the rule a wrong
 * answer broke, with the Vietnamese beside the target language where the mistake comes from Vietnamese. Display only.
 */
import React from "react";
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { courseProfile } from "@/lib/course-profile";
import type { GrammarRule } from "@/lib/grammar/content";
import { useT } from "@/lib/i18n";
import type { ExerciseStep } from "@/lib/session/types";
import { makeThemedStyles, radius } from "@/lib/theme";

/** The two languages under each other, not side by side: long sentences stay readable at a large font size. */
export function RuleContrast({ courseId, contrast }: { courseId: string; contrast: NonNullable<GrammarRule["contrast"]> }) {
  const styles = useStyles();
  const { languageName } = useT();
  const profile = courseProfile(courseId);
  return (
    <View style={styles.contrast} testID="rule-contrast">
      <Text style={styles.label}>{languageName(profile.nativeCode, profile.nativeLanguage, "native")}</Text>
      <Text style={styles.sentence}>{contrast.native}</Text>
      <Text style={styles.label}>{languageName(profile.targetCode, profile.targetLanguage)}</Text>
      <Text style={styles.sentence}>{contrast.target}</Text>
      <Text style={styles.text}>{contrast.note}</Text>
    </View>
  );
}

/** Above the task: what to correct. The rule is named only while it is practised on its own and no review is counted. */
export function RuleBanner({ step, rule }: { step: ExerciseStep; rule: GrammarRule }) {
  const styles = useStyles();
  const { t } = useT();
  if (!step.rule) return null;
  const named = step.rule.kind === "repair" || (step.rule.kind === "block" && step.evidence?.srsRole !== "assessment");
  return (
    <View style={styles.banner} testID={`rule-banner-${step.rule.kind}`}>
      {step.rule.first ? (
        <Text style={styles.text} testID="rule-mix-note">
          {t("rules.mixNote")}
        </Text>
      ) : null}
      {named ? <Text style={styles.title}>{rule.title}</Text> : null}
      <Text style={styles.text}>{t("rules.wrongSentence")}</Text>
      <Text style={styles.sentence} testID="rule-wrong">
        {step.rule.wrong}
      </Text>
      <Text style={styles.text}>{t("rules.writeRight")}</Text>
    </View>
  );
}

/** In the footer after a wrong answer. It scrolls inside itself, so the button below never leaves the screen. */
export function RuleBox({ courseId, rule, near, again, children }: { courseId: string; rule: GrammarRule; /** The accepted answer the rule is about, when another one is shown above. */ near: string | null; /** A sentence to write follows. */ again: boolean; children?: React.ReactNode }) {
  const styles = useStyles();
  const { t } = useT();
  const { height } = useWindowDimensions();
  return (
    <ScrollView style={[styles.box, { maxHeight: Math.round(height * 0.32) }]} contentContainerStyle={styles.boxBody} testID="rule-box">
      {near !== null ? (
        <View testID="rule-near">
          <Text style={styles.label}>{t("rules.near")}</Text>
          <Text style={styles.sentence}>{near}</Text>
        </View>
      ) : null}
      <Text style={styles.label}>{t("rules.inAnswer")}</Text>
      <Text style={styles.title}>{rule.title}</Text>
      <Text style={styles.text}>{rule.explain}</Text>
      {rule.contrast ? <RuleContrast courseId={courseId} contrast={rule.contrast} /> : null}
      {again ? <Text style={styles.text}>{t("rules.writeNext")}</Text> : null}
      {children}
    </ScrollView>
  );
}

const useStyles = makeThemedStyles((colors) =>
  StyleSheet.create({
    banner: { gap: 6, padding: 14, marginBottom: 16, borderRadius: radius.md, borderWidth: 2, borderColor: colors.neutral200, backgroundColor: colors.surface },
    box: { flexGrow: 0, borderRadius: radius.md, backgroundColor: colors.surface },
    boxBody: { gap: 6, padding: 14 },
    contrast: { gap: 2, paddingLeft: 10, borderLeftWidth: 3, borderLeftColor: colors.skyDark },
    label: { fontSize: 13, lineHeight: 18, fontWeight: "700", color: colors.textMuted },
    title: { fontSize: 17, lineHeight: 24, fontWeight: "800", color: colors.text },
    sentence: { fontSize: 16, lineHeight: 24, fontWeight: "600", color: colors.text },
    text: { fontSize: 15, lineHeight: 22, color: colors.textMuted },
  })
);
