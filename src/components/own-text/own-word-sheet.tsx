/**
 * P5c: the sheet of a word that is not in our lexicon. We give no meaning; the learner may write one, and only then a
 * word of their own is made. Shown under the text like the story reader's gloss sheet, but marked as the learner's.
 */
import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

import { DuoButton } from "@/components/duo-button";
import { useT } from "@/lib/i18n";
import { MAX_GLOSS_CHARS, MAX_LEMMA_CHARS } from "@/lib/own-text/own-words";
import { makeThemedStyles, radius, useThemeColors } from "@/lib/theme";

export function OwnWordSheet(props: {
  /** The word as it stands in the text. */
  surface: string;
  lemma: string;
  gloss?: string;
  /** Resolves false when the word could not be kept. */
  onSave: (lemma: string, gloss: string) => Promise<boolean>;
  onClose: () => void;
}) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { t } = useT();
  const [lemma, setLemma] = useState(props.lemma);
  const [gloss, setGloss] = useState(props.gloss ?? "");
  const [failed, setFailed] = useState(false);
  const own = props.gloss !== undefined;
  const save = async () => {
    setFailed(false);
    if (await props.onSave(lemma, gloss)) props.onClose();
    else setFailed(true);
  };
  return (
    <View style={styles.sheet} testID="own-word-sheet">
      <View style={styles.header}>
        <Text style={styles.surface}>{props.surface}</Text>
        {own ? <Text style={styles.badge}>{t("ownText.yourWord")}</Text> : null}
        <Pressable onPress={props.onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel={t("common.close")} style={styles.close}>
          <Ionicons name="close" size={22} color={colors.textMuted} />
        </Pressable>
      </View>
      {own ? null : <Text style={styles.body}>{t("ownText.outside")}</Text>}
      {own ? null : (
        <TextInput
          value={lemma}
          onChangeText={setLemma}
          maxLength={MAX_LEMMA_CHARS}
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel={t("ownText.lemmaLabel")}
          placeholder={t("ownText.lemmaLabel")}
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          testID="own-word-lemma"
        />
      )}
      <TextInput
        value={gloss}
        onChangeText={setGloss}
        maxLength={MAX_GLOSS_CHARS}
        accessibilityLabel={t("ownText.glossLabel")}
        placeholder={t("ownText.glossLabel")}
        placeholderTextColor={colors.textMuted}
        style={styles.input}
        testID="own-word-gloss"
      />
      {failed ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {t("ownText.saveFailed")}
        </Text>
      ) : null}
      <DuoButton label={t("ownText.saveWord")} variant="secondary" disabled={gloss.trim() === "" || !/\p{L}/u.test(lemma)} onPress={() => void save()} testID="own-word-save" />
    </View>
  );
}

const useStyles = makeThemedStyles((colors) => ({
  sheet: { borderTopWidth: 2, borderColor: colors.neutral200, backgroundColor: colors.surface, paddingHorizontal: 20, paddingVertical: 14, gap: 8 },
  header: { flexDirection: "row" as const, alignItems: "center" as const, gap: 10 },
  surface: { fontSize: 22, fontWeight: "800" as const, color: colors.text, flexShrink: 1 },
  badge: { fontSize: 12, fontWeight: "800" as const, color: colors.text, borderWidth: 1.5, borderColor: colors.neutral400, borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 2, overflow: "hidden" as const },
  close: { marginLeft: "auto" as const },
  body: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
  input: { fontSize: 17, color: colors.text, borderWidth: 2, borderColor: colors.neutral200, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 8 },
  error: { fontSize: 14, color: colors.roseDark },
}));
