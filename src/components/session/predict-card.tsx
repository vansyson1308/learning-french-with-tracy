/**
 * P5h: the guess before a word is taught. The learner answers from Hán-Việt or English, or says they do not know;
 * then the card shows the answer and why the guess holds or fails. No points either way: the word is taught next.
 */

import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { DuoButton } from "@/components/duo-button";
import { OptionCard, type OptionState } from "@/components/exercises/option-card";
import type { PredictQuestion } from "@/lib/bridge/predict";
import { useT } from "@/lib/i18n";
import { makeThemedStyles, radius } from "@/lib/theme";
import { useReadingAid } from "@/lib/use-reading-aid";

export function PredictCard({
  question,
  courseId,
  guess,
  onGuess,
}: {
  question: PredictQuestion;
  courseId: string;
  /** The option picked, "unknown" for "I do not know", null before an answer. */
  guess: number | "unknown" | null;
  onGuess: (guess: number | "unknown") => void;
}) {
  const styles = useStyles();
  const { t } = useT();
  const readingOf = useReadingAid(courseId);
  const answered = guess !== null;
  const stateOf = (i: number): OptionState => (!answered ? "idle" : i === question.correct ? "correct" : i === guess ? "wrong" : "idle");
  const right = guess === question.correct;

  return (
    <View style={styles.wrap} testID="predict-card">
      <Text style={styles.kicker}>{t("predict.kicker")}</Text>
      {question.kind === "meaning" ? <Meaning question={question} reading={readingOf(question.target)} /> : <Sound question={question} />}
      <View style={styles.options}>
        {question.options.map((option, i) => (
          <OptionCard key={option.text} text={option.text} state={stateOf(i)} disabled={answered} onPress={() => onGuess(i)} />
        ))}
      </View>
      {!answered ? (
        <DuoButton label={t("predict.unknown")} variant="white" onPress={() => onGuess("unknown")} testID="predict-unknown" />
      ) : (
        <Animated.View entering={FadeInDown.duration(200)} style={styles.result} testID="predict-result" accessibilityLiveRegion="polite">
          <Text style={styles.resultTitle}>{t(right ? "predict.right" : "predict.answer", { answer: question.options[question.correct]!.text })}</Text>
          {question.kind === "meaning" ? (
            <>
              <Text style={styles.resultText}>{t(`predict.${question.from}.${question.link.match}`, { word: question.link.word, sense: question.link.sense, target: question.target })}</Text>
              {question.link.note ? <Text style={styles.resultText}>{question.link.note}</Text> : null}
              <Text style={styles.translation}>{question.translation}</Text>
            </>
          ) : (
            <>
              <Text style={styles.resultText} testID="predict-rule">
                {t(`predict.rule.${question.rule.part}`, { from: question.rule.from, to: question.rule.to })} {t("predict.ruleFigure", { hits: question.rule.hits, total: question.rule.total })}
              </Text>
              {question.rule.exceptions[0] ? (
                <Text style={styles.resultText}>{t("predict.ruleException", { from: question.rule.exceptions[0].from, char: question.rule.exceptions[0].char ?? "", to: question.rule.exceptions[0].to })}</Text>
              ) : null}
            </>
          )}
        </Animated.View>
      )}
    </View>
  );
}

function Meaning({ question, reading }: { question: Extract<PredictQuestion, { kind: "meaning" }>; reading?: string }) {
  const styles = useStyles();
  const { t } = useT();
  const { link } = question;
  return (
    <>
      <Text style={styles.title}>{t("predict.meaningTitle")}</Text>
      <View style={styles.card}>
        <Text style={styles.target}>{question.target}</Text>
        {reading ? <Text style={styles.reading}>{reading}</Text> : null}
        <Text style={styles.sentence} testID="predict-sentence">{question.sentence}</Text>
        <Text style={styles.clue} testID="predict-clue">
          {question.from === "vi" ? t("predict.clueVi", { chars: link.chars ?? "", reading: link.reading ?? link.word }) : t("predict.clueEn", { word: link.word })}
        </Text>
      </View>
    </>
  );
}

function Sound({ question }: { question: Extract<PredictQuestion, { kind: "sound" }> }) {
  const styles = useStyles();
  const { t } = useT();
  return (
    <>
      <Text style={styles.title}>{t("predict.soundTitle", { char: question.asked.char ?? "", from: question.asked.from })}</Text>
      <View style={styles.card}>
        <Text style={styles.target}>{question.shown}</Text>
        <Text style={styles.clue}>{t("predict.soundKnown")}</Text>
        {question.known.map((c) => (
          <Text key={c.id} style={styles.sentence}>{`${c.char ?? ""} ${c.from} → ${c.to}`.trim()}</Text>
        ))}
      </View>
    </>
  );
}

const useStyles = makeThemedStyles((colors) =>
  StyleSheet.create({
    wrap: { gap: 16, paddingTop: 12 },
    kicker: { fontSize: 13, fontWeight: "800", letterSpacing: 2, color: colors.skyDark, textAlign: "center" },
    title: { fontSize: 22, fontWeight: "800", color: colors.neutral700 },
    card: {
      alignItems: "center",
      gap: 8,
      paddingVertical: 20,
      paddingHorizontal: 16,
      borderRadius: radius.lg,
      borderWidth: 2,
      borderColor: colors.neutral200,
      backgroundColor: colors.surface,
    },
    target: { fontSize: 30, fontWeight: "800", color: colors.neutral700, textAlign: "center" },
    reading: { fontSize: 16, fontWeight: "600", color: colors.skyDark },
    sentence: { fontSize: 17, fontWeight: "600", color: colors.neutral700, textAlign: "center" },
    clue: { fontSize: 15, color: colors.textMuted, textAlign: "center" },
    options: { gap: 10 },
    result: { gap: 6, padding: 14, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.neutral200 },
    resultTitle: { fontSize: 17, fontWeight: "800", color: colors.neutral700 },
    resultText: { fontSize: 15, lineHeight: 21, color: colors.text },
    translation: { fontSize: 14, fontStyle: "italic", color: colors.textMuted },
  })
);
