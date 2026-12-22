/**
 * P5d (reduced) "Nói theo": hear a sentence, say it, hear the model and yourself, go on when you are content. The
 * learner judges. A verdict per sound was measured and would be wrong too often (benchmark/pronunciation), so there is
 * no score, no colour and no text of what was heard; nothing is stored and nothing counts as evidence.
 */
import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CloseButton } from "@/components/close-button";
import { DuoButton } from "@/components/duo-button";
import { RubyText } from "@/components/reading/ruby-text";
import { DeviceVoiceLabel } from "@/components/session/device-voice-missing";
import { courseProfile } from "@/lib/course-profile";
import { dayString } from "@/lib/dates";
import { useT } from "@/lib/i18n";
import { exitScreen } from "@/lib/navigation";
import { shadowLearner } from "@/lib/shadowing/learner";
import { listenFor, playable, shadowPool, shadowSession, type ShadowSentence } from "@/lib/shadowing/sentences";
import { useTurns, type Turn } from "@/lib/shadowing/use-turns";
import { useVoiceRecorder } from "@/lib/shadowing/use-voice-recorder";
import type { DeviceVoice } from "@/lib/stories/read-along";
import { useDeviceVoice } from "@/lib/stories/use-device-read-along";
import { useProgress } from "@/lib/store";
import { makeThemedStyles, radius, useThemeColors } from "@/lib/theme";
import { useScriptReading } from "@/lib/use-reading-aid";

const clock = (ms: number) => `0:${String(Math.floor(ms / 1000)).padStart(2, "0")}`;

export default function ShadowingScreen() {
  const styles = useStyles();
  const { t } = useT();
  const [{ courseId, pool }] = useState(() => {
    const state = useProgress.getState();
    return { courseId: state.activeCourseId, pool: shadowPool(state.activeCourseId, shadowLearner(state)) };
  });
  const needsVoice = pool.some((s) => s.source === null);
  const voice = useDeviceVoice(courseProfile(courseId).ttsLocale, needsVoice);
  // Chosen once, when it is clear what this device can say: midnight or a new voice does not swap them under the learner.
  const [chosen, setChosen] = useState<ShadowSentence[] | null>(null);
  if (!chosen && (!needsVoice || voice !== undefined)) setChosen(shadowSession(playable(pool, !!voice), dayString(new Date())));
  const sentences = chosen ?? [];
  const [index, setIndex] = useState(0);
  const sentence = sentences[index];

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.topBar}>
        <CloseButton />
        <Text style={styles.progress} testID="shadow-progress">
          {sentence ? t("shadow.progress", { n: index + 1, total: sentences.length }) : ""}
        </Text>
      </View>
      <ScrollView contentContainerStyle={styles.body} testID="shadow-screen">
        <Text style={styles.title} accessibilityRole="header">
          {t("shadow.title")}
        </Text>
        {sentence ? (
          <Step key={sentence.key} courseId={courseId} sentence={sentence} index={index} voice={voice} last={index === sentences.length - 1} onNext={() => setIndex(index + 1)} />
        ) : !chosen ? null : sentences.length === 0 ? (
          <Text style={styles.text} testID="shadow-none">
            {t("shadow.none")}
          </Text>
        ) : (
          <View style={styles.step} testID="shadow-done">
            <Text style={styles.sentence}>{t("shadow.doneTitle")}</Text>
            <Text style={styles.text}>{t("shadow.doneBody")}</Text>
            <DuoButton label={t("common.done")} variant="primary" onPress={() => exitScreen()} testID="shadow-close" />
            <DuoButton label={t("shadow.again")} variant="white" onPress={() => setIndex(0)} testID="shadow-again" />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Step(props: { courseId: string; sentence: ShadowSentence; index: number; voice: DeviceVoice | null | undefined; last: boolean; onNext: () => void }) {
  const { courseId, sentence, voice } = props;
  const styles = useStyles();
  const colors = useThemeColors();
  const { t } = useT();
  const reading = useScriptReading(courseId)(sentence.text);
  const turns = useTurns();
  const model: Turn | null = sentence.source !== null ? { who: "model", clip: sentence.source } : voice && !turns.voiceFailed ? { who: "model", text: sentence.text, voice } : null;
  const both = (uri: string): Turn[] => [...(model ? [model] : []), { who: "own", uri }];
  const recorder = useVoiceRecorder((uri) => turns.play(both(uri)));
  const { phase, uri, problem } = recorder;
  const recording = phase === "recording";
  const busy = phase !== "idle";

  return (
    <View style={styles.step}>
      <View style={styles.row}>
        <Ionicons name="ear-outline" size={20} color={colors.skyDark} />
        <Text style={[styles.text, styles.grow]} testID="shadow-listen-for">
          {t(`shadow.listenFor.${listenFor(sentence.text, props.index)}`)}
        </Text>
      </View>
      <View style={styles.card}>
        {reading ? (
          <RubyText text={sentence.text} reading={reading} textStyle={styles.sentence} />
        ) : (
          <Text style={styles.sentence} testID="shadow-sentence">
            {sentence.text}
          </Text>
        )}
        <Text style={styles.text}>{sentence.native}</Text>
      </View>

      {model ? (
        <>
          <DuoButton label={t("shadow.hearModel")} variant={uri ? "white" : "primary"} disabled={busy} onPress={() => turns.play([model])} testID="shadow-hear-model" />
          {sentence.source === null ? <DeviceVoiceLabel /> : null}
        </>
      ) : voice === undefined ? null : (
        <NoVoice courseId={courseId} />
      )}

      {/* The clock is no live region: a screen reader would speak every second into the recording. */}
      {recording ? (
        <Text style={styles.status} testID="shadow-clock">
          {t("speak.recording", { elapsed: clock(recorder.elapsedMs) })}
        </Text>
      ) : (
        <Text style={styles.status} accessibilityLiveRegion="polite" testID="shadow-status">
          {turns.playing === "model" ? t("shadow.playingModel") : turns.playing === "own" ? t("shadow.playingOwn") : ""}
        </Text>
      )}

      <View style={styles.mic}>
        <Pressable
          onPress={() => {
            if (recording) return recorder.stop();
            turns.stop();
            recorder.start();
          }}
          disabled={phase === "starting" || phase === "stopping"}
          accessibilityRole="button"
          accessibilityLabel={recording ? t("shadow.tapToStop") : uri ? t("shadow.recordAgain") : t("shadow.record")}
          style={({ pressed }) => [styles.micButton, recording && styles.micButtonRecording, pressed && { transform: [{ scale: 0.97 }] }]}
          testID={recording ? "shadow-stop" : "shadow-record"}
        >
          <Ionicons name={recording ? "stop" : "mic"} size={34} color={colors.white} />
        </Pressable>
        <Text style={styles.micLabel}>{recording ? t("shadow.tapToStop") : uri ? t("shadow.recordAgain") : t("shadow.record")}</Text>
      </View>

      {uri ? (
        <>
          <DuoButton label={t("shadow.hearBoth")} variant="white" disabled={busy} onPress={() => turns.play(both(uri))} testID="shadow-hear-both" />
          <Text style={styles.text} testID="shadow-compare">
            {t("shadow.compare")}
          </Text>
        </>
      ) : problem ? (
        <>
          <Text style={styles.text} accessibilityLiveRegion="polite" testID={`shadow-${problem}`}>
            {t(`shadow.${problem}`)}
          </Text>
          {problem === "denied" && Platform.OS !== "web" ? <DuoButton label={t("speak.openSettings")} variant="white" onPress={() => void Linking.openSettings()} testID="shadow-settings" /> : null}
        </>
      ) : (
        <Text style={styles.hint}>{t("shadow.privacy")}</Text>
      )}

      <DuoButton label={props.last ? t("common.done") : t("shadow.next")} variant="secondary" disabled={busy} onPress={props.onNext} testID="shadow-next" />
    </View>
  );
}

function NoVoice({ courseId }: { courseId: string }) {
  const styles = useStyles();
  const { t, languageName } = useT();
  const profile = courseProfile(courseId);
  const language = languageName(profile.targetCode, profile.targetLanguage);
  return (
    <View style={styles.card} testID="shadow-no-voice">
      <Text style={styles.micLabel}>{t("listening.noDeviceVoice", { language })}</Text>
      <Text style={styles.text}>{t(Platform.OS === "ios" ? "shadow.noVoiceHintIos" : "shadow.noVoiceHint", { language })}</Text>
    </View>
  );
}

const useStyles = makeThemedStyles((colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    topBar: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 10, paddingVertical: 8 },
    progress: { fontSize: 14, fontWeight: "700", color: colors.textMuted },
    body: { padding: 20, gap: 16, paddingBottom: 60 },
    title: { fontSize: 26, fontWeight: "800", color: colors.neutral700 },
    step: { gap: 16 },
    row: { flexDirection: "row", alignItems: "center", gap: 10 },
    grow: { flex: 1 },
    card: { gap: 8, padding: 16, borderWidth: 2, borderColor: colors.neutral200, borderRadius: radius.md, backgroundColor: colors.surface },
    sentence: { fontSize: 24, lineHeight: 34, fontWeight: "700", color: colors.text },
    text: { fontSize: 15, lineHeight: 22, color: colors.textMuted },
    hint: { fontSize: 13, lineHeight: 19, color: colors.textMuted, textAlign: "center" },
    // Always there, so that the buttons below do not move when something starts to play.
    status: { minHeight: 22, fontSize: 15, lineHeight: 22, fontWeight: "700", color: colors.text, textAlign: "center" },
    mic: { alignItems: "center", gap: 8 },
    micButton: { width: 84, height: 84, borderRadius: radius.full, backgroundColor: colors.sky, alignItems: "center", justifyContent: "center" },
    micButtonRecording: { backgroundColor: colors.rose },
    micLabel: { fontSize: 15, lineHeight: 22, fontWeight: "700", color: colors.text },
  })
);
