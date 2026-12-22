/** Before and after: the learner's own counts, what luck alone could do, and what the probe can speak for. No more. */
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { recordOf, verdictOf, type EarRecord, type EarState } from "@/lib/ear/progress";
import type { EarContrast } from "@/lib/ear/types";
import { useT, type MessageKey } from "@/lib/i18n";
import { makeThemedStyles, radius } from "@/lib/theme";

const AFTER = { better: "ear.verdict.better", maybe: "ear.verdict.maybe", none: "ear.verdict.none", notComparable: "ear.verdict.notComparable" } as const satisfies Record<string, MessageKey>;
const LATER = { better: "ear.later.better", maybe: "ear.later.maybe", none: "ear.later.none", notComparable: "ear.verdict.notComparable" } as const satisfies Record<string, MessageKey>;

export const recordFor = (state: EarState, contrast: EarContrast): EarRecord => recordOf(state, contrast.id);

export function EarResult({ contrast, record }: { contrast: EarContrast; record: EarRecord }) {
  const styles = useStyles();
  const { t } = useT();
  const { before, after, later } = record.probes;
  if (before === undefined || after === undefined) return null;
  const { questions, newVoice, newWord, voices } = contrast.probe;
  return (
    <View style={styles.card} testID="ear-result">
      <Text style={styles.title} accessibilityRole="header">
        {t("ear.result.title")}
      </Text>
      <Text style={styles.score}>{t("ear.result.before", { right: before.right, total: before.total })}</Text>
      <Text style={styles.score}>{t("ear.result.after", { right: after.right, total: after.total })}</Text>
      {later ? <Text style={styles.score}>{t("ear.result.later", { right: later.right, total: later.total })}</Text> : null}
      <Text style={styles.verdict} testID="ear-verdict">
        {t(AFTER[verdictOf(before, after)])}
      </Text>
      {later ? (
        <Text style={styles.verdict} testID="ear-verdict-later">
          {t(LATER[verdictOf(before, later)])}
        </Text>
      ) : null}
      <Text style={styles.text} testID="ear-scope">
        {t("ear.result.scope", { questions, newVoice, women: voices.filter((v) => v === "f").length, men: voices.filter((v) => v === "m").length, newWord })}
      </Text>
      {contrast.synthetic ? <Text style={styles.text}>{t("ear.result.synthetic")}</Text> : null}
      <Text style={styles.text}>{t("ear.result.listening")}</Text>
    </View>
  );
}

const useStyles = makeThemedStyles((colors) =>
  StyleSheet.create({
    card: { gap: 8, padding: 16, borderWidth: 2, borderColor: colors.neutral200, borderRadius: radius.md, backgroundColor: colors.surface },
    title: { fontSize: 18, lineHeight: 25, fontWeight: "800", color: colors.neutral700 },
    score: { fontSize: 16, lineHeight: 23, fontWeight: "700", color: colors.neutral700 },
    verdict: { fontSize: 16, lineHeight: 23, color: colors.neutral700 },
    text: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
  })
);
