/** P5e "Lỗi thường gặp của bạn": the grammar rules the learner broke in two different sentences, and their practice. */
import { router } from "expo-router";
import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CloseButton } from "@/components/close-button";
import { DuoButton } from "@/components/duo-button";
import { ConceptCard } from "@/components/session/concept-card";
import { RuleContrast } from "@/components/session/rule-help";
import { useCourseContent } from "@/lib/content";
import { ruleRows, type RuleRow } from "@/lib/grammar/practice";
import { useT } from "@/lib/i18n";
import { dueInDaysAt } from "@/lib/srs";
import { useProgress } from "@/lib/store";
import { makeThemedStyles, radius } from "@/lib/theme";

/** Three pairs show a rule; the rest of the authored examples come up in practice. */
const EXAMPLES_SHOWN = 3;

function RuleCard({ courseId, row }: { courseId: string; row: RuleRow }) {
  const styles = useStyles();
  const { t } = useT();
  const [more, setMore] = useState(false);
  const { rule } = row;
  const slug = rule.id.split(":")[2]!;
  const when = row.due || !row.card ? t("rules.due") : t("rules.dueIn", { n: Math.max(1, dueInDaysAt(row.card.due)) });
  return (
    <View style={styles.card} testID={`rule-${slug}`}>
      <Text style={styles.name}>{rule.title}</Text>
      <Text style={styles.status} testID={`rule-status-${slug}`}>
        {t(row.open ? "rules.open" : "rules.fixed")} · {when}
      </Text>
      <Text style={styles.text}>{rule.explain}</Text>
      {rule.contrast ? <RuleContrast courseId={courseId} contrast={rule.contrast} /> : null}
      {rule.examples.slice(0, EXAMPLES_SHOWN).map((e) => (
        <View key={e.wrong} style={styles.pair}>
          <Text style={styles.text}>{e.native}</Text>
          <Text style={styles.wrong}>
            {t("rules.wrong")}: {e.wrong}
          </Text>
          <Text style={styles.right}>
            {t("rules.right")}: {e.right}
          </Text>
        </View>
      ))}
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: more }} hitSlop={8} style={styles.moreRow} onPress={() => setMore((v) => !v)} testID={`rule-more-${slug}`}>
        <Text style={styles.more}>{t(more ? "rules.less" : "rules.more")}</Text>
      </Pressable>
      {more ? <ConceptCard courseId={courseId} conceptId={rule.conceptId} /> : null}
      <DuoButton label={t("rules.practiseOne")} variant="white" onPress={() => router.push({ pathname: "/lesson/[id]", params: { id: "rules", rule: rule.id } })} testID={`rule-practise-${slug}`} />
    </View>
  );
}

export default function RulesScreen() {
  const styles = useStyles();
  const { t } = useT();
  const courseId = useProgress((s) => s.activeCourseId);
  useCourseContent(courseId);
  const cards = useProgress((s) => s.courses[courseId]?.cards);
  const notes = useProgress((s) => s.grammar);
  const [now] = useState(() => Date.now());
  const rows = ruleRows({ courseId, cards, notes, now });

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
      <View style={styles.topBar}>
        <CloseButton />
      </View>
      <ScrollView contentContainerStyle={styles.body} testID="rules-screen">
        <Text style={styles.title} accessibilityRole="header">
          {t("rules.title")}
        </Text>
        <Text style={styles.text}>{t(rows.length > 0 ? "rules.intro" : "rules.practiceNone")}</Text>
        {rows.length > 0 ? <DuoButton label={t("rules.practiseAll")} onPress={() => router.push("/lesson/rules")} testID="rules-practise" /> : null}
        {rows.map((row) => (
          <RuleCard key={row.rule.id} courseId={courseId} row={row} />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = makeThemedStyles((colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    topBar: { flexDirection: "row", paddingHorizontal: 10, paddingVertical: 8 },
    body: { padding: 20, gap: 14, paddingBottom: 60 },
    title: { fontSize: 26, fontWeight: "800", color: colors.neutral700 },
    text: { fontSize: 15, lineHeight: 22, color: colors.textMuted },
    card: { gap: 10, padding: 16, borderWidth: 2, borderColor: colors.neutral200, borderRadius: radius.md, backgroundColor: colors.surface },
    name: { fontSize: 18, lineHeight: 25, fontWeight: "800", color: colors.neutral700 },
    status: { fontSize: 14, lineHeight: 20, fontWeight: "700", color: colors.textMuted },
    pair: { gap: 2 },
    wrong: { fontSize: 16, lineHeight: 24, color: colors.text },
    right: { fontSize: 16, lineHeight: 24, fontWeight: "700", color: colors.text },
    moreRow: { minHeight: 44, justifyContent: "center" },
    more: { fontSize: 15, lineHeight: 22, fontWeight: "700", color: colors.skyDark },
  })
);
