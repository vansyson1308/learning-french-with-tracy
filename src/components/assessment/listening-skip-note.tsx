/** QC 2026-12-22 §1.1: how many listening items were skipped, why, and — with none answered — that listening is not judged. */
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { listeningSkipNotice, type ListeningSkips } from "@/lib/assessment/listening-skips";
import { useT } from "@/lib/i18n";
import { makeThemedStyles, radius } from "@/lib/theme";

export function ListeningSkipNote({ skips, language }: { skips: ListeningSkips; language: string }) {
  const styles = useStyles();
  const { t } = useT();
  const notice = listeningSkipNotice(skips);
  if (notice === "none") return null;
  return (
    <View style={styles.box} testID="listening-skip-note">
      <Text style={styles.text}>{t("results.listeningSkipped", { count: skips.skipped, language })}</Text>
      {notice === "all" ? (
        <Text style={styles.text} testID="listening-not-judged">
          {t("results.listeningNotJudged")}
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = makeThemedStyles((colors) =>
  StyleSheet.create({
    box: {
      borderRadius: radius.md,
      borderWidth: 2,
      borderColor: colors.neutral200,
      backgroundColor: colors.surface,
      padding: 14,
      gap: 8,
    },
    text: { fontSize: 15, color: colors.text, lineHeight: 22 },
  })
);
