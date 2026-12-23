/**
 * TODAY tab (Phase 3, for courses with the dailySession capability): one screen whose whole job is removing
 * decision fatigue — an honest preview of today's guided session and one
 * button to start it. The tab itself is hidden for courses without the
 * dailySession capability; direct navigation redirects home.
 */

import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Redirect, router } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useT } from "@/lib/i18n";
import { BridgeCards } from "@/components/bridge-cards";
import { DuoButton } from "@/components/duo-button";
import { Flag } from "@/components/flag";
import { loadOtherCourses, useOtherCourses } from "@/lib/bridge/other-courses";
import { earContrast, earContrasts } from "@/lib/ear/content";
import { suggestion } from "@/lib/ear/progress";
import { SESSION_MS } from "@/lib/ear/training";
import { courseProfile, hasCapability } from "@/lib/course-profile";
import { useCourseContent } from "@/lib/content";
import { storyList } from "@/lib/stories/content";
import { storiesReadLately } from "@/lib/stories/encounters";
import { todayStorySuggestion } from "@/lib/stories/selection";
import {
  TODAY_PRESETS,
  type TodayPreset,
} from "@/lib/learning/today";
import { todayPlanOf } from "@/lib/learning/today-snapshot";
import { BACKLOG_SHOWN_MAX } from "@/lib/learning/memory-view";
import { useProgress } from "@/lib/store";
import { returning, streakStatus } from "@/lib/streak";
import { makeThemedStyles, radius, useThemeColors } from "@/lib/theme";

const PRESET_ORDER: TodayPreset[] = ["short", "regular", "long"];

export default function TodayScreen() {
  const colors = useThemeColors();
  const styles = useStyles();
  const { t, languageName } = useT();
  // Targeted selectors (§89): the preview re-renders only when the active
  // course's progress, the streak fields, or the course id change.
  const activeCourseId = useProgress((s) => s.activeCourseId);
  const course = useProgress((s) => s.courses[s.activeCourseId]);
  const lastActiveDay = useProgress((s) => s.lastActiveDay);
  const activeDays = useProgress((s) => s.activeDays);
  const storedStreak = useProgress((s) => s.streak);
  const status = streakStatus({ streak: storedStreak, lastActiveDay, activeDays }, new Date());
  const streak = status.kind === "running" ? status.days : 0;
  const streakLabel = status.kind === "resting" ? t("streak.resting") : t("today.streakLabel", { n: streak });
  // P5a: after a pause the first session is small, and nothing missed is counted.
  const back = returning({ lastActiveDay, activeDays }, new Date());
  const { pack } = useCourseContent(activeCourseId);
  const langName = languageName(courseProfile(activeCourseId).targetCode, pack.targetLanguage);
  const [chosen, setPreset] = useState<TodayPreset | null>(null);
  const preset = chosen ?? (back === "back" ? "short" : "regular");
  // "Can't speak now" (P8 §17): per-visit choice — off composes a fully
  // silent session; the due speak cards stay honestly in the backlog.
  const [speakEnabled, setSpeakEnabled] = useState(true);

  // P5h: the learner's other languages feed the guesses and the "keep warm" card; read once per course, and again after an import.
  const learnerReady = useProgress((s) => s.learnerReady);
  useEffect(() => {
    if (learnerReady) void loadOtherCourses(activeCourseId, useProgress.getState().courses);
  }, [activeCourseId, learnerReady]);

  // Preview from the ACTUAL composed plan (§31) — recomputed when reviews
  // or lesson progress change, deterministic within a day for equal state.
  const assessmentByTarget = useProgress((s) => s.assessmentByTarget);
  const dailyNewWords = useProgress((s) => s.dailyNewWords);
  const encounters = useProgress((s) => s.encounters);
  const reviewLog = useProgress((s) => s.reviewLog);
  const trials = useProgress((s) => s.trials);
  const grammar = useProgress((s) => s.grammar);
  const others = useOtherCourses((s) => s.forCourse);
  const planWith = useCallback(
    (speak: boolean) => todayPlanOf({ activeCourseId, courses: { [activeCourseId]: course }, assessmentByTarget, dailyNewWords, lastActiveDay, activeDays, encounters, reviewLog, trials, grammar }, pack, { preset, speak }),
    // `others`: the plan reads the words held in other courses once they are loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeCourseId, pack, course, preset, assessmentByTarget, dailyNewWords, lastActiveDay, activeDays, encounters, reviewLog, trials, grammar, others]
  );
  const plan = useMemo(() => planWith(speakEnabled), [planWith, speakEnabled]);
  // The toggle appears only when speaking would actually be in the plan.
  const speakAvailable = useMemo(() => (speakEnabled ? plan : planWith(true)).speakCount > 0, [plan, planWith, speakEnabled]);

  // P5g: at most once a week, and only when a check of the learner said there is something to train.
  const ear = useProgress((s) => s.ear);
  const earId = learnerReady && hasCapability(activeCourseId, "ear") ? suggestion(ear, earContrasts(activeCourseId).map((c) => c.id), new Date().getTime()) : null;
  const earPick = earId === null ? undefined : earContrast(activeCourseId, earId);
  useEffect(() => {
    if (earId !== null) useProgress.getState().markEarSuggested();
  }, [earId]);

  if (!hasCapability(activeCourseId, "dailySession")) {
    return <Redirect href="/" />;
  }

  const caughtUp = plan.steps.length === 0;
  const now = new Date().getTime();
  const storySuggestion = hasCapability(activeCourseId, "stories")
    ? todayStorySuggestion(storyList(activeCourseId), course?.cards, now, storiesReadLately(encounters, activeCourseId, now))
    : null;
  const storyPick = storySuggestion?.kind === "story" ? storySuggestion.pick : null;

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.heading}>{t("today.title")}</Text>
        <View style={styles.courseRow}>
          <Flag courseId={activeCourseId} size={20} />
          <Text style={styles.courseLabel}>{langName}</Text>
          <View style={styles.streakChip} accessibilityLabel={streakLabel} testID="today-streak">
            <MaterialCommunityIcons name="fire" size={18} color={status.kind === "resting" ? colors.neutral300 : colors.orange} />
            <Text style={[styles.streakText, status.kind === "resting" && { color: colors.textMuted }]}>{status.kind === "resting" ? streakLabel : streak}</Text>
          </View>
        </View>

        {caughtUp ? (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="checkmark-circle" size={24} color={colors.green} />
              <Text style={styles.cardTitle}>{t("today.caughtUpTitle")}</Text>
            </View>
            <Text style={styles.cardSubtitle}>{t("today.caughtUpBody")}</Text>
            <DuoButton label={t("today.continueLearning")} onPress={() => router.push("/")} />
            <DuoButton
              label={t("today.practice")}
              variant="secondary"
              onPress={() => router.push("/practice")}
            />
          </View>
        ) : (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="sunny" size={24} color={colors.amber} />
              <Text style={styles.cardTitle}>{back === "back" ? t("today.backTitle") : t("today.yourSession")}</Text>
            </View>
            {plan.comeback ? <Text style={styles.cardSubtitle} testID="today-back">{t("today.backBody")}</Text> : null}

            <View style={styles.previewRow}>
              <PreviewStat
                icon={<MaterialCommunityIcons name="brain" size={20} color={colors.indigo} />}
                value={plan.reviewCount + (plan.ruleCount ?? 0)}
                label={t("today.reviews", { n: plan.reviewCount + (plan.ruleCount ?? 0) })}
              />
              <PreviewStat
                icon={<Ionicons name="sparkles" size={20} color={colors.green} />}
                value={plan.newCount}
                label={t("today.newWords", { n: plan.newCount })}
              />
              <PreviewStat
                icon={<Ionicons name="time-outline" size={20} color={colors.textMuted} />}
                value={`≈${plan.estimatedMinutes}`}
                label={t("today.min")}
              />
            </View>

            {plan.backlogRemaining > 0 && plan.reviewCount > 0 ? (
              <Text style={styles.backlogNote}>
                {back !== null || plan.backlogRemaining > BACKLOG_SHOWN_MAX
                  ? t("today.restLater")
                  : t("today.backlogNote", { n: plan.reviewCount, remaining: plan.backlogRemaining })}
              </Text>
            ) : null}

            {speakAvailable ? (
              <Pressable
                onPress={() => setSpeakEnabled((v) => !v)}
                accessibilityRole="switch"
                accessibilityState={{ checked: !speakEnabled }}
                accessibilityLabel={t("today.cantSpeakLabel")}
                style={styles.speakToggle}
                testID="today-speak-toggle"
              >
                <Ionicons
                  name={speakEnabled ? "mic-outline" : "mic-off-outline"}
                  size={18}
                  color={speakEnabled ? colors.textMuted : colors.orange}
                />
                <Text style={styles.speakToggleText}>
                  {speakEnabled ? t("today.speakIncluded", { n: plan.speakCount }) : t("today.speakOff")}
                </Text>
              </Pressable>
            ) : null}

            <View
              style={styles.presetRow}
              accessibilityRole="radiogroup"
              accessibilityLabel={t("today.sessionLength")}
              testID="today-presets"
            >
              {PRESET_ORDER.map((p) => {
                const selected = preset === p;
                return (
                  <Pressable
                    key={p}
                    onPress={() => setPreset(p)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    accessibilityLabel={t("today.minuteSession", { n: TODAY_PRESETS[p].minutes })}
                    testID={`today-preset-${p}`}
                    style={[styles.presetChip, selected && styles.presetChipSelected]}
                  >
                    <Text
                      style={[styles.presetText, selected && styles.presetTextSelected]}
                    >
                      {t("today.minutes", { n: TODAY_PRESETS[p].minutes })}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <DuoButton
              label={t("today.startSession")}
              testID="today-start"
              onPress={() =>
                router.push({
                  pathname: "/session/today",
                  params: { preset, speak: speakEnabled ? "1" : "0" },
                })
              }
            />
          </View>
        )}

        <BridgeCards steps={plan.steps} />

        {earPick ? (
          <Pressable style={styles.card} onPress={() => router.push({ pathname: "/ear/[id]", params: { id: earPick.id } })} accessibilityRole="button" testID="today-ear">
            <View style={styles.cardHeader}>
              <Ionicons name="ear" size={24} color={colors.sky} />
              <Text style={styles.cardTitle}>{t("ear.todayTitle")}</Text>
            </View>
            <Text style={styles.cardSubtitle}>{t("ear.todayBody", { name: earPick.name, minutes: SESSION_MS / 60_000 })}</Text>
          </Pressable>
        ) : null}

        {/* P5b finale slot option: the suggested graded story, after the session. */}
        {storyPick ? (
          <Pressable
            style={styles.card}
            onPress={() => router.push({ pathname: "/story/[id]", params: { id: storyPick.story.id } })}
            accessibilityRole="button"
            testID="today-story"
          >
            <View style={styles.cardHeader}>
              <Ionicons name="book" size={24} color={colors.indigo} />
              <Text style={styles.cardTitle}>{t("stories.todayTitle")}</Text>
            </View>
            <Text style={styles.cardSubtitle}>
              {t("stories.todayBody", { title: storyPick.story.title, n: storyPick.unknown.length })}
            </Text>
          </Pressable>
        ) : null}
        {/* QC 2026-10-30 §2.2: no story is readable yet (> 10 unknown words) — say how far, never offer it. */}
        {storySuggestion?.kind === "learnMore" ? (
          <View style={styles.card} testID="today-story-locked">
            <View style={styles.cardHeader}>
              <Ionicons name="book-outline" size={24} color={colors.textMuted} />
              <Text style={styles.cardTitle}>{t("stories.todayTitle")}</Text>
            </View>
            <Text style={styles.cardSubtitle}>{t("stories.todayLearnMore", { n: storySuggestion.n })}</Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function PreviewStat({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: number | string;
  label: string;
}) {
  const styles = useStyles();
  return (
    <View style={styles.previewStat} accessibilityLabel={`${value} ${label}`}>
      {icon}
      <Text style={styles.previewValue}>{value}</Text>
      <Text style={styles.previewLabel}>{label}</Text>
    </View>
  );
}

const useStyles = makeThemedStyles((colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    body: { padding: 20, gap: 16, paddingBottom: 40 },
    heading: { fontSize: 30, fontWeight: "800", color: colors.neutral700 },
    courseRow: { flexDirection: "row", alignItems: "center", gap: 8 },
    courseLabel: { fontSize: 15, fontWeight: "700", color: colors.textMuted },
    streakChip: {
      marginLeft: "auto",
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: radius.full,
      backgroundColor: colors.surface,
      borderWidth: 2,
      borderColor: colors.neutral200,
    },
    streakText: { fontSize: 15, fontWeight: "800", color: colors.orange },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 2,
      borderColor: colors.neutral200,
      padding: 16,
      gap: 14,
    },
    cardHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
    cardTitle: { fontSize: 18, fontWeight: "800", color: colors.neutral700, flexShrink: 1 },
    cardSubtitle: { fontSize: 14, color: colors.textMuted, lineHeight: 20 },
    previewRow: { flexDirection: "row", justifyContent: "space-around" },
    previewStat: { alignItems: "center", gap: 2, minWidth: 80 },
    previewValue: { fontSize: 22, fontWeight: "800", color: colors.neutral700 },
    previewLabel: { fontSize: 12, fontWeight: "600", color: colors.textMuted },
    backlogNote: { fontSize: 13, color: colors.textMuted, lineHeight: 18 },
    speakToggle: { flexDirection: "row", alignItems: "center", gap: 8 },
    speakToggleText: { flex: 1, fontSize: 13, color: colors.textMuted, lineHeight: 18 },
    presetRow: { flexDirection: "row", gap: 8 },
    presetChip: {
      flex: 1,
      alignItems: "center",
      paddingVertical: 10,
      borderRadius: radius.md,
      borderWidth: 2,
      borderColor: colors.neutral200,
      backgroundColor: colors.background,
    },
    presetChipSelected: { borderColor: colors.greenDark, backgroundColor: colors.correctBg },
    presetText: { fontSize: 14, fontWeight: "700", color: colors.textMuted },
    presetTextSelected: { color: colors.greenDark },
  })
);
