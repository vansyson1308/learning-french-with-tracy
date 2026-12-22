/**
 * PostAnswerPanel (Phase 4): concise lexical feedback after a
 * answer tied to exactly one stable item. Compact by default — surface,
 * gloss, gender cue, pronunciation, one example — with a "More" disclosure
 * for lemma/POS/topic. Continue stays the obvious action (the panel sits
 * above it and never traps focus). Wrong answers lead with the correct
 * form and meaning; correct answers get the same quiet reinforcement, no
 * confetti. Renders nothing when the item has no lexicon entry.
 */

import React, { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useT } from "@/lib/i18n";
import { SpeakerButton } from "@/components/speaker-button";
import { exampleTexts } from "@/lib/lexicon/example-text";
import { panelDataFor } from "@/lib/session/panel";
import { sentenceChoice } from "@/lib/stories/other-sentence";
import { useProgress } from "@/lib/store";
import { makeThemedStyles, radius } from "@/lib/theme";

export function PostAnswerPanel({
  courseId,
  itemId,
  note,
  why,
  contrastWith,
}: {
  courseId: string;
  itemId: string;
  correct: boolean;
  /** Phase 5B: one derived grammar note (articleSelect/conjugationCloze). */
  note?: string;
  /** P5a: why this word was asked now, and when it comes back. */
  why?: string;
  /** P5i: a word this one was mixed up with, shown beside it. */
  contrastWith?: string;
}) {
  const styles = useStyles();
  const { t, tm } = useT();
  const [expanded, setExpanded] = useState(false);
  const data = panelDataFor(courseId, itemId);
  // P5i: a stable word gets another sentence at each answer; fixed while the panel stands.
  const { sentence: example, trialWord } = useMemo(() => {
    const state = useProgress.getState();
    return sentenceChoice({
      courseId,
      itemId,
      own: exampleTexts(courseId, panelDataFor(courseId, itemId)?.example),
      cards: state.courses[courseId]?.cards,
      reviewLog: state.reviewLog,
      trial: state.trials.otherSentence,
    });
  }, [courseId, itemId]);
  useEffect(() => {
    if (trialWord) useProgress.getState().joinTrial("otherSentence", [trialWord]);
  }, [trialWord]);
  const other = contrastWith === undefined ? null : panelDataFor(courseId, contrastWith);
  if (!data) return null;

  return (
    <Animated.View
      entering={FadeInDown.duration(200)}
      style={styles.panel}
      accessibilityLabel={t("panel.detailsLabel", { surface: data.surface, gloss: data.gloss })}
    >
      <View style={styles.headRow}>
        <View style={styles.headText}>
          <Text style={styles.surface}>{data.surface}</Text>
          <Text style={styles.gloss}>{data.gloss}</Text>
        </View>
        <SpeakerButton text={data.surface} size={34} />
      </View>
      {(data.genderLabel || data.pronunciation) && (
        <View style={styles.metaRow}>
          {data.pronunciation ? <Text style={styles.pron}>{data.pronunciation}</Text> : null}
          {data.genderLabel ? (
            <View style={styles.genderPill}>
              <Text style={styles.genderText}>{tm(data.genderLabel)}</Text>
            </View>
          ) : null}
        </View>
      )}
      {other ? (
        <View style={styles.contrast} testID="panel-contrast">
          <Text style={styles.moreDetail}>{t("panel.contrast")}</Text>
          <View style={styles.pair}>
            {[data, other].map((d) => {
              const texts = exampleTexts(courseId, d.example);
              return (
                <View key={d.surface} style={styles.pairItem}>
                  <Text style={styles.surface}>{d.surface}</Text>
                  <Text style={styles.gloss}>{d.gloss}</Text>
                  {texts ? <Text style={styles.exampleFr}>{texts.target}</Text> : null}
                  {texts ? <Text style={styles.exampleEn}>{texts.native}</Text> : null}
                </View>
              );
            })}
          </View>
        </View>
      ) : null}
      {example && !other ? (
        <View style={styles.example}>
          <Text style={styles.exampleFr} testID="panel-example">{example.target}</Text>
          <Text style={styles.exampleEn}>{example.native}</Text>
        </View>
      ) : null}
      {note ? <Text style={styles.note}>{note}</Text> : null}
      {why ? <Text style={styles.moreDetail} testID="panel-why">{why}</Text> : null}
      {expanded ? (
        <Text style={styles.moreDetail}>
          {[
            t("panel.dictionaryForm", { lemma: data.lemma }),
            data.pos,
            data.topic ? t("panel.topic", { topic: data.topic }) : null,
            data.band ? t("panel.frequency", { band: data.band }) : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </Text>
      ) : (
        <Pressable
          onPress={() => setExpanded(true)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t("panel.moreLabel")}
          style={styles.moreButton}
        >
          <Text style={styles.moreText}>{t("panel.more")}</Text>
        </Pressable>
      )}
    </Animated.View>
  );
}

const useStyles = makeThemedStyles((colors) =>
  StyleSheet.create({
    panel: {
      borderRadius: radius.md,
      borderWidth: 2,
      borderColor: colors.neutral200,
      backgroundColor: colors.surface,
      padding: 12,
      gap: 6,
    },
    headRow: { flexDirection: "row", alignItems: "center", gap: 10 },
    headText: { flex: 1, gap: 1 },
    surface: { fontSize: 18, fontWeight: "800", color: colors.neutral700 },
    gloss: { fontSize: 14, fontWeight: "600", color: colors.textMuted },
    metaRow: { flexDirection: "row", alignItems: "center", gap: 8 },
    pron: { fontSize: 14, color: colors.skyDark, fontWeight: "600" },
    genderPill: {
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: radius.full,
      backgroundColor: colors.neutral200,
    },
    genderText: { fontSize: 12, fontWeight: "700", color: colors.neutral700 },
    example: { gap: 1 },
    contrast: { gap: 6 },
    pair: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
    /** Two columns; with large text the second word goes below the first. */
    pairItem: { flexGrow: 1, flexBasis: 140, gap: 1, padding: 8, borderRadius: radius.md, backgroundColor: colors.neutral100 },
    exampleFr: { fontSize: 14, fontWeight: "600", color: colors.neutral700 },
    exampleEn: { fontSize: 13, color: colors.textMuted },
    note: { fontSize: 13, fontWeight: "600", color: colors.skyDark },
    moreButton: { alignSelf: "flex-start", paddingVertical: 2 },
    moreText: { fontSize: 13, fontWeight: "800", color: colors.skyDark },
    moreDetail: { fontSize: 13, color: colors.textMuted },
  })
);
