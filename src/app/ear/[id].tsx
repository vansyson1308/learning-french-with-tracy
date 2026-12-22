/**
 * One contrast of the ear lab: the short diagnostic, the explanation, training, and the probes before, after and later.
 * What may come next is decided by lib/ear/progress.ts alone; this screen only plays, asks and writes the counts down.
 */
import { Ionicons } from "@expo/vector-icons";
import { Redirect, useLocalSearchParams } from "expo-router";
import React, { useEffect, useEffectEvent, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CloseButton } from "@/components/close-button";
import { DuoButton } from "@/components/duo-button";
import { EarQuestion, spoken } from "@/components/ear/question";
import { EarResult } from "@/components/ear/result";
import { DIAGNOSTIC_TRIALS, diagnosticTrials, probeTrials, trainingClips } from "@/lib/ear/checks";
import { earContrast, earSources } from "@/lib/ear/content";
import { hearsIt, LATER_DAYS, nextStep, recordOf, sessionMode, SESSIONS_TO_PROBE, type ProbeKind } from "@/lib/ear/progress";
import { answerTraining, otherSound, SESSION_MS, SESSION_TRIALS, SESSION_TRIALS_MIN, startTraining, trainingOver, trainingTrial, type TrainingState } from "@/lib/ear/training";
import type { EarClip, EarContrast, EarTrial } from "@/lib/ear/types";
import { useClips } from "@/lib/ear/use-clips";
import { useT, type MessageKey } from "@/lib/i18n";
import { useProgress } from "@/lib/store";
import { makeThemedStyles, radius, useThemeColors } from "@/lib/theme";

type Check = { what: "diagnose" | ProbeKind; trials: EarTrial[]; at: number; right: number };
type View_ =
  | { kind: "home"; said?: string }
  | { kind: "explain" }
  | ({ kind: "check" } & Check)
  | { kind: "train"; state: TrainingState; trial: EarTrial; chosen: 0 | 1 | null };

/** Read only when a button is pressed. */
const clock = () => new Date().getTime();

const PROBE_LABEL: Record<ProbeKind, MessageKey> = { before: "ear.start.before", after: "ear.start.after", later: "ear.start.later" };

export default function EarContrastScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const courseId = useProgress((s) => s.activeCourseId);
  const contrast = earContrast(courseId, id);
  if (contrast === undefined) return <Redirect href="/ear" />;
  return <Lab key={contrast.id} courseId={courseId} contrast={contrast} />;
}

function Lab({ courseId, contrast }: { courseId: string; contrast: EarContrast }) {
  const styles = useStyles();
  const { t, lang } = useT();
  const ear = useProgress((s) => s.ear);
  const { recordEarDiagnosis, recordEarProbe, recordEarSession } = useProgress.getState();
  const { play, stop, playing, index, at } = useClips();
  const [view, setView] = useState<View_>({ kind: "home" });
  /** Listening done today before the first session: the ten minutes include it. */
  const spentMs = useRef(0);
  const lastAt = useRef(0);
  const training = useRef<TrainingState | null>(null);
  const hear = (...clips: EarClip[]) => play(earSources(courseId, clips));

  /** Writes the session down once, if it was long enough to be one. */
  const closeSession = (): TrainingState | null => {
    const done = training.current;
    training.current = null;
    if (done !== null && done.asked.length >= SESSION_TRIALS_MIN) recordEarSession(contrast.id, done);
    return done;
  };
  const leave = useEffectEvent(() => void closeSession());
  useEffect(() => () => leave(), []);

  const startCheck = (what: Check["what"]) => {
    const trials = what === "diagnose" ? diagnosticTrials(contrast, clock()) : probeTrials(contrast);
    if (trials.length === 0) return;
    lastAt.current = clock();
    setView({ kind: "check", what, trials, at: 0, right: 0 });
    hear(trials[0]!.clip);
  };
  const answerCheck = (check: Check, side: 0 | 1) => {
    const right = check.right + (side === check.trials[check.at]!.answer ? 1 : 0);
    const next = check.trials[check.at + 1];
    if (next !== undefined) {
      setView({ kind: "check", ...check, at: check.at + 1, right });
      hear(next.clip);
      return;
    }
    stop();
    const total = check.trials.length;
    if (check.what === "diagnose") {
      recordEarDiagnosis(contrast.id, right, total);
      // Straight on to the explanation when there is something to explain.
      setView(hearsIt({ at: 0, right, total }) ? { kind: "home" } : { kind: "explain" });
      return;
    }
    if (check.what === "before") spentMs.current = clock() - lastAt.current;
    recordEarProbe(contrast, check.what, right);
    setView({ kind: "home", said: t("ear.checkDone") });
  };

  const startSession = () => {
    const state = startTraining(contrast, { seed: clock(), mode: sessionMode(recordOf(ear, contrast.id)), spentMs: Math.min(spentMs.current, SESSION_MS / 2) });
    const trial = trainingTrial(contrast, state);
    if (trial === undefined) return;
    spentMs.current = 0;
    lastAt.current = clock();
    training.current = state;
    setView({ kind: "train", state, trial, chosen: null });
    hear(trial.clip);
  };
  const answerSession = (state: TrainingState, trial: EarTrial, side: 0 | 1) => {
    const now = clock();
    const next = answerTraining(contrast, state, trial, side, now - lastAt.current);
    lastAt.current = now;
    training.current = next;
    setView({ kind: "train", state: next, trial, chosen: side });
    if (side === trial.answer) return;
    // E9: after a mistake both sounds, and the one that was asked last.
    const other = otherSound(contrast, trial.clip, next.asked.length);
    hear(...(other ? [trial.clip, other, trial.clip] : [trial.clip]));
  };
  const endSession = () => {
    stop();
    const done = closeSession();
    const n = done?.asked.length ?? 0;
    setView({ kind: "home", said: n >= SESSION_TRIALS_MIN ? t("ear.sessionDone", { right: done?.right ?? 0, n }) : t("ear.sessionShort", { min: SESSION_TRIALS_MIN }) });
  };
  const nextQuestion = (state: TrainingState) => {
    const trial = trainingOver(state) ? undefined : trainingTrial(contrast, state);
    if (trial === undefined) return endSession();
    setView({ kind: "train", state, trial, chosen: null });
    hear(trial.clip);
  };

  const now = clock();
  const record = recordOf(ear, contrast.id);
  const step = nextStep(ear, contrast.id, now);
  const share = record.probes.before;

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
      <View style={styles.topBar}>
        <CloseButton />
        {contrast.synthetic ? (
          <Text style={styles.badge} testID="ear-synthetic">
            {t("ear.synthetic")}
          </Text>
        ) : null}
      </View>
      <ScrollView contentContainerStyle={styles.body} testID="ear-contrast-screen">
        {view.kind === "home" ? (
          <>
            <Text style={styles.title} accessibilityRole="header">
              {contrast.name}
            </Text>
            {view.said ? (
              <Text style={styles.said} accessibilityLiveRegion="polite" testID="ear-said">
                {view.said}
              </Text>
            ) : null}
            {record.diagnosis ? <Text style={styles.text}>{t("ear.diagnosis", { right: record.diagnosis.right, total: record.diagnosis.total })}</Text> : null}
            {record.sessions.length > 0 ? <Text style={styles.text}>{t("ear.sessions", { n: record.sessions.length })}</Text> : null}
            <EarResult contrast={contrast} record={record} />
            {step.step === "diagnose" ? (
              <>
                <Text style={styles.text}>{t("ear.about.diagnose")}</Text>
                <Text style={styles.text}>{t("ear.about.check")}</Text>
                <DuoButton label={t("ear.start.diagnose", { n: DIAGNOSTIC_TRIALS })} onPress={() => startCheck("diagnose")} testID="ear-start" />
              </>
            ) : step.step === "hearsIt" ? (
              <Text style={styles.strong} testID="ear-status">
                {t("ear.about.hearsIt")}
              </Text>
            ) : step.step === "probe" ? (
              <>
                <Text style={styles.text}>{t(step.kind === "before" ? "ear.about.before" : "ear.about.again")}</Text>
                <Text style={styles.text}>{t("ear.about.check")}</Text>
                <DuoButton label={t(PROBE_LABEL[step.kind], { n: contrast.probe.questions, days: LATER_DAYS })} onPress={() => startCheck(step.kind)} testID="ear-start" />
              </>
            ) : step.step === "train" ? (
              <>
                <Text style={styles.text}>{t("ear.about.train", { n: SESSION_TRIALS, minutes: SESSION_MS / 60_000, min: SESSION_TRIALS_MIN })}</Text>
                <DuoButton label={t("ear.start.train", { n: step.session, of: SESSIONS_TO_PROBE })} onPress={startSession} testID="ear-start" />
              </>
            ) : step.step === "tomorrow" ? (
              <Text style={styles.strong} testID="ear-status">
                {t(record.sessions.length < SESSIONS_TO_PROBE ? "ear.about.enoughToday" : "ear.about.probeTomorrow")}
              </Text>
            ) : step.step === "waitLater" ? (
              <>
                <Text style={styles.strong} testID="ear-status">
                  {t("ear.about.waitLater", { date: new Date(step.from).toLocaleDateString(lang) })}
                </Text>
                {step.mayTrain ? <DuoButton label={t("ear.start.extra")} variant="white" onPress={startSession} testID="ear-start-extra" /> : null}
              </>
            ) : (
              <Text style={styles.strong} testID="ear-status">
                {t(share !== undefined && record.probes.after === undefined ? "ear.about.nothingToTrain" : "ear.about.finished")}
              </Text>
            )}
            {/* Before the diagnostic the explanation would tell the learner what to listen for. */}
            {record.diagnosis ? <DuoButton label={t("ear.start.explain")} variant="white" onPress={() => setView({ kind: "explain" })} testID="ear-open-explain" /> : null}
            {contrast.synthetic ? <Text style={styles.hint}>{t("ear.syntheticNote")}</Text> : null}
          </>
        ) : view.kind === "explain" ? (
          <Explain contrast={contrast} hear={hear} onDone={() => { stop(); setView({ kind: "home" }); }} />
        ) : view.kind === "check" ? (
          <EarQuestion
            key={view.at}
            trial={view.trials[view.at]!}
            at={view.at + 1}
            total={view.trials.length}
            chosen={null}
            playing={playing}
            heard={at}
            labelOf={(category) => labelOf(contrast, category)}
            onReplay={() => hear(view.trials[view.at]!.clip)}
            onChoose={(side) => answerCheck(view, side)}
          />
        ) : (
          <>
            <EarQuestion
              key={view.state.asked.length - (view.chosen === null ? 0 : 1)}
              trial={view.trial}
              at={view.state.asked.length + (view.chosen === null ? 1 : 0)}
              chosen={view.chosen}
              right={view.chosen === null ? undefined : view.trial.answer}
              playing={playing}
              heard={index === 1 ? 0 : at}
              labelOf={(category) => labelOf(contrast, category)}
              onReplay={() => hear(view.trial.clip)}
              onChoose={(side) => answerSession(view.state, view.trial, side)}
            />
            {view.chosen !== null ? (
              <>
                <Text style={styles.strong} accessibilityLiveRegion="polite" testID="ear-feedback">
                  {view.chosen === view.trial.answer ? t("ear.right") : t("ear.wrong", { answer: spoken(view.trial.clip), label: labelOf(contrast, view.trial.clip.category) })}
                </Text>
                <Said contrast={contrast} trial={view.trial} turn={view.state.asked.length} wrong={view.chosen !== view.trial.answer} />
                <DuoButton label={t("ear.next")} onPress={() => nextQuestion(view.state)} testID="ear-next" />
              </>
            ) : null}
            <DuoButton label={t("ear.stop")} variant="white" onPress={endSession} testID="ear-stop" />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const labelOf = (contrast: EarContrast, category: string) => contrast.categories.find((c) => c.id === category)?.label ?? "";

/** After the answer, and only for recorded sentences: what was said, and what the comparison says. */
function Said({ contrast, trial, turn, wrong }: { contrast: EarContrast; trial: EarTrial; turn: number; wrong: boolean }) {
  const styles = useStyles();
  const { t } = useT();
  const { clip } = trial;
  if (clip.sentence === undefined) return null;
  const other = wrong ? otherSound(contrast, clip, turn) : undefined;
  return (
    <View style={styles.card} testID="ear-sentence">
      <Text style={styles.text}>{t("ear.sentence", { word: clip.word, sentence: clip.sentence })}</Text>
      {other ? <Text style={styles.text}>{t("ear.compared", { word: other.word, label: labelOf(contrast, other.category), sentence: other.sentence ?? other.word })}</Text> : null}
    </View>
  );
}

function Explain({ contrast, hear, onDone }: { contrast: EarContrast; hear: (clip: EarClip) => void; onDone: () => void }) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { t } = useT();
  const { explain } = contrast;
  return (
    <>
      <Text style={styles.title} accessibilityRole="header">
        {contrast.name}
      </Text>
      <Text style={styles.text}>{explain.intro}</Text>
      {explain.points.map((point) => {
        // Never a held-out clip: the probes must stay new.
        const example = trainingClips(contrast).find((c) => c.category === point.category);
        const label = labelOf(contrast, point.category);
        return (
          <View key={point.category} style={styles.card} testID={`ear-explain-${point.category}`}>
            <Text style={styles.strong}>{label}</Text>
            <Text style={styles.text}>{point.text}</Text>
            {example ? (
              <Pressable onPress={() => hear(example)} accessibilityRole="button" accessibilityLabel={t("ear.example", { word: spoken(example), label })} style={styles.example} testID={`ear-example-${point.category}`}>
                <Ionicons name="volume-high" size={20} color={colors.skyDark} />
                <Text style={styles.exampleText}>{example.sentence ? t("ear.sentence", { word: example.word, sentence: example.sentence }) : spoken(example)}</Text>
              </Pressable>
            ) : null}
          </View>
        );
      })}
      <Text style={styles.text}>{explain.listenFor}</Text>
      <DuoButton label={t("ear.next")} onPress={onDone} testID="ear-explain-done" />
    </>
  );
}

const useStyles = makeThemedStyles((colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    topBar: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 10, paddingVertical: 8 },
    badge: { marginRight: 10, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: colors.neutral300, borderRadius: radius.md, fontSize: 13, fontWeight: "700", color: colors.textMuted },
    body: { padding: 20, gap: 14, paddingBottom: 60 },
    title: { fontSize: 24, lineHeight: 32, fontWeight: "800", color: colors.neutral700 },
    text: { fontSize: 15, lineHeight: 22, color: colors.textMuted },
    strong: { fontSize: 17, lineHeight: 24, fontWeight: "700", color: colors.neutral700 },
    said: { fontSize: 17, lineHeight: 24, fontWeight: "700", color: colors.neutral700 },
    hint: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
    card: { gap: 8, padding: 16, borderWidth: 2, borderColor: colors.neutral200, borderRadius: radius.md, backgroundColor: colors.surface },
    example: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 8 },
    exampleText: { flexShrink: 1, fontSize: 17, lineHeight: 24, fontWeight: "700", color: colors.skyDark },
  })
);
