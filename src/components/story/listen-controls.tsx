/** The reader's listen button, and what stands in its place: which voice reads, or how to install one. */
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Platform, Text, View } from "react-native";

import { DuoButton } from "@/components/duo-button";
import { useT } from "@/lib/i18n";
import type { ReadAlongMode } from "@/lib/stories/read-along";
import { makeThemedStyles, radius, useThemeColors } from "@/lib/theme";

export function ListenControls(props: {
  /** Null while the device's voices are being looked up. */
  mode: ReadAlongMode | null;
  playing: boolean;
  onPlay: () => void;
  onPause: () => void;
  /** Name of the language, for the advice to install a voice. */
  language: string;
  /** P5c: the text is the learner's own, not a story. */
  ownText?: boolean;
}) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { t } = useT();
  const { mode, playing } = props;
  if (mode === null) return null;
  if (mode === "text-only") {
    const hint = props.ownText
      ? t(Platform.OS === "ios" ? "ownText.voiceHintIos" : "ownText.voiceHint", { language: props.language })
      : t(Platform.OS === "ios" ? "stories.deviceVoiceHintIos" : "stories.deviceVoiceHint", { language: props.language });
    return (
      <Text style={styles.note} testID="story-device-voice-hint">
        {hint}
      </Text>
    );
  }
  return (
    <>
      <DuoButton
        label={playing ? t("stories.pause") : t("stories.listen")}
        variant="secondary"
        onPress={playing ? props.onPause : props.onPlay}
        testID={mode === "bundled" ? "story-listen" : "story-play"}
      />
      {mode === "device-voice" ? (
        <View style={styles.voiceLabel} testID="story-device-voice-label">
          <Ionicons name="phone-portrait-outline" size={14} color={colors.textMuted} />
          <Text style={styles.hint}>{t("stories.deviceVoice")}</Text>
        </View>
      ) : null}
    </>
  );
}

const useStyles = makeThemedStyles((colors) => ({
  note: { fontSize: 14, color: colors.textMuted, backgroundColor: colors.neutral100, borderRadius: radius.md, padding: 10 },
  hint: { fontSize: 13, color: colors.textMuted },
  voiceLabel: { flexDirection: "row" as const, alignItems: "center" as const, gap: 4 },
}));
