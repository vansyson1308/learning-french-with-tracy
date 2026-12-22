/**
 * Graded-story reader (P5b): read along with the bundled sentence audio
 * (the playing sentence is highlighted), tap a word for its gloss, tap a
 * sentence number for its translation. Then three comprehension questions,
 * then the word check (/session/story). FSRS is fed by that check and, since
 * P5i, by the questions about due words between the sentences (recall.ts);
 * what was read, heard or looked up is kept apart (encounters.ts).
 * Needs no network. A story without bundled audio is read along in the
 * device voice (labelled as such), or as text with an install hint when the
 * phone has no offline voice for the language (QC 2026-10-29b §2.4).
 */

import { Ionicons } from "@expo/vector-icons";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Platform, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CloseButton } from "@/components/close-button";
import { DuoButton } from "@/components/duo-button";
import { RecallCard } from "@/components/story/recall-card";
import { SentenceRow } from "@/components/story/sentence-row";
import { StoryQuestions } from "@/components/story/story-questions";
import { WordSheet } from "@/components/story/word-sheet";
import { courseProfile, hasCapability } from "@/lib/course-profile";
import { dayString } from "@/lib/dates";
import { useT } from "@/lib/i18n";
import { chosenWord } from "@/lib/learning/confusions";
import { syllabusWords } from "@/lib/learning/daily-words";
import { lexemeMetaFor } from "@/lib/learning/lexicon-index";
import { exitScreen } from "@/lib/navigation";
import { newSessionId } from "@/lib/session/controller";
import { sentenceAudio, storyAudioSourceFor, storyFor, type CompiledStory } from "@/lib/stories/content";
import { readAlongMode } from "@/lib/stories/read-along";
import { askIsOpen, planStoryRecall, storyAsks, type StoryAsk, type StoryWordSpot } from "@/lib/stories/recall";
import { recordAnswer, recordExposure, recordLookUp } from "@/lib/stories/record";
import { keepSeen, seenIn } from "@/lib/stories/seen";
import { useDeviceReadAlong, useDeviceVoice } from "@/lib/stories/use-device-read-along";
import { useStoryPlayer } from "@/lib/stories/use-story-player";
import { storyCheckLexemes } from "@/lib/stories/word-check";
import { memoryWeightsFor, useProgress } from "@/lib/store";
import { makeThemedStyles, radius, useThemeColors } from "@/lib/theme";
import { useStoryReading } from "@/lib/use-reading-aid";

type Phase = "read" | "questions" | "finished";

export default function StoryReaderRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const courseId = useProgress((s) => s.activeCourseId);
  const story = typeof id === "string" ? storyFor(courseId, id) : undefined;
  if (!hasCapability(courseId, "stories")) return <Redirect href="/" />;
  if (!story) return <Missing />;
  return <StoryReader key={story.id} courseId={courseId} story={story} />;
}

function Missing() {
  const styles = useStyles();
  const { t } = useT();
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.center}>
        <Text style={styles.blurb}>{t("stories.notFound")}</Text>
        <DuoButton label={t("common.back")} onPress={exitScreen} />
      </View>
    </SafeAreaView>
  );
}

function StoryReader({ courseId, story }: { courseId: string; story: CompiledStory }) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { t, languageName } = useT();
  const profile = courseProfile(courseId);
  const sources = useMemo(() => story.sentences.map((s) => sentenceAudio(courseId, s)), [courseId, story]);
  const texts = useMemo(() => story.sentences.map((s) => s.text), [story]);
  const source = storyAudioSourceFor(courseId, story);
  const withAudio = source === "bundled";

  // P5i: what to ask and what to show is fixed when the story opens; an answer changes a card, never the page.
  const [recall] = useState(() => {
    const state = useProgress.getState();
    const now = Date.now();
    const lookup = (lexemeId: string) => lexemeMetaFor(courseId, lexemeId);
    const plan = planStoryRecall({
      courseId,
      story,
      cards: state.courses[courseId]?.cards,
      encounters: state.encounters,
      now,
      weights: memoryWeightsFor(state, courseId),
      trial: state.storyRecall ? state.trials.storyRecall : undefined,
      enabled: hasCapability(courseId, "fsrs"),
    });
    return {
      asks: storyAsks({ courseId, story, plan, lookup, pool: syllabusWords(courseId), day: dayString(new Date(now)) }),
      glosses: plan.glosses,
      trialWords: plan.trialWords ?? [],
      sessionId: newSessionId(),
      openedAt: now,
    };
  });
  const recallOn = useProgress((s) => s.storyRecall);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  // What was seen stays seen when the story is closed and opened again a little later.
  const [seen] = useState(() => seenIn(courseId, story.id));
  const [seenGlosses, setSeenGlosses] = useState<ReadonlySet<string>>(seen.glosses);
  const [seenTranslations, setSeenTranslations] = useState<ReadonlySet<number>>(seen.translations);
  useEffect(() => {
    keepSeen(courseId, story.id, { at: seen.at, glosses: seenGlosses, translations: seenTranslations });
  }, [courseId, story, seen, seenGlosses, seenTranslations]);
  const asks = useMemo(
    () =>
      recall.asks.filter(
        (a) => answers[a.lexeme] !== undefined || (recallOn && askIsOpen(story, a, { glosses: seenGlosses, translations: seenTranslations }))
      ),
    [recall, answers, recallOn, story, seenGlosses, seenTranslations]
  );
  // The voice waits after a sentence with an open question: at its end, never inside it.
  const stops = useMemo(() => new Set(asks.filter((a) => answers[a.lexeme] === undefined).map((a) => a.sentence)), [asks, answers]);
  const heard = useRef(new Set<number>());
  const onHeard = (i: number) => {
    heard.current.add(i);
  };

  const player = useStoryPlayer(withAudio ? sources : [], { stops, onHeard });
  // Never a silent fallback: only a story without bundled audio looks for a voice.
  const voice = useDeviceVoice(profile.ttsLocale, !withAudio);
  const reader = useDeviceReadAlong(texts, withAudio ? null : voice ?? null, { stops, onHeard });
  // undefined voice = still looking (nothing shown yet); a voice that failed to speak counts as none.
  const mode = voice === undefined ? null : readAlongMode(source, reader.voiceFailed ? null : voice);
  const playback = mode === "device-voice" ? reader.state : player.state;
  const canPlay = mode === "bundled" || mode === "device-voice";
  const newSet = useMemo(() => new Set(story.newLexemes), [story]);
  const [phase, setPhase] = useState<Phase>("read");
  const [shown, setShown] = useState<Record<number, true>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  // CJK: the lessons' reading display (furigana / romaji / Hán-Việt); null for a Latin-script course.
  const storyReading = useStoryReading(courseId);
  const meta = selected ? lexemeMetaFor(courseId, selected) : undefined;
  // A word answered in the text was reviewed: the check after the story leaves it out.
  const toCheck = picked.filter((lexemeId) => answers[lexemeId] === undefined);
  const checkCount = storyCheckLexemes(story, toCheck).length;

  const at = { courseId, story: story.id };
  const exposure = (read: boolean) => {
    recordExposure(at, { heard: heard.current, ...(read ? { readSentences: story.sentences.length } : {}) });
    heard.current.clear();
    // P5j: at the end of the story, so that both arms hold words of stories that were read.
    // A word that was not reviewed in the story still waits for its review in Today.
    if (read) {
      useProgress.getState().joinTrial("storyRecall", recall.trialWords.map((w) => (answers[w.itemId] === undefined ? { ...w, waits: true as const } : w)));
    }
  };
  const onLeave = useEffectEvent(() => {
    exposure(false);
    void useProgress.getState().flushLearner();
  });
  useEffect(() => () => onLeave(), []);

  const answerAsk = (ask: StoryAsk, option: number) => {
    if (answers[ask.lexeme] !== undefined) return;
    recordAnswer(at, { sentence: ask.sentence, lexeme: ask.lexeme, correct: option === ask.exercise.correct }, {
      sessionId: recall.sessionId,
      openedAt: recall.openedAt,
      chosen: chosenWord(courseId, ask.lexeme, ask.exercise, option),
    });
    setAnswers((a) => ({ ...a, [ask.lexeme]: option }));
    // The feedback shows this sentence's translation.
    setSeenTranslations((s) => new Set(s).add(ask.sentence));
  };
  const openWord = (lexemeId: string, sentence: number) => {
    if (selected === lexemeId) {
      setSelected(null);
      return;
    }
    setSelected(lexemeId);
    if (seenGlosses.has(lexemeId)) return;
    setSeenGlosses((s) => new Set(s).add(lexemeId));
    // After its question was answered, opening the word is part of the feedback.
    if (answers[lexemeId] === undefined) recordLookUp(at, sentence, lexemeId);
  };
  const toggleTranslation = (i: number) => {
    setShown((s) => (s[i] ? omit(s, i) : { ...s, [i]: true }));
    setSeenTranslations((s) => new Set(s).add(i));
  };

  // While the voice waits, the question is brought into view and read out by a screen reader.
  const scroll = useRef<ScrollView>(null);
  const askY = useRef<Record<number, number>>({});
  const waitingAt = canPlay && !playback.playing && playback.waitsAfter !== undefined && asks.some((a) => a.sentence === playback.waitsAfter) ? playback.waitsAfter : null;
  useEffect(() => {
    if (waitingAt === null) return;
    const y = askY.current[waitingAt];
    if (y !== undefined) scroll.current?.scrollTo({ y: Math.max(0, y - 120), animated: true });
    const word = asks.find((a) => a.sentence === waitingAt)?.exercise.prompt;
    AccessibilityInfo.announceForAccessibility([word, t("stories.askMeaning")].filter(Boolean).join(". "));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waitingAt]);

  const finishReading = () => {
    exposure(true);
    player.pause();
    reader.leave();
    setSelected(null);
    setPhase("questions");
  };
  const togglePick = (lexemeId: string) =>
    setPicked((p) => (p.includes(lexemeId) ? p.filter((x) => x !== lexemeId) : [...p, lexemeId]));
  const startCheck = () =>
    router.replace({ pathname: "/session/story", params: { id: story.id, picked: toCheck.join(",") } });

  return (
    <SafeAreaView style={styles.safe} testID="story-reader">
      <View style={styles.top}>
        <CloseButton onPress={exitScreen} />
        <Text style={styles.title} numberOfLines={2}>
          {story.title}
        </Text>
      </View>
      {phase === "read" ? (
        <>
          <View style={styles.controls}>
            {mode === "bundled" ? (
              <DuoButton
                label={player.state.playing ? t("stories.pause") : t("stories.listen")}
                variant="secondary"
                onPress={player.state.playing ? player.pause : player.play}
                testID="story-listen"
              />
            ) : mode === "device-voice" ? (
              <>
                <DuoButton
                  label={reader.state.playing ? t("stories.pause") : t("stories.listen")}
                  variant="secondary"
                  onPress={reader.state.playing ? reader.pause : reader.play}
                  testID="story-play"
                />
                <View style={styles.voiceLabel} testID="story-device-voice-label">
                  <Ionicons name="phone-portrait-outline" size={14} color={colors.textMuted} />
                  <Text style={styles.hint}>{t("stories.deviceVoice")}</Text>
                </View>
              </>
            ) : mode === "text-only" ? (
              <Text style={styles.note} testID="story-device-voice-hint">
                {t(Platform.OS === "ios" ? "stories.deviceVoiceHintIos" : "stories.deviceVoiceHint", {
                  language: languageName(profile.targetCode, profile.targetLanguage),
                })}
              </Text>
            ) : null}
            <Text style={styles.hint}>{t("stories.tapHint")}</Text>
          </View>
          <ScrollView ref={scroll} contentContainerStyle={styles.text} testID="story-text">
            {story.sentences.map((sentence, i) => {
              const ask = asks.find((a) => a.sentence === i);
              return (
                <React.Fragment key={i}>
                  <SentenceRow
                    sentence={sentence}
                    index={i}
                    active={playback.playing && playback.index === i}
                    showTranslation={!!shown[i]}
                    newLexemes={newSet}
                    selectedLexeme={selected}
                    askedLexeme={ask?.lexeme}
                    glosses={recallOn ? glossesAt(courseId, recall.glosses, i) : undefined}
                    canPlay={canPlay}
                    onToggleTranslation={() => toggleTranslation(i)}
                    onPlay={() => (mode === "device-voice" ? reader.playFrom(i) : player.playFrom(i))}
                    onWord={(lexemeId) => openWord(lexemeId, i)}
                    reading={storyReading}
                  />
                  {ask ? (
                    <View onLayout={(e) => void (askY.current[i] = e.nativeEvent.layout.y)}>
                      <RecallCard
                        ask={ask}
                        sentence={sentence}
                        answer={answers[ask.lexeme] ?? null}
                        onAnswer={(option) => answerAsk(ask, option)}
                        onTurnOff={() => useProgress.getState().setStoryRecall(false)}
                        onResume={waitingAt === i ? (mode === "device-voice" ? reader.play : player.play) : undefined}
                      />
                    </View>
                  ) : null}
                </React.Fragment>
              );
            })}
            <DuoButton label={t("stories.finishReading")} variant="primary" onPress={finishReading} testID="story-finish-reading" />
          </ScrollView>
          {meta ? (
            <WordSheet
              meta={meta}
              isNew={newSet.has(meta.id)}
              picked={picked.includes(meta.id)}
              answered={answers[meta.id] !== undefined}
              onTogglePick={() => togglePick(meta.id)}
              onClose={() => setSelected(null)}
              reading={storyReading?.word(meta.surface)}
            />
          ) : null}
        </>
      ) : phase === "questions" ? (
        <StoryQuestions
          questions={story.questions}
          onDone={(n) => {
            setScore(n);
            setPhase("finished");
          }}
        />
      ) : (
        <View style={styles.center} testID="story-finished">
          <Ionicons name="book" size={48} color={colors.indigo} />
          <Text style={styles.score}>{t("stories.score", { n: score, total: story.questions.length })}</Text>
          {checkCount > 0 ? (
            <>
              <Text style={styles.blurb}>{t("stories.wordsToCheck", { n: checkCount })}</Text>
              <DuoButton label={t("stories.checkWords")} variant="primary" onPress={startCheck} testID="story-check-words" />
            </>
          ) : (
            <DuoButton
              label={t("stories.done")}
              variant="primary"
              onPress={() => {
                useProgress.getState().recordPracticeSession();
                exitScreen();
              }}
              testID="story-done"
            />
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

/** The due words of sentence `i` that get their meaning shown. */
function glossesAt(courseId: string, spots: readonly StoryWordSpot[], i: number) {
  return spots.flatMap((g) => {
    const meta = g.sentence === i ? lexemeMetaFor(courseId, g.lexeme) : undefined;
    return meta ? [{ surface: meta.surface, gloss: meta.gloss }] : [];
  });
}

function omit(record: Record<number, true>, key: number): Record<number, true> {
  const { [key]: _drop, ...rest } = record;
  return rest;
}

const useStyles = makeThemedStyles((colors) => ({
  safe: { flex: 1, backgroundColor: colors.background },
  top: { flexDirection: "row" as const, alignItems: "center" as const, gap: 12, paddingHorizontal: 16, paddingVertical: 8 },
  title: { flex: 1, fontSize: 22, fontWeight: "800" as const, color: colors.text },
  controls: { paddingHorizontal: 20, gap: 8, paddingBottom: 8 },
  note: { fontSize: 14, color: colors.textMuted, backgroundColor: colors.neutral100, borderRadius: radius.md, padding: 10 },
  hint: { fontSize: 13, color: colors.textMuted },
  voiceLabel: { flexDirection: "row" as const, alignItems: "center" as const, gap: 4 },
  text: { paddingHorizontal: 12, paddingBottom: 32, gap: 4 },
  center: { flex: 1, alignItems: "center" as const, justifyContent: "center" as const, gap: 16, padding: 24 },
  score: { fontSize: 22, fontWeight: "800" as const, color: colors.text, textAlign: "center" as const },
  blurb: { fontSize: 16, color: colors.textMuted, textAlign: "center" as const },
}));
