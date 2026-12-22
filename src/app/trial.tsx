/** P5j "Thử nghiệm của bạn": two good ways of teaching, compared on the learner's own words. Off until started. */
import React, { useMemo, useState } from "react";
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CloseButton } from "@/components/close-button";
import { DuoButton } from "@/components/duo-button";
import { shareJson } from "@/lib/backup";
import { useT } from "@/lib/i18n";
import { useProgress } from "@/lib/store";
import { makeThemedStyles, radius } from "@/lib/theme";
import { trialsOf } from "@/lib/trial/available";
import { MIN_PER_ARM, verdict } from "@/lib/trial/stats";
import { countsOf, medianDays, OUTCOME_DAYS, shareable, TRIAL_IDS, type Trial } from "@/lib/trial/trial";

const points = (x: number) => Math.round(x * 100);

function Result({ trial }: { trial: Trial }) {
  const styles = useStyles();
  const { t } = useT();
  const counts = countsOf(trial);
  const v = verdict(counts);
  const ended = trial.endedAt !== undefined;
  if (v.state === "collecting") {
    return (
      <Text style={styles.text} testID={`trial-status-${trial.id}`}>
        {ended ? t("trial.stoppedEarly") : t("trial.collecting", { a: counts[0].total, b: counts[1].total, min: MIN_PER_ARM, days: OUTCOME_DAYS })}
      </Text>
    );
  }
  const [a, b] = medianDays(trial);
  const headline = v.state === "decided" ? (v.better === 1 ? "trial.decidedB" : "trial.decidedA") : v.state === "none" ? "trial.noDifference" : "trial.open";
  return (
    <View style={styles.result}>
      <Text style={styles.headline} testID={`trial-status-${trial.id}`}>
        {t(headline)}
      </Text>
      <Text style={styles.text}>{t("trial.shares", { a: points(v.shares[0]), b: points(v.shares[1]), low: points(v.low), high: points(v.high) })}</Text>
      {a !== null && b !== null ? <Text style={styles.text}>{t("trial.days", { a, b })}</Text> : null}
      {v.state === "decided" ? <Text style={styles.text}>{t("trial.mayBeWrong")}</Text> : null}
    </View>
  );
}

export default function TrialScreen() {
  const styles = useStyles();
  const { t, tm } = useT();
  const courseId = useProgress((s) => s.activeCourseId);
  const trials = useProgress((s) => s.trials);
  const { startTrial, stopTrial, setOrdinaryFromNow } = useProgress.getState();
  const [sharing, setSharing] = useState(false);
  // A trial started in another course stays in view: its words are there.
  const cards = useProgress((s) => s.courses[courseId]?.cards);
  const here = useMemo(() => trialsOf(courseId, cards), [courseId, cards]);
  const shown = TRIAL_IDS.filter((id) => here.includes(id) || trials[id] !== undefined);

  const share = async (trial: Trial) => {
    setSharing(true);
    const outcome = await shareJson(`lingo-trial-${trial.id}.json`, shareable(trial), t("trial.share"));
    setSharing(false);
    if (!outcome.ok) Alert.alert(t("trial.share"), tm(outcome.reason));
  };

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
      <View style={styles.topBar}>
        <CloseButton />
      </View>
      <ScrollView contentContainerStyle={styles.body} testID="trial-screen">
        <Text style={styles.title} accessibilityRole="header">
          {t("trial.title")}
        </Text>
        <Text style={styles.text}>{t("trial.intro")}</Text>
        <Text style={styles.text}>{shown.length > 0 ? t("trial.oneAtATime") : t("trial.none")}</Text>
        {shown.map((id) => {
          const trial = trials[id];
          const running = trial !== undefined && trial.endedAt === undefined;
          const v = trial ? verdict(countsOf(trial)) : null;
          return (
            <View key={id} style={styles.card} testID={`trial-${id}`}>
              <Text style={styles.question}>{t(`trial.${id}.question`)}</Text>
              <Text style={styles.text}>{t(`trial.${id}.a`)}</Text>
              <Text style={styles.text}>{t(`trial.${id}.b`)}</Text>
              {trial ? <Result trial={trial} /> : null}
              {trial && !running && v?.state === "decided" && v.better === 0 ? (
                <View style={styles.row}>
                  <Text style={[styles.text, styles.grow]}>{t("trial.useA")}</Text>
                  <Switch value={trial.ordinaryFromNow === true} onValueChange={(on) => setOrdinaryFromNow(id, on)} accessibilityLabel={t("trial.useA")} testID={`trial-use-a-${id}`} />
                </View>
              ) : null}
              {running ? (
                <DuoButton label={t("trial.stop")} variant="white" onPress={() => stopTrial(id)} testID={`trial-stop-${id}`} />
              ) : here.includes(id) ? (
                <DuoButton label={t(trial ? "trial.again" : "trial.start")} onPress={() => startTrial(id)} testID={`trial-start-${id}`} />
              ) : null}
              {trial && v && v.state !== "collecting" ? (
                <>
                  <DuoButton label={t("trial.share")} variant="white" disabled={sharing} onPress={() => void share(trial)} testID={`trial-share-${id}`} />
                  <Text style={styles.hint}>{t("trial.shareHint")}</Text>
                </>
              ) : null}
            </View>
          );
        })}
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
    hint: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
    card: { gap: 10, padding: 16, borderWidth: 2, borderColor: colors.neutral200, borderRadius: radius.md, backgroundColor: colors.surface },
    question: { fontSize: 18, lineHeight: 25, fontWeight: "800", color: colors.neutral700 },
    result: { gap: 6 },
    headline: { fontSize: 16, lineHeight: 23, fontWeight: "700", color: colors.neutral700 },
    row: { flexDirection: "row", alignItems: "center", gap: 10 },
    grow: { flex: 1 },
  })
);
