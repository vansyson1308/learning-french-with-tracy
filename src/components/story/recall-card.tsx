/**
 * P5i: the question after a sentence of a story, about a word due for review. It stands in the text and can be left
 * alone: then nothing is recorded and the word stays due. After an answer it shows the meaning and the sentence again.
 */

import React from "react";
import { Pressable, Text, View } from "react-native";

import { useT } from "@/lib/i18n";
import type { CompiledStorySentence } from "@/lib/stories/content";
import type { StoryAsk } from "@/lib/stories/recall";
import { makeThemedStyles, radius } from "@/lib/theme";

export function RecallCard(props: {
  ask: StoryAsk;
  sentence: CompiledStorySentence;
  /** Index of the chosen option; null while open. */
  answer: number | null;
  onAnswer: (index: number) => void;
  onTurnOff: () => void;
  /** Set while the read-along waits after this sentence. */
  onResume?: () => void;
}) {
  const styles = useStyles();
  const { t } = useT();
  const { ask, sentence, answer } = props;
  const { exercise } = ask;
  const answered = answer !== null;
  const right = answer === exercise.correct;
  const n = ask.sentence + 1;

  return (
    <View style={styles.card} testID={`story-ask-${n}`}>
      <Text style={styles.word}>{exercise.prompt}</Text>
      <Text style={styles.question}>{t("stories.askMeaning")}</Text>
      {exercise.options.map((option, i) => {
        const state = !answered ? "idle" : i === exercise.correct ? "right" : i === answer ? "wrong" : "idle";
        return (
          <Pressable
            key={i}
            onPress={() => props.onAnswer(i)}
            disabled={answered}
            accessibilityRole="button"
            accessibilityState={{ selected: answer === i, disabled: answered }}
            style={[styles.option, state === "right" && styles.optionRight, state === "wrong" && styles.optionWrong]}
            testID={`story-ask-${n}-option-${i}`}
          >
            <Text style={styles.optionText}>{option.text}</Text>
          </Pressable>
        );
      })}
      {answered ? (
        <View style={styles.feedback} accessibilityLiveRegion="polite" testID={`story-ask-${n}-feedback`}>
          <Text style={[styles.verdict, right ? styles.verdictRight : styles.verdictWrong]}>
            {right ? t("stories.correct") : t("stories.wrong", { answer: exercise.options[exercise.correct]?.text ?? "" })}
          </Text>
          <Text style={styles.sentence}>{sentence.text}</Text>
          <Text style={styles.translation}>{sentence.translation}</Text>
        </View>
      ) : null}
      {props.onResume ? (
        <Pressable onPress={props.onResume} accessibilityRole="button" style={styles.resume} testID={`story-ask-${n}-resume`}>
          <Text style={styles.resumeText}>{t("stories.resume")}</Text>
        </Pressable>
      ) : null}
      {answered ? null : (
        <View style={styles.footer}>
          <Text style={styles.skip}>{t("stories.askSkip")}</Text>
          <Pressable onPress={props.onTurnOff} accessibilityRole="button" hitSlop={8} style={styles.offButton} testID={`story-ask-${n}-off`}>
            <Text style={styles.off}>{t("stories.askOff")}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const useStyles = makeThemedStyles((colors) => ({
  card: {
    marginLeft: 46,
    marginRight: 8,
    marginBottom: 8,
    padding: 12,
    gap: 8,
    borderWidth: 2,
    borderColor: colors.indigo,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  word: { fontSize: 20, fontWeight: "800" as const, color: colors.text },
  question: { fontSize: 15, color: colors.textMuted },
  option: { minHeight: 44, justifyContent: "center" as const, borderWidth: 2, borderColor: colors.neutral200, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 8 },
  optionRight: { borderColor: colors.greenLight, backgroundColor: colors.correctBg },
  optionWrong: { borderColor: colors.rose, backgroundColor: colors.wrongBg },
  optionText: { fontSize: 16, color: colors.text },
  feedback: { gap: 4 },
  verdict: { fontSize: 16, fontWeight: "700" as const },
  verdictRight: { color: colors.correctText },
  verdictWrong: { color: colors.wrongText },
  sentence: { fontSize: 17, lineHeight: 25, color: colors.text },
  translation: { fontSize: 15, lineHeight: 21, color: colors.textMuted },
  resume: { minHeight: 44, justifyContent: "center" as const, alignSelf: "flex-start" as const },
  resumeText: { fontSize: 16, fontWeight: "800" as const, color: colors.sky },
  footer: { flexDirection: "row" as const, flexWrap: "wrap" as const, justifyContent: "space-between" as const, alignItems: "center" as const, columnGap: 12 },
  skip: { fontSize: 13, color: colors.textMuted },
  offButton: { minHeight: 44, justifyContent: "center" as const },
  off: { fontSize: 13, fontWeight: "700" as const, color: colors.sky },
}));
