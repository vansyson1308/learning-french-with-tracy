/**
 * P5c: the learner's own texts: paste one, open a file, read on, delete; and the words the learner added from them.
 * Files come through the system picker only; nothing here uses the network or creates a card.
 */
import { Ionicons } from "@expo/vector-icons";
import { Redirect, router } from "expo-router";
import React, { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CloseButton } from "@/components/close-button";
import { DuoButton } from "@/components/duo-button";
import { confirmRemoval } from "@/lib/confirm";
import { courseProfile } from "@/lib/course-profile";
import { useT, type MessageKey } from "@/lib/i18n";
import { exitScreen } from "@/lib/navigation";
import { ownTextsOffered } from "@/lib/own-text/course-text";
import { importPasted, OWN_TEXT_LIMITS, type ImportResult, type OwnTextSource } from "@/lib/own-text/import";
import { addOwnText, deleteOwnText, deleteOwnWord, useOwnLibrary } from "@/lib/own-text/library";
import { dueOwnWords } from "@/lib/own-text/own-words";
import { pickText } from "@/lib/own-text/pick";
import { WORDS_PER_SESSION } from "@/lib/own-text/review";
import { encounterIdOf } from "@/lib/stories/encounters";
import { useProgress } from "@/lib/store";
import { makeThemedStyles, radius, useThemeColors } from "@/lib/theme";

type Parts = Extract<ImportResult, { kind: "parts" }>;
type Mode = { kind: "list" } | { kind: "paste" } | { kind: "working" } | { kind: "parts"; from: Parts };

const MB = 1024 * 1024;

export default function OwnTextsScreen() {
  const styles = useStyles();
  const colors = useThemeColors();
  const { t, languageName, lang } = useT();
  const courseId = useProgress((s) => s.activeCourseId);
  const library = useOwnLibrary();
  const [mode, setMode] = useState<Mode>({ kind: "list" });
  const [problem, setProblem] = useState<string | null>(null);
  const [pasted, setPasted] = useState("");
  const [name, setName] = useState("");
  // One look at the clock per visit is enough to say what is due.
  const [now] = useState(() => Date.now());
  if (!ownTextsOffered(courseId)) return <Redirect href="/" />;

  const { targetCode, targetLanguage, script } = courseProfile(courseId);
  const language = languageName(targetCode, targetLanguage);
  const texts = library.texts.filter((x) => x.lang === targetCode);
  const words = library.words.filter((w) => w.lang === targetCode);
  const due = Math.min(dueOwnWords(words, now).length, WORDS_PER_SESSION);

  const fail = (reason: string) => {
    const mb = (reason === "bookTooLarge" ? OWN_TEXT_LIMITS.bookBytes : OWN_TEXT_LIMITS.fileBytes) / MB;
    setProblem(
      t(`ownText.problem.${reason}` as MessageKey, {
        mb,
        texts: OWN_TEXT_LIMITS.texts,
        total: OWN_TEXT_LIMITS.totalChars.toLocaleString(lang),
      })
    );
  };
  const add = async (args: { title: string; source: OwnTextSource; sentences: string[] }) => {
    setMode({ kind: "working" });
    const added = await addOwnText({ lang: targetCode, ...args });
    setMode({ kind: "list" });
    if (!added.ok) {
      fail(added.reason);
      return;
    }
    setPasted("");
    setName("");
    router.push({ pathname: "/text/[id]", params: { id: added.id } });
  };
  const take = (result: ImportResult, title?: string) => {
    if (result.kind === "problem") {
      setMode((m) => (m.kind === "paste" ? m : { kind: "list" }));
      fail(result.reason);
    } else if (result.kind === "text") void add({ ...result, title: title || result.title });
    else setMode({ kind: "parts", from: title ? { ...result, title } : result });
  };
  const openFile = async () => {
    setProblem(null);
    const picked = await pickText(script, () => setMode({ kind: "working" }));
    if (picked.kind === "canceled") return;
    if (picked.kind === "problem") {
      setMode({ kind: "list" });
      fail(picked.reason);
    } else take(picked);
  };
  const addPasted = () => {
    setProblem(null);
    take(importPasted(pasted), name.trim());
  };
  const partTitle = (from: Parts, i: number) => from.parts[i]?.title ?? t("ownText.part", { n: i + 1 });
  const addPart = (from: Parts, i: number) => {
    setProblem(null);
    const part = from.read(i);
    const title = `${from.title} – ${partTitle(from, i)}`;
    if (part.kind === "problem") fail(part.reason);
    else if (part.kind === "parts") setMode({ kind: "parts", from: { ...part, title, language: from.language } });
    else void add({ title, source: from.source, sentences: part.sentences });
  };
  /** What the book says of itself; a missing or general tag ("und") says nothing. */
  const bookLanguage = (from: Parts) => {
    const code = /^([a-z]{2})(?:[-_]|$)/.exec(from.language)?.[1];
    return code === undefined || code === targetCode ? null : languageName(code, code);
  };
  const removeText = (id: string, title: string) =>
    confirmRemoval({
      title: t("ownText.deleteTitle"),
      body: t("ownText.deleteBody", { title }),
      yes: t("ownText.deleteYes"),
      no: t("common.cancel"),
      onYes: () => {
        useProgress.getState().forgetEncounters(encounterIdOf(id));
        void deleteOwnText(id);
      },
    });
  const removeWord = (id: string, word: string) =>
    confirmRemoval({
      title: t("ownText.deleteWordTitle"),
      body: t("ownText.deleteWordBody", { word }),
      yes: t("ownText.deleteYes"),
      no: t("common.cancel"),
      onYes: () => void deleteOwnWord(id),
    });

  return (
    <SafeAreaView style={styles.safe} testID="own-texts-screen">
      <View style={styles.top}>
        <CloseButton onPress={() => (mode.kind === "paste" || mode.kind === "parts" ? setMode({ kind: "list" }) : exitScreen())} />
        <Text style={styles.heading}>{t("ownText.title")}</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {problem !== null ? (
          <Text style={styles.problem} accessibilityLiveRegion="polite" testID="own-text-problem">
            {problem}
          </Text>
        ) : null}
        {mode.kind === "working" ? (
          <Text style={styles.muted} accessibilityLiveRegion="polite">
            {t("ownText.working")}
          </Text>
        ) : mode.kind === "paste" ? (
          <>
            <TextInput
              value={pasted}
              onChangeText={setPasted}
              multiline
              textAlignVertical="top"
              autoCorrect={false}
              placeholder={t("ownText.pasteHint", { language })}
              accessibilityLabel={t("ownText.pasteHint", { language })}
              placeholderTextColor={colors.textMuted}
              style={[styles.input, styles.paste]}
              testID="own-text-paste-input"
            />
            <TextInput
              value={name}
              onChangeText={setName}
              maxLength={120}
              placeholder={t("ownText.nameLabel")}
              accessibilityLabel={t("ownText.nameLabel")}
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              testID="own-text-name"
            />
            <DuoButton label={t("ownText.add")} disabled={pasted.trim() === ""} onPress={addPasted} testID="own-text-add" />
          </>
        ) : mode.kind === "parts" ? (
          <>
            <Text style={styles.section}>{mode.from.title}</Text>
            <Text style={styles.body}>{t("ownText.choosePart")}</Text>
            <Text style={styles.muted}>{t("ownText.choosePartBody")}</Text>
            {bookLanguage(mode.from) !== null ? (
              <Text style={styles.problem} testID="own-text-book-language">
                {t("ownText.bookLanguage", { book: bookLanguage(mode.from)!, language })}
              </Text>
            ) : null}
            {mode.from.parts.map((_, i) => (
              <Pressable key={i} onPress={() => addPart(mode.from, i)} accessibilityRole="button" style={({ pressed }) => [styles.row, pressed && styles.pressed]} testID={`own-text-part-${i + 1}`}>
                <Text style={styles.rowTitle}>{partTitle(mode.from, i)}</Text>
                <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
              </Pressable>
            ))}
          </>
        ) : (
          <>
            <Text style={styles.body}>{t("ownText.intro", { language })}</Text>
            <DuoButton
              label={t("ownText.paste")}
              onPress={() => {
                setProblem(null);
                setMode({ kind: "paste" });
              }}
              testID="own-text-paste"
            />
            <DuoButton label={t("ownText.pickFile")} variant="white" onPress={() => void openFile()} testID="own-text-file" />
            {library.ready && texts.length === 0 ? <Text style={styles.muted}>{t("ownText.empty", { language })}</Text> : null}
            {texts.map((x) => (
              <View key={x.id} style={styles.row}>
                <Pressable onPress={() => router.push({ pathname: "/text/[id]", params: { id: x.id } })} accessibilityRole="button" style={styles.rowMain} testID={`own-text-item-${x.id}`}>
                  <Text style={styles.rowTitle} numberOfLines={2}>
                    {x.title}
                  </Text>
                  <Text style={styles.muted}>{t("ownText.itemMeta", { n: x.count, percent: Math.floor((100 * x.readTo) / x.count) })}</Text>
                </Pressable>
                <Pressable onPress={() => removeText(x.id, x.title)} hitSlop={8} accessibilityRole="button" accessibilityLabel={t("ownText.delete", { title: x.title })} testID={`own-text-delete-${x.id}`}>
                  <Ionicons name="trash-outline" size={22} color={colors.textMuted} />
                </Pressable>
              </View>
            ))}
            {words.length > 0 ? (
              <View style={styles.words} testID="own-words">
                <Text style={styles.section}>{t("ownText.yourWords")}</Text>
                <Text style={styles.muted}>{t("ownText.yourWordsBody")}</Text>
                {due > 0 ? (
                  <DuoButton label={t("ownText.reviewOwn", { n: due })} variant="secondary" onPress={() => router.push("/session/own")} testID="own-words-review" />
                ) : (
                  <Text style={styles.muted}>{t("ownText.nothingDue")}</Text>
                )}
                {words.map((w) => (
                  <View key={w.id} style={styles.row}>
                    <View style={styles.rowMain}>
                      <Text style={styles.rowTitle}>{w.lemma}</Text>
                      <Text style={styles.muted}>{w.gloss}</Text>
                    </View>
                    <Pressable onPress={() => removeWord(w.id, w.lemma)} hitSlop={8} accessibilityRole="button" accessibilityLabel={t("ownText.deleteWord", { word: w.lemma })} testID={`own-word-delete-${w.lemma}`}>
                      <Ionicons name="trash-outline" size={22} color={colors.textMuted} />
                    </Pressable>
                  </View>
                ))}
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = makeThemedStyles((colors) => ({
  safe: { flex: 1, backgroundColor: colors.background },
  top: { flexDirection: "row" as const, alignItems: "center" as const, gap: 12, paddingHorizontal: 16, paddingVertical: 8 },
  heading: { flex: 1, fontSize: 24, fontWeight: "800" as const, color: colors.text },
  content: { padding: 16, gap: 12, paddingBottom: 40 },
  section: { fontSize: 18, fontWeight: "800" as const, color: colors.text },
  body: { fontSize: 16, lineHeight: 23, color: colors.text },
  muted: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
  problem: { fontSize: 15, lineHeight: 21, color: colors.text, backgroundColor: colors.neutral100, borderRadius: radius.md, padding: 12 },
  input: { fontSize: 17, color: colors.text, borderWidth: 2, borderColor: colors.neutral200, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10 },
  paste: { minHeight: 220, maxHeight: 420 },
  row: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 12,
    borderWidth: 2,
    borderColor: colors.neutral200,
    borderRadius: radius.lg,
    padding: 14,
    backgroundColor: colors.surface,
  },
  rowMain: { flex: 1, gap: 4 },
  rowTitle: { flex: 1, fontSize: 17, fontWeight: "700" as const, color: colors.text },
  pressed: { opacity: 0.85 },
  words: { gap: 12, marginTop: 12 },
}));
