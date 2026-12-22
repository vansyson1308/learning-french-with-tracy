/**
 * P5c: reads a text of the learner's own with the pieces of the story reader: sentence rows, gloss sheet, device voice
 * and notes of what was read and looked up. It shows what share of the words the learner knows and which are missing.
 * Reading and tapping never make a card; a word is learned only in the session the learner starts, or when the learner
 * writes down the meaning of a word we do not have.
 */
import { Redirect, router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CloseButton } from "@/components/close-button";
import { DuoButton } from "@/components/duo-button";
import { OwnWordSheet } from "@/components/own-text/own-word-sheet";
import { ListenControls } from "@/components/story/listen-controls";
import { SentenceRow } from "@/components/story/sentence-row";
import { WordSheet } from "@/components/story/word-sheet";
import { courseProfile } from "@/lib/course-profile";
import { useT } from "@/lib/i18n";
import { lexemeMetaFor } from "@/lib/learning/lexicon-index";
import { exitScreen } from "@/lib/navigation";
import { marksOf, ownTextsOffered, PAGE_SENTENCES, pageOf, piecesOf, wordMarks } from "@/lib/own-text/course-text";
import { UNREADABLE } from "@/lib/own-text/decode";
import { saveOwnWord, setOwnTextPlace, useOwnLibrary } from "@/lib/own-text/library";
import { newOwnWord } from "@/lib/own-text/own-words";
import { WORDS_PER_SESSION } from "@/lib/own-text/review";
import type { OwnText } from "@/lib/own-text/stored";
import { useTextWords } from "@/lib/own-text/use-text-words";
import { knownShare, unknownWords, wordKeyOf, wordsToLearn, type TextWords } from "@/lib/own-text/words";
import { encounterIdOf } from "@/lib/stories/encounters";
import { readAlongMode } from "@/lib/stories/read-along";
import { recordExposure, recordLookUp } from "@/lib/stories/record";
import { useDeviceReadAlong, useDeviceVoice } from "@/lib/stories/use-device-read-along";
import { useProgress } from "@/lib/store";
import { makeThemedStyles, radius } from "@/lib/theme";
import { useStoryReading } from "@/lib/use-reading-aid";

/** Rows of the word list: the rarest words of a long text are not worth a list of thousands. */
const LIST_MAX = 100;

export default function OwnTextRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const courseId = useProgress((s) => s.activeCourseId);
  const styles = useStyles();
  const { t } = useT();
  const open = useTextWords(courseId, typeof id === "string" ? id : undefined);
  if (!ownTextsOffered(courseId)) return <Redirect href="/" />;
  if (open.status === "ready") return <OwnTextReader key={open.text.id} courseId={courseId} text={open.text} words={open.words} />;
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.center}>
        <Text style={styles.muted} accessibilityLiveRegion="polite">
          {t(open.status === "loading" ? "ownText.working" : "ownText.notFound")}
        </Text>
        <DuoButton label={t("common.back")} variant="white" onPress={exitScreen} />
      </View>
    </SafeAreaView>
  );
}

function OwnTextReader({ courseId, text, words }: { courseId: string; text: OwnText; words: TextWords }) {
  const styles = useStyles();
  const { t, languageName } = useT();
  const { targetCode, targetLanguage, ttsLocale } = courseProfile(courseId);
  const language = languageName(targetCode, targetLanguage);
  const cards = useProgress((s) => s.courses[courseId]?.cards);
  const { words: ownWords } = useOwnLibrary();

  const standing = useMemo(() => wordMarks(cards, ownWords), [cards, ownWords]);
  const marks = useMemo(() => marksOf(words.words, standing), [words, standing]);
  const share = useMemo(() => knownShare(words.words, standing.known), [words, standing]);
  const missing = useMemo(() => unknownWords(words.words, standing.known), [words, standing]);
  const toLearn = useMemo(() => wordsToLearn(missing).flatMap((row) => lexemeMetaFor(courseId, row.id)?.gloss ? [{ ...row, meta: lexemeMetaFor(courseId, row.id)! }] : []), [missing, courseId]);
  const first5 = toLearn.filter((w) => w.maybe === undefined).slice(0, 5);
  const outside = missing.filter((w) => w.kind === "outside").length;

  const unreadable = useMemo(() => text.sentences.some((s) => s.includes(UNREADABLE)), [text]);

  const count = text.sentences.length;
  const pages = Math.ceil(count / PAGE_SENTENCES);
  const [page, setPage] = useState(() => (text.readTo >= count ? 0 : pageOf(text.readTo, count)));
  const first = page * PAGE_SENTENCES;
  const shown = useMemo(
    () => words.sentences.slice(first, first + PAGE_SENTENCES).map((tokens, i) => ({ speaker: "N" as const, text: text.sentences[first + i] ?? "", pieces: piecesOf(tokens) })),
    [words, text, first]
  );
  const spoken = useMemo(() => shown.map((s) => s.text), [shown]);

  const [tab, setTab] = useState<"read" | "words">("read");
  const [selected, setSelected] = useState<{ key: string; sentence: number } | null>(null);
  /** The learner says that a word shown as unsure is another one. */
  const [other, setOther] = useState(false);
  const [picked, setPicked] = useState<readonly string[]>([]);
  const pickedSet = useMemo(() => new Set(picked), [picked]);

  const at = { courseId, story: encounterIdOf(text.id) };
  const heard = useRef(new Set<number>());
  const reached = useRef(text.readTo);
  const voice = useDeviceVoice(ttsLocale, true);
  const reader = useDeviceReadAlong(spoken, voice ?? null, { onHeard: (i) => void heard.current.add(first + i) });
  const mode = voice === undefined ? null : readAlongMode("device-voice", reader.voiceFailed ? null : voice);
  const storyReading = useStoryReading(courseId);

  const noteHeard = () => {
    if (heard.current.size > 0) recordExposure(at, { heard: heard.current });
    heard.current.clear();
  };
  const onLeave = useEffectEvent(noteHeard);
  useEffect(() => () => onLeave(), []);

  const scroll = useRef<ScrollView>(null);
  const turn = (to: number) => {
    reader.leave();
    noteHeard();
    setSelected(null);
    setPage(to);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  /** The learner says this page is read: the place moves on, and the page is noted as read. */
  const pageRead = () => {
    const to = Math.min(first + PAGE_SENTENCES, count);
    useProgress.getState().recordEncounters([{ kind: "passive-read", at: Date.now(), ...at, from: first, to: to - 1 }]);
    reached.current = Math.max(reached.current, to);
    void setOwnTextPlace(text.id, reached.current);
    if (to >= count) exitScreen();
    else turn(page + 1);
  };

  const togglePick = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < WORDS_PER_SESSION ? [...p, id] : p));
  const learn = () => {
    reader.leave();
    const ids = picked.filter((id) => !standing.known.has(id));
    setPicked([]);
    router.push({ pathname: "/session/own", params: { text: text.id, picked: ids.join(",") } });
  };
  const openWord = (key: string, sentence: number) => {
    setOther(false);
    if (selected?.key === key) {
      setSelected(null);
      return;
    }
    setSelected({ key, sentence });
    // A form of two words does not tell which one was looked up.
    const lexeme = lexemeMetaFor(courseId, key)?.id;
    if (lexeme !== undefined) recordLookUp(at, sentence, lexeme);
  };

  const token = selected === null ? undefined : words.sentences[selected.sentence]?.find((x) => x.kind !== "text" && wordKeyOf(x) === selected.key);
  const metas = token?.kind === "word" && !other ? token.ids!.flatMap((id) => lexemeMetaFor(courseId, id) ?? []) : [];
  const own = token?.kind === "own" ? ownWords.find((w) => w.id === token.ids![0]) : undefined;
  const saveWord = async (lemma: string, gloss: string) => {
    const word = newOwnWord({ lang: targetCode, lemma, gloss, form: own?.form ?? token?.text, textId: text.id, sentence: text.sentences[selected?.sentence ?? 0] });
    return word !== null && (await saveOwnWord(word));
  };
  const pickCount = picked.filter((id) => !standing.known.has(id)).length;

  return (
    <SafeAreaView style={styles.safe} testID="own-text-reader">
      <KeyboardAvoidingView style={styles.safe} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.top}>
          <CloseButton onPress={exitScreen} />
          <Text style={styles.title} numberOfLines={2}>
            {text.title}
          </Text>
        </View>
        <View style={styles.tabs} accessibilityRole="tablist">
          {(["read", "words"] as const).map((x) => (
            <Pressable
              key={x}
              onPress={() => {
                reader.pause();
                setSelected(null);
                setTab(x);
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === x }}
              style={[styles.tab, tab === x && styles.tabOn]}
              testID={`own-text-tab-${x}`}
            >
              <Text style={[styles.tabText, tab === x && styles.tabTextOn]}>{t(x === "read" ? "ownText.tabRead" : "ownText.tabWords", { n: toLearn.length })}</Text>
            </Pressable>
          ))}
        </View>
        <ScrollView ref={scroll} contentContainerStyle={styles.text} testID="own-text-scroll">
          {words.otherLanguage ? (
            <Text style={styles.note} testID="own-text-other-language">
              {t("ownText.otherLanguage", { language })}
            </Text>
          ) : null}
          {unreadable ? (
            <Text style={styles.note} testID="own-text-unreadable">
              {t("ownText.unreadable")}
            </Text>
          ) : null}
          {share.total > 0 && (tab === "words" || page === 0) ? (
            <View style={styles.share}>
              <Text style={styles.shareText} testID="own-text-share">
                {t("ownText.known", { percent: share.percent })}
              </Text>
              <Text style={styles.muted}>{t("ownText.knownNote")}</Text>
            </View>
          ) : null}
          {tab === "read" ? (
            <>
              <View style={styles.controls}>
                <ListenControls mode={mode} playing={reader.state.playing} onPlay={reader.play} onPause={reader.pause} language={language} ownText />
                <Text style={styles.muted}>{t("ownText.tapHint")}</Text>
              </View>
              {shown.map((sentence, i) => (
                <SentenceRow
                  key={first + i}
                  sentence={sentence}
                  index={first + i}
                  active={reader.state.playing && reader.state.index === i}
                  showTranslation={false}
                  newLexemes={pickedSet}
                  marks={marks}
                  selectedLexeme={selected?.key ?? null}
                  canPlay={mode === "device-voice"}
                  onPlay={() => reader.playFrom(i)}
                  onWord={(key) => openWord(key, first + i)}
                  reading={storyReading}
                />
              ))}
              {pages > 1 ? <Text style={styles.muted}>{t("ownText.page", { n: page + 1, total: pages })}</Text> : null}
              <View style={styles.pager}>
                {page > 0 ? <DuoButton label={t("ownText.prev")} variant="white" onPress={() => turn(page - 1)} style={styles.pagerButton} testID="own-text-prev" /> : null}
                <DuoButton label={t(first + PAGE_SENTENCES >= count ? "ownText.finish" : "ownText.nextPage")} onPress={pageRead} style={styles.pagerButton} testID="own-text-next" />
              </View>
            </>
          ) : (
            <View style={styles.list}>
              <Text style={styles.muted}>{toLearn.length === 0 ? t("ownText.wordsNone") : t("ownText.wordsIntro", { max: WORDS_PER_SESSION })}</Text>
              {first5.length > 0 && picked.length === 0 ? (
                <DuoButton
                  label={t("ownText.pickFirst", { n: first5.length })}
                  variant="white"
                  onPress={() => setPicked(first5.map((w) => w.id))}
                  testID="own-text-pick-first"
                />
              ) : null}
              {toLearn.slice(0, LIST_MAX).map(({ id, count: times, maybe, meta }) => (
                <Pressable
                  key={id}
                  onPress={() => togglePick(id)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: pickedSet.has(id) }}
                  style={[styles.word, pickedSet.has(id) && styles.wordOn]}
                  testID={`own-text-word-${id}`}
                >
                  <View style={styles.wordMain}>
                    <Text style={styles.wordText}>{meta.surface}</Text>
                    <Text style={styles.muted}>{meta.gloss}</Text>
                    {maybe !== undefined ? <Text style={styles.muted}>{t("ownText.maybe", { form: maybe })}</Text> : null}
                  </View>
                  <Text style={styles.muted}>{t("ownText.count", { n: times })}</Text>
                </Pressable>
              ))}
              {outside > 0 ? (
                <Text style={styles.muted} testID="own-text-outside-count">
                  {t("ownText.outsideCount", { n: outside })}
                </Text>
              ) : null}
            </View>
          )}
        </ScrollView>
        {metas.length > 0 && selected !== null ? (
          <ScrollView style={styles.sheet} testID="own-text-sheet">
            {token?.unsure || metas.length > 1 ? <Text style={styles.sheetNote}>{t(token?.unsure ? "ownText.unsure" : "ownText.twoWords")}</Text> : null}
            {metas.map((meta) => (
              <WordSheet
                key={meta.id}
                meta={meta}
                isNew={false}
                picked={pickedSet.has(meta.id)}
                answered={standing.known.has(meta.id)}
                onTogglePick={() => togglePick(meta.id)}
                onClose={() => setSelected(null)}
                reading={storyReading?.word(meta.surface)}
              />
            ))}
            {token?.unsure ? <DuoButton label={t("ownText.otherWord")} variant="white" onPress={() => setOther(true)} style={styles.sheetButton} testID="own-text-other-word" /> : null}
          </ScrollView>
        ) : token !== undefined && selected !== null && (token.kind !== "word" || other) ? (
          <OwnWordSheet key={selected.key} surface={token.text} lemma={own?.lemma ?? token.key ?? token.text.toLowerCase()} gloss={own?.gloss} onSave={saveWord} onClose={() => setSelected(null)} />
        ) : null}
        {pickCount > 0 ? (
          <View style={styles.footer}>
            {picked.length >= WORDS_PER_SESSION ? <Text style={styles.muted}>{t("ownText.pickedFull", { max: WORDS_PER_SESSION })}</Text> : null}
            <DuoButton label={t("ownText.learnPicked", { n: pickCount })} variant="secondary" onPress={learn} testID="own-text-learn" />
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = makeThemedStyles((colors) => ({
  safe: { flex: 1, backgroundColor: colors.background },
  top: { flexDirection: "row" as const, alignItems: "center" as const, gap: 12, paddingHorizontal: 16, paddingVertical: 8 },
  title: { flex: 1, fontSize: 20, fontWeight: "800" as const, color: colors.text },
  center: { flex: 1, alignItems: "center" as const, justifyContent: "center" as const, gap: 16, padding: 24 },
  tabs: { flexDirection: "row" as const, gap: 8, paddingHorizontal: 16, paddingBottom: 8 },
  tab: { flex: 1, alignItems: "center" as const, borderWidth: 2, borderColor: colors.neutral200, borderRadius: radius.md, paddingVertical: 8, paddingHorizontal: 6 },
  tabOn: { borderColor: colors.sky, backgroundColor: colors.selectedBg },
  tabText: { fontSize: 14, fontWeight: "700" as const, color: colors.textMuted, textAlign: "center" as const },
  tabTextOn: { color: colors.selectedText },
  text: { paddingHorizontal: 12, paddingBottom: 32, gap: 6 },
  note: { fontSize: 15, lineHeight: 21, color: colors.text, backgroundColor: colors.neutral100, borderRadius: radius.md, padding: 12 },
  share: { paddingHorizontal: 8, gap: 2 },
  shareText: { fontSize: 17, fontWeight: "800" as const, color: colors.text },
  muted: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
  controls: { paddingHorizontal: 8, paddingVertical: 8, gap: 8 },
  pager: { flexDirection: "row" as const, gap: 12, marginTop: 8 },
  pagerButton: { flex: 1 },
  list: { paddingHorizontal: 8, gap: 10 },
  word: { flexDirection: "row" as const, alignItems: "center" as const, gap: 12, borderWidth: 2, borderColor: colors.neutral200, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10 },
  wordOn: { borderColor: colors.sky, backgroundColor: colors.selectedBg },
  wordMain: { flex: 1, gap: 2 },
  wordText: { fontSize: 18, fontWeight: "700" as const, color: colors.text },
  sheet: { flexGrow: 0, maxHeight: "50%" as const },
  sheetButton: { marginHorizontal: 20, marginBottom: 14 },
  sheetNote: { fontSize: 14, color: colors.textMuted, paddingHorizontal: 20, paddingTop: 10, borderTopWidth: 2, borderColor: colors.neutral200, backgroundColor: colors.surface },
  footer: { paddingHorizontal: 16, paddingVertical: 10, gap: 6, borderTopWidth: 2, borderColor: colors.neutral200, backgroundColor: colors.background },
}));
