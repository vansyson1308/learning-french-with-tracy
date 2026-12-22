/**
 * What the learner sees of the AI help (P5f), in a build that has it: two buttons and one card. Reached only through
 * ./gate.tsx and the screen src/app/tutor.tsx. Until the learner has turned it on, the buttons are not there.
 */
import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Alert, Pressable, StyleSheet, Switch, Text, View } from "react-native";

import { courseProfile } from "@/lib/course-profile";
import { acceptedSentences } from "@/lib/grammar/answers";
import { brokenRules } from "@/lib/grammar/practice";
import type { Answer } from "@/lib/grading";
import { useT } from "@/lib/i18n";
import { makeThemedStyles, radius, useThemeColors } from "@/lib/theme";
import { createTutorClient, type TutorState } from "@/lib/tutor/client";
import type { TutorFeedback, TutorOutcome, TutorTask } from "@/lib/tutor/provider";
import { fetchTransport } from "@/lib/tutor/transport";
import { deviceVault } from "@/lib/tutor/vault";
import type { Exercise, GuidedWritingExercise } from "@/lib/types";

export const tutorClient = createTutorClient(deviceVault(), fetchTransport);

export function useTutor(): TutorState {
  useEffect(() => void tutorClient.load(), []);
  return useSyncExternalStore(tutorClient.subscribe, tutorClient.state, tutorClient.state);
}

/** Turn it off and say so when the phone could not delete the key. */
export function useTurnOff(): () => void {
  const { t } = useT();
  return () =>
    void tutorClient.turnOff().then((deleted) => {
      if (!deleted) Alert.alert(t("tutor.title"), t("tutor.notDeleted"));
    });
}

function Feedback({ feedback }: { feedback: TutorFeedback }) {
  const styles = useStyles();
  const { t } = useT();
  if (feedback.kind === "explain") {
    return (
      <>
        <Text style={styles.text}>{feedback.explanation}</Text>
        {feedback.example ? (
          <>
            <Text style={styles.text}>{t("tutor.exampleWrong", { sentence: feedback.example.wrong })}</Text>
            <Text style={styles.text}>{t("tutor.exampleRight", { sentence: feedback.example.right })}</Text>
          </>
        ) : null}
        <Text style={styles.small}>{t("tutor.caveatExplain")}</Text>
      </>
    );
  }
  return (
    <>
      {feedback.hints.map(({ quote, hint }, i) => (
        <View key={i}>
          {quote ? <Text style={styles.quote}>{`“${quote}”`}</Text> : null}
          <Text style={styles.text}>{hint}</Text>
        </View>
      ))}
      <Text style={styles.small}>{t("tutor.caveatHints")}</Text>
    </>
  );
}

function Ask({ task, label, testID }: { task: TutorTask; label: string; testID: string }) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { t } = useT();
  const tutor = useTutor();
  const [outcome, setOutcome] = useState<TutorOutcome | "asking" | null>(null);
  const running = useRef<AbortController | null>(null);
  // The learner moved on: the answer has no place any more.
  useEffect(() => () => running.current?.abort(), []);
  if (tutor.status !== "on") return null;

  const ask = async () => {
    const mine = new AbortController();
    running.current = mine;
    setOutcome("asking");
    const got = await tutorClient.ask(task, mine.signal);
    if (!mine.signal.aborted) setOutcome(got);
  };
  const done = outcome !== null && outcome !== "asking" ? outcome : null;
  return (
    <View style={styles.box} testID={testID} accessibilityLiveRegion="polite">
      {done?.ok ? null : (
        <Pressable onPress={ask} disabled={outcome === "asking"} style={styles.button} accessibilityRole="button" accessibilityHint={t("tutor.askHint", { host: tutor.host })} testID={`${testID}-ask`}>
          <Ionicons name="sparkles-outline" size={18} color={colors.skyDark} />
          <Text style={styles.buttonText}>{outcome === "asking" ? t("tutor.asking") : done ? t("tutor.askAgain") : label}</Text>
        </Pressable>
      )}
      {done && !done.ok ? (
        <Text style={styles.text} testID={`${testID}-failed`}>
          {t(`tutor.fail.${done.reason}`)}
        </Text>
      ) : null}
      {done?.ok ? (
        <View style={styles.answer} testID={`${testID}-answer`}>
          <Text style={styles.small} testID="tutor-badge">
            {t("tutor.badge", { name: tutor.name, model: tutor.model })}
          </Text>
          <Feedback feedback={done.feedback} />
        </View>
      ) : null}
    </View>
  );
}

const LANGUAGE = { vi: "Vietnamese", en: "English" } as const;

/** What the learner had to say, in their language, when the exercise shows it. */
function meaningOf(exercise: Exercise): string {
  switch (exercise.type) {
    case "typeAnswer":
    case "wordBank":
    case "select":
      return exercise.prompt;
    case "fillBlank":
    case "conjugationCloze":
      return exercise.translation;
    case "articleSelect":
      return exercise.gloss;
    default:
      return "";
  }
}

export function ExplainHelp({ courseId, exercise, answer }: { courseId: string; exercise: Exercise | null; answer: Answer }) {
  const { t, lang } = useT();
  const task = useMemo((): TutorTask | null => {
    // A text of the learner's own has no single right sentence to explain with; it has "Gợi ý" instead.
    const broken = exercise && exercise.type !== "guidedWriting" ? brokenRules(courseId, exercise, answer)[0] : undefined;
    if (!exercise || !broken) return null;
    const accepted = acceptedSentences(exercise);
    return {
      kind: "explain", courseId, ruleId: broken.rule.id, targetLanguage: courseProfile(courseId).targetLanguage, explainIn: LANGUAGE[lang],
      rule: { title: broken.rule.title, text: broken.rule.explain }, meaning: meaningOf(exercise), wrong: broken.sentence,
      // First the one the rule is about.
      right: broken.near === undefined ? accepted : [broken.near, ...accepted.filter((s) => s !== broken.near)],
    };
  }, [courseId, exercise, answer, lang]);
  return task ? <Ask task={task} label={t("tutor.why")} testID="tutor-why" /> : null;
}

export function WritingHelp({ targetLanguage, exercise, text, missing }: { targetLanguage: string; exercise: GuidedWritingExercise; text: string; missing: readonly string[] }) {
  const { t, lang } = useT();
  if (text.trim() === "") return null;
  const task: TutorTask = { kind: "hints", targetLanguage, explainIn: LANGUAGE[lang], instruction: exercise.instruction, missing: [...missing], text };
  return <Ask task={task} label={t("tutor.hints")} testID="tutor-hints" />;
}

/** Off, but the key may still be in the phone: said in plain words, with a way to try again. */
export function KeyLeft() {
  const styles = useStyles();
  const { t } = useT();
  const turnOff = useTurnOff();
  if (useTutor().status !== "keyLeft") return null;
  return (
    <View style={styles.box} testID="tutor-key-left" accessibilityLiveRegion="polite">
      <Text style={styles.text}>{t("tutor.keyLeft")}</Text>
      <Pressable onPress={turnOff} style={styles.button} accessibilityRole="button" testID="tutor-delete-key">
        <Text style={styles.buttonText}>{t("tutor.deleteKey")}</Text>
      </Pressable>
    </View>
  );
}

export function TutorSettings(): React.ReactElement | null {
  const styles = useStyles();
  const colors = useThemeColors();
  const { t } = useT();
  const router = useRouter();
  const tutor = useTutor();
  const turnOff = useTurnOff();
  const on = tutor.status === "on";
  return (
    <View style={styles.card} testID="tutor-card">
      <View style={styles.row}>
        <Ionicons name="sparkles-outline" size={22} color={colors.indigo} />
        <Text style={styles.cardTitle}>{t("tutor.title")}</Text>
        <Switch
          value={on}
          disabled={tutor.status === "unknown" || tutor.status === "noVault" || tutor.status === "keyLeft"}
          onValueChange={(next) => (next ? router.push("/tutor") : turnOff())}
          accessibilityLabel={t("tutor.title")}
          testID="tutor-switch"
        />
      </View>
      <KeyLeft />
      <Text style={styles.text}>{on ? t("tutor.cardOn", { name: tutor.name, host: tutor.host, model: tutor.model }) : t(tutor.status === "noVault" ? "tutor.noVault" : "tutor.cardOff")}</Text>
    </View>
  );
}

const useStyles = makeThemedStyles((colors) =>
  StyleSheet.create({
    box: { gap: 6, marginTop: 4 },
    button: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44 },
    buttonText: { fontSize: 16, lineHeight: 23, fontWeight: "700", color: colors.skyDark },
    answer: { gap: 6, paddingLeft: 10, borderLeftWidth: 3, borderLeftColor: colors.indigo },
    text: { fontSize: 15, lineHeight: 22, color: colors.textMuted },
    quote: { fontSize: 15, lineHeight: 22, fontWeight: "700", color: colors.text },
    small: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
    card: { gap: 12, padding: 16, borderWidth: 2, borderColor: colors.neutral200, borderRadius: radius.xl },
    cardTitle: { flex: 1, fontSize: 16, lineHeight: 23, fontWeight: "800", color: colors.neutral700 },
    row: { flexDirection: "row", alignItems: "center", gap: 10 },
  })
);
