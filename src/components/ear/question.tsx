/**
 * One question of the ear lab: a clip that can be heard again, and two spellings. `right` stays undefined while the
 * answer must not be known (diagnostic and probes), so neither the picture nor the spoken label can give it away.
 */
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { EarOption, EarTrial } from "@/lib/ear/types";
import { useT } from "@/lib/i18n";
import { makeThemedStyles, radius, useThemeColors } from "@/lib/theme";

/** The reading is what the learner compares by ear, so where there is one it stands large. */
const lines = (o: EarOption): [string, string?] => (o.reading === undefined || o.reading === o.word ? [o.word] : [o.reading, o.word]);
export const spoken = (o: EarOption) => lines(o).join(", ");

export function EarQuestion(props: {
  trial: EarTrial;
  at: number;
  /** Absent in training, which ends by time as well. */
  total?: number;
  chosen: 0 | 1 | null;
  /** The right side, once it may be shown. */
  right?: 0 | 1;
  playing: boolean;
  /** How far the sentence has been played, 0 to 1. */
  heard: number;
  /** Names of the categories, under letters that stand for a category and not for a word. */
  labelOf: (category: string) => string;
  onReplay: () => void;
  onChoose: (side: 0 | 1) => void;
}) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { t } = useT();
  const { trial, chosen, right } = props;
  const shown = (o: EarOption): [string, string?] => {
    const label = props.labelOf(o.category);
    return trial.clip.sign === undefined ? lines(o) : label === o.word ? [o.word] : [o.word, label];
  };
  return (
    <View style={styles.body} testID="ear-question">
      <Text style={styles.count}>{props.total === undefined ? t("ear.count", { n: props.at }) : t("ear.countOf", { n: props.at, total: props.total })}</Text>
      <Text style={styles.question} accessibilityRole="header">
        {t(trial.clip.at ? "ear.questionMarked" : "ear.question")}
      </Text>
      <Pressable onPress={props.onReplay} accessibilityRole="button" accessibilityLabel={t("ear.replay")} style={styles.replay} testID="ear-replay">
        <Ionicons name={props.playing ? "volume-high" : "play"} size={28} color={colors.white} />
        <Text style={styles.replayText}>{t("ear.replay")}</Text>
      </Pressable>
      {trial.clip.at ? <Place at={trial.clip.at} heard={props.heard} /> : null}
      <View style={styles.options}>
        {trial.options.map((option, i) => {
          const side = i as 0 | 1;
          const state = right === undefined ? (chosen === side ? "chosen" : "idle") : side === right ? "right" : chosen === side ? "wrong" : "idle";
          const [large, small] = shown(option);
          return (
            <Pressable
              key={side}
              onPress={() => props.onChoose(side)}
              disabled={chosen !== null}
              accessibilityRole="button"
              accessibilityState={{ disabled: chosen !== null, selected: chosen === side }}
              accessibilityLabel={`${t("ear.option", { n: side + 1, text: shown(option).filter(Boolean).join(", ") })}${state === "right" ? t("ex.state.correct") : state === "wrong" ? t("ex.state.wrong") : ""}`}
              style={[styles.option, state === "chosen" && styles.chosen, state === "right" && styles.right, state === "wrong" && styles.wrong]}
              testID={`ear-option-${side}`}
            >
              <View style={styles.optionText}>
                <Text style={[styles.large, state === "right" && styles.rightText, state === "wrong" && styles.wrongText]}>{large}</Text>
                {small ? <Text style={[styles.small, state === "right" && styles.rightText, state === "wrong" && styles.wrongText]}>{small}</Text> : null}
              </View>
              {state === "right" || state === "wrong" ? <Ionicons name={state === "right" ? "checkmark-circle" : "close-circle"} size={24} color={state === "right" ? colors.correctText : colors.wrongText} /> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/**
 * Where in a sentence to listen. Never the sentence itself: whoever reads it knows the word without hearing it. The
 * place is reckoned from the number of syllables, so it is about right, not exact. No seconds: they would name the clip.
 */
function Place({ at, heard }: { at: { from: number; to: number }; heard: number }) {
  const styles = useStyles();
  const { t } = useT();
  const middle = (at.from + at.to) / 2;
  return (
    <View style={styles.place} testID="ear-place">
      <View style={styles.track}>
        <View style={[styles.heard, { width: `${heard * 100}%` }]} />
        <View style={[styles.mark, { left: `${at.from * 100}%`, width: `${(at.to - at.from) * 100}%` }]} />
      </View>
      <Text style={styles.count}>{t(middle < 1 / 3 ? "ear.place.start" : middle < 2 / 3 ? "ear.place.middle" : "ear.place.end")}</Text>
    </View>
  );
}

const useStyles = makeThemedStyles((colors) =>
  StyleSheet.create({
    body: { gap: 16 },
    count: { fontSize: 14, fontWeight: "600", color: colors.textMuted },
    question: { fontSize: 20, lineHeight: 28, fontWeight: "800", color: colors.neutral700 },
    replay: { minHeight: 64, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, padding: 12, borderRadius: radius.lg, backgroundColor: colors.skyDark },
    replayText: { flexShrink: 1, fontSize: 17, lineHeight: 24, fontWeight: "800", color: colors.white },
    place: { gap: 8 },
    track: { height: 20, overflow: "hidden", borderRadius: radius.md, backgroundColor: colors.neutral200 },
    heard: { position: "absolute", top: 0, bottom: 0, left: 0, backgroundColor: colors.sky },
    mark: { position: "absolute", top: 0, bottom: 0, borderWidth: 3, borderColor: colors.neutral700, borderRadius: radius.md },
    options: { gap: 12 },
    option: { minHeight: 72, flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12, paddingHorizontal: 16, borderWidth: 2, borderColor: colors.neutral200, borderRadius: radius.lg, backgroundColor: colors.surface },
    chosen: { borderColor: colors.sky, backgroundColor: colors.selectedBg },
    right: { borderColor: colors.greenLight, backgroundColor: colors.correctBg },
    wrong: { borderColor: colors.rose, backgroundColor: colors.wrongBg },
    optionText: { flex: 1, alignItems: "center", gap: 2 },
    large: { fontSize: 24, lineHeight: 34, fontWeight: "800", textAlign: "center", color: colors.text },
    small: { fontSize: 16, lineHeight: 23, textAlign: "center", color: colors.textMuted },
    rightText: { color: colors.correctText },
    wrongText: { color: colors.wrongText },
  })
);
