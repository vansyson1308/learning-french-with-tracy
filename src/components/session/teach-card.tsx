/**
 * Teach step (TODAY): shows a new word before its first retrieval. Pure
 * exposure — no grading, no scheduler writes, advances with Continue.
 * Phase 4: enriched from the lightweight lexicon index when metadata
 * exists (pronunciation, gender cue, one short example) in the mandated
 * priority order — word, translation, pronunciation, gender, example.
 * Without metadata it renders exactly the Phase-3 card (legacy courses,
 * uncurated items). Never a dictionary dump; frequency and licensing do
 * not belong here.
 */

import React, { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown, ZoomIn } from "react-native-reanimated";

import { useT } from "@/lib/i18n";
import { SpeakerButton } from "@/components/speaker-button";
import { speakTarget } from "@/lib/audio";
import type { BridgeLink } from "@/lib/bridge/content";
import type { LexemeMeta } from "@/lib/learning/lexicon-index";
import { exampleTexts } from "@/lib/lexicon/example-text";
import { displayPronunciation } from "@/lib/session/panel";
import { makeThemedStyles, radius } from "@/lib/theme";
import type { Word } from "@/lib/types";
import { useReadingAid } from "@/lib/use-reading-aid";

/** The note's wording for a regional form's region (content/<lang>/VARIETY.md). */
const varietyKey = (region: string) => (region === "latam" ? "variety.latam" : region === "portugal" ? "variety.portugal" : "variety.other");

export function TeachCard({
  word,
  courseId,
  meta,
  link,
}: {
  word: Word;
  courseId: string;
  meta?: LexemeMeta;
  /** P5h: the Hán-Việt word behind this one, with a warning when it means something else today. */
  link?: BridgeLink;
}) {
  const styles = useStyles();
  const { t } = useT();
  const example = exampleTexts(courseId, meta?.example);
  const reading = useReadingAid(courseId)(word.target);

  // One auto-play when the word appears; the speaker button replays.
  useEffect(() => {
    speakTarget(courseId, word.target);
  }, [courseId, word.target]);

  const genderLabel =
    meta?.pos === "noun" && (meta.gender === "masculine" || meta.gender === "feminine")
      ? t("panel.genderLabel", { gender: meta.gender, elided: "no" })
      : undefined;

  return (
    <View style={styles.wrap} accessibilityLabel={t("teach.newWordLabel", { word: word.target })} testID="teach-card">
      <Animated.Text entering={FadeInDown.duration(200)} style={styles.kicker}>
        {t("teach.kicker")}
      </Animated.Text>
      <Animated.View entering={ZoomIn.springify().damping(14)} style={styles.card}>
        <Text style={styles.emoji} accessibilityElementsHidden>
          {word.emoji}
        </Text>
        <Text style={styles.target}>{word.target}</Text>
        {reading ? <Text style={styles.pron} testID="teach-reading">{reading}</Text> : null}
        <Text style={styles.native}>{word.native}</Text>
        {meta?.pronunciation ? (
          <Text style={styles.pron} accessibilityLabel={t("teach.pronunciation")}>
            {displayPronunciation(meta.pronunciation)}
          </Text>
        ) : null}
        {genderLabel ? (
          <View style={styles.genderPill}>
            <Text style={styles.genderText}>{genderLabel}</Text>
          </View>
        ) : null}
        <View style={styles.speakerRow}>
          <SpeakerButton text={word.target} size={48} />
        </View>
        {link ? (
          <Text style={styles.bridge} testID="teach-bridge">
            {t("teach.bridge", { chars: link.chars ?? "", reading: link.reading ?? link.word })}
            {link.note ? `\n${link.note}` : ""}
          </Text>
        ) : null}
        {meta?.regionalVariants?.map((v) => (
          <Text key={`${v.region}:${v.surface}`} style={styles.variant} testID="teach-regional-variant">
            {t(varietyKey(v.region), { surface: v.surface })}
          </Text>
        ))}
        {example ? (
          <View style={styles.example}>
            <Text style={styles.exampleFr}>{example.target}</Text>
            <Text style={styles.exampleEn}>{example.native}</Text>
          </View>
        ) : null}
      </Animated.View>
      <Animated.Text entering={FadeInDown.delay(150)} style={styles.hint}>
        {t("teach.hint")}
      </Animated.Text>
    </View>
  );
}

const useStyles = makeThemedStyles((colors) =>
  StyleSheet.create({
    wrap: { alignItems: "center", gap: 18, paddingTop: 12 },
    kicker: {
      fontSize: 13,
      fontWeight: "800",
      letterSpacing: 2,
      color: colors.skyDark,
    },
    bridge: { fontSize: 14, lineHeight: 20, color: colors.textMuted, textAlign: "center" },
    variant: { fontSize: 14, fontStyle: "italic", color: colors.textMuted, textAlign: "center" },
    card: {
      alignSelf: "stretch",
      alignItems: "center",
      gap: 8,
      paddingVertical: 30,
      paddingHorizontal: 20,
      borderRadius: radius.lg,
      borderWidth: 2,
      borderColor: colors.neutral200,
      backgroundColor: colors.surface,
    },
    emoji: { fontSize: 64 },
    target: { fontSize: 30, fontWeight: "800", color: colors.neutral700 },
    native: { fontSize: 18, fontWeight: "600", color: colors.textMuted },
    pron: { fontSize: 16, fontWeight: "600", color: colors.skyDark },
    genderPill: {
      paddingHorizontal: 10,
      paddingVertical: 3,
      borderRadius: radius.full,
      backgroundColor: colors.neutral200,
    },
    genderText: { fontSize: 13, fontWeight: "700", color: colors.neutral700 },
    speakerRow: { marginTop: 10 },
    example: {
      marginTop: 12,
      alignItems: "center",
      gap: 2,
    },
    exampleFr: { fontSize: 15, fontWeight: "600", color: colors.neutral700, textAlign: "center" },
    exampleEn: { fontSize: 14, color: colors.textMuted, textAlign: "center" },
    hint: { fontSize: 14, color: colors.textMuted, textAlign: "center" },
  })
);
