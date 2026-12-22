/**
 * P5a: the review schedule made visible. `ReviewOutlook` (Practice) shows what comes up this week and how much the
 * learner is estimated to remember now; `MemoryCard` (Profile) shows how firmly words sit, and lets the learner fit
 * the schedule to their own history or go back to the default one. Estimates of recall, never of a language level.
 */
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { DuoButton } from "@/components/duo-button";
import { courseProfile } from "@/lib/course-profile";
import { dayString } from "@/lib/dates";
import { useT } from "@/lib/i18n";
import type { FitResult } from "@/lib/learning/fsrs-fit";
import { estimatedRetention, memoryHealth, reviewForecast, SPREAD_PER_DAY, wordCards } from "@/lib/learning/memory-view";
import type { FsrsCardState } from "@/lib/learning/scheduler";
import { targetCodeOfCourse } from "@/lib/persistence/learner-types";
import { memoryFitFor, memoryWeightsFor, useProgress } from "@/lib/store";
import { makeThemedStyles, radius, useThemeColors } from "@/lib/theme";

const BAR_HEIGHT = 56;

export function ReviewOutlook({ courseId, cards, spread }: { courseId: string; cards: Record<string, FsrsCardState> | undefined; spread: boolean }) {
  const styles = useStyles();
  const { t } = useT();
  const weights = useProgress((s) => memoryWeightsFor(s, courseId));
  const { days, retention } = useMemo(() => {
    const now = new Date();
    const words = wordCards(courseId, cards);
    return {
      days: reviewForecast(words, now, spread ? { perDay: SPREAD_PER_DAY } : {}),
      retention: estimatedRetention(words, now.getTime(), weights),
    };
  }, [courseId, cards, spread, weights]);
  if (retention === null) return null;
  const most = Math.max(1, ...days.map((d) => d.count));
  const dayName = (i: number, weekday: number, names: "weekday" | "weekdayFull") => (i === 0 ? t("memory.today") : t(`${names}.${weekday}` as never));

  return (
    <View style={styles.block} testID="review-outlook">
      <Text style={styles.label}>{t("memory.nextDays")}</Text>
      <View style={styles.bars}>
        {days.map((d, i) => (
          <View
            key={d.day}
            style={styles.barColumn}
            accessible
            accessibilityLabel={t("memory.dayLabel", { day: dayName(i, d.weekdayIndex, "weekdayFull"), n: d.count })}
          >
            <Text style={styles.barCount} maxFontSizeMultiplier={1.2}>{d.count}</Text>
            <View style={styles.barTrack}>
              <View style={[styles.bar, i === 0 && styles.barToday, { height: d.count === 0 ? 2 : Math.max(4, (d.count / most) * BAR_HEIGHT) }]} />
            </View>
            <Text style={styles.barDay} maxFontSizeMultiplier={1.2}>{dayName(i, d.weekdayIndex, "weekday")}</Text>
          </View>
        ))}
      </View>
      {spread ? <Text style={styles.hint}>{t("memory.spread", { n: SPREAD_PER_DAY })}</Text> : null}
      <Text style={styles.line} testID="estimated-retention">{t("memory.retention", { percent: Math.round(retention * 100) })}</Text>
    </View>
  );
}

const BAND_KEYS = ["memory.band.new", "memory.band.weeks", "memory.band.months", "memory.band.firm"] as const;

export function MemoryCard({ courseId, cards }: { courseId: string; cards: Record<string, FsrsCardState> | undefined }) {
  const colors = useThemeColors();
  const styles = useStyles();
  const { t, languageName } = useT();
  const fit = useProgress((s) => memoryFitFor(s, courseId));
  const fitMemory = useProgress((s) => s.fitMemory);
  const resetMemoryFit = useProgress((s) => s.resetMemoryFit);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<FitResult | "failed" | "dropped" | null>(null);
  const bands = useMemo(() => memoryHealth(wordCards(courseId, cards)), [courseId, cards]);
  const total = bands.reduce((a, b) => a + b, 0);
  if (total === 0) return null;
  const bandColors = [colors.rose, colors.amber, colors.skyDark, colors.green];

  const onFit = async () => {
    setBusy(true);
    try {
      const had = fit !== undefined;
      const now = await fitMemory(courseId);
      setResult(had && now.kind === "keep_defaults" ? "dropped" : now);
    } catch (error) {
      console.warn("memory fit failed — the schedule is unchanged", error);
      setResult("failed");
    }
    setBusy(false);
  };
  const outcome =
    result === null
      ? null
      : result === "failed"
        ? t("memory.fitFailed")
        : result === "dropped"
          ? t("memory.fitDropped")
          : result.kind === "fitted"
            ? null
        : result.kind === "too_few"
          ? t("memory.fitTooFew", { n: result.reviews, needed: result.needed })
          : t("memory.fitKeep", { n: result.checkedOn, more: result.more });

  return (
    <View style={styles.card} testID="memory-card">
      <View style={styles.header}>
        <MaterialCommunityIcons name="brain" size={22} color={colors.indigo} />
        <Text style={styles.title}>{t("memory.healthTitle")}</Text>
      </View>
      {bands.map((n, i) => (
        <View key={BAND_KEYS[i]} style={styles.bandRow} accessible accessibilityLabel={t("memory.bandLabel", { band: t(BAND_KEYS[i]!), n })}>
          <Text style={styles.bandName}>{t(BAND_KEYS[i]!)}</Text>
          <View style={styles.bandTrack}>
            <View style={[styles.bandFill, { width: `${(n / total) * 100}%`, backgroundColor: bandColors[i] }]} />
          </View>
          <Text style={styles.bandCount}>{n}</Text>
        </View>
      ))}
      <Text style={styles.hint}>{t("memory.healthHint")}</Text>

      <Text style={styles.label}>{t("memory.fitTitle")}</Text>
      <Text style={styles.line} testID="memory-fit-status">
        {fit
          ? t("memory.fitOn", { language: languageName(targetCodeOfCourse(courseId), courseProfile(courseId).targetLanguage), date: dayString(new Date(fit.at)), n: fit.reviews, checked: fit.checkedOn })
          : t("memory.fitOff")}
      </Text>
      {outcome ? <Text style={styles.line} testID="memory-fit-outcome" accessibilityLiveRegion="polite">{outcome}</Text> : null}
      <DuoButton label={busy ? t("memory.fitBusy") : t("memory.fitButton")} testID="memory-fit" variant="white" disabled={busy} onPress={() => void onFit()} />
      {fit ? (
        <DuoButton
          label={t("memory.fitReset")}
          testID="memory-fit-reset"
          variant="white"
          disabled={busy}
          onPress={() => {
            void resetMemoryFit(courseId);
            setResult(null);
          }}
        />
      ) : null}
      <Text style={styles.hint}>{t("memory.fitHint")}</Text>
    </View>
  );
}

const useStyles = makeThemedStyles((colors) =>
  StyleSheet.create({
    block: { gap: 8 },
    label: { fontSize: 14, fontWeight: "800", color: colors.neutral700 },
    line: { fontSize: 14, color: colors.text, lineHeight: 20 },
    hint: { fontSize: 12, color: colors.textMuted, lineHeight: 17 },
    bars: { flexDirection: "row", justifyContent: "space-between", gap: 6 },
    barColumn: { flex: 1, alignItems: "center", gap: 4 },
    barTrack: { height: BAR_HEIGHT, alignSelf: "stretch", justifyContent: "flex-end", alignItems: "center" },
    bar: { width: "70%", borderRadius: radius.md / 2, backgroundColor: colors.sky },
    barToday: { backgroundColor: colors.indigo },
    barCount: { fontSize: 12, fontWeight: "700", color: colors.neutral700 },
    barDay: { fontSize: 11, color: colors.textMuted },
    card: { borderWidth: 2, borderColor: colors.neutral200, borderRadius: radius.xl, padding: 16, gap: 12 },
    header: { flexDirection: "row", alignItems: "center", gap: 8 },
    title: { fontSize: 16, fontWeight: "800", color: colors.neutral700 },
    bandRow: { flexDirection: "row", alignItems: "center", gap: 10 },
    bandName: { width: 128, fontSize: 13, color: colors.text },
    bandTrack: { flex: 1, height: 10, borderRadius: radius.full, backgroundColor: colors.neutral200, overflow: "hidden" },
    bandFill: { height: "100%", borderRadius: radius.full },
    bandCount: { minWidth: 32, textAlign: "right", fontSize: 13, fontWeight: "700", color: colors.neutral700 },
  })
);
