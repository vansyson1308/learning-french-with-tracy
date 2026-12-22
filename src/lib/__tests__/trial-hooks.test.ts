/** P5j in the app: where words join a trial, what each arm sees, and that nothing changes without one. */
import { beforeEach, describe, expect, test } from "bun:test";

import { bridgeFor } from "../bridge/content";
import { loadCourse } from "../course-bundle";
import { dailyWordEntries, syllabusWords } from "../learning/daily-words";
import type { ReviewEvidence } from "../learning/evidence";
import { surfaceFor } from "../learning/ids";
import type { FsrsCardState } from "../learning/scheduler";
import { composeTodayFromSnapshot } from "../learning/today";
import { useProgress } from "../store";
import { storyList } from "../stories/content";
import { sentenceChoice, sentenceFor } from "../stories/other-sentence";
import { planStoryRecall } from "../stories/recall";
import { trialsOf } from "../trial/available";
import { endTrial, enrol, startTrial, type Trial } from "../trial/trial";

const COURSE = "zh-vi";
const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 22, 8);
const { pack } = await loadCourse(COURSE);
const card = (stability: number, due = NOW - 1): FsrsCardState => ({ due, stability, difficulty: 5, scheduled_days: 10, learning_steps: 0, reps: 3, lapses: 0, state: "review", last_review: NOW - 11 * DAY });

describe("a guess before a word", () => {
  const plan = (predictTrial?: Trial) => {
    const words = new Map(syllabusWords(COURSE).map((w) => [w.target, w]));
    const bridged = Object.keys(bridgeFor(COURSE)!.links).flatMap((itemId) => {
      const word = words.get(surfaceFor(COURSE, itemId) ?? "");
      return word ? [{ itemId, word }] : [];
    });
    return composeTodayFromSnapshot({ courseId: COURSE, pack, completedLessons: {}, cards: {}, preset: "long", dailyWords: bridged, dailyNewWords: 15, lexiconWords: syllabusWords(COURSE), bridge: bridgeFor(COURSE), heldElsewhere: new Set(), now: NOW, day: "2026-12-22", predictTrial });
  };
  const guesses = (p: ReturnType<typeof plan>) => p.steps.flatMap((s) => (s.type === "predict" ? [s.itemId] : []));
  const joining = (p: ReturnType<typeof plan>) => p.steps.flatMap((s) => (s.type === "exercise" && s.trial ? [s.trial.word] : []));

  test("without a trial, and after one, the plan is the plan it was", () => {
    const usual = plan();
    expect(guesses(usual).length).toBeGreaterThan(1);
    expect(joining(usual)).toEqual([]);
    expect(plan(endTrial(startTrial("predict", NOW), NOW))).toEqual(usual);
    expect(guesses(plan({ ...endTrial(startTrial("predict", NOW), NOW), ordinaryFromNow: true }))).toEqual([]);
  });

  test("in a trial the same words are taught, and only arm 1 is guessed first", () => {
    const usual = plan();
    let split = 0;
    for (let i = 0; i < 6; i++) {
      const p = plan(startTrial("predict", NOW - i * 7919));
      const words = joining(p);
      expect(words.map((w) => w.itemId)).toEqual(guesses(usual));
      expect(guesses(p)).toEqual(words.flatMap((w) => (w.arm === 1 ? [w.itemId] : [])));
      expect(p.steps.filter((s) => s.type !== "predict").map((s) => s.stepId)).toEqual(usual.steps.filter((s) => s.type !== "predict").map((s) => s.stepId));
      if (words.some((w) => w.arm === 0) && words.some((w) => w.arm === 1)) split += 1;
    }
    expect(split).toBeGreaterThan(0);
  });
});

describe("a question inside a story", () => {
  const story = storyList(COURSE).find((s) => s.sentences.length >= 24 && s.tokens >= 200)!;
  const cards = Object.fromEntries(story.lexemes.map((id) => [`${id}|recognize`, card(10)]));
  const plan = (trial?: Trial) => planStoryRecall({ courseId: COURSE, story, cards, encounters: [], now: NOW, enabled: true, trial });

  test("arm 0 is not asked and joins with the others; until its outcome no word of the trial is asked again", () => {
    const usual = plan();
    expect(usual.asks.length).toBeGreaterThan(1);
    expect(plan(endTrial(startTrial("storyRecall", NOW), NOW))).toEqual(usual);
    let split = 0;
    for (let i = 0; i < 8; i++) {
      const trial = startTrial("storyRecall", NOW - i * 7919);
      const p = plan(trial);
      expect(p.trialWords!.map((w) => w.itemId).sort()).toEqual(usual.asks.map((a) => a.lexeme).sort());
      expect(p.asks.map((a) => a.lexeme).sort()).toEqual(p.trialWords!.flatMap((w) => (w.arm === 1 ? [w.itemId] : [])).sort());
      const left = p.trialWords!.filter((w) => w.arm === 0).map((w) => w.itemId);
      if (left.length > 0) split += 1;
      const later = plan(enrol(trial, p.trialWords!, NOW));
      for (const w of p.trialWords!) expect(later.asks.map((a) => a.lexeme)).not.toContain(w.itemId);
    }
    expect(split).toBeGreaterThan(0);
  });
});

describe("another sentence", () => {
  const cards = Object.fromEntries(storyList(COURSE).flatMap((s) => s.lexemes.map((id) => [`${id}|recognize`, card(60)])));
  const own = { target: "own", native: "câu quen" };
  const args = (itemId: string, trial?: Trial) => ({ courseId: COURSE, itemId, own, cards, reviewLog: [{ cardKey: `${itemId}|recognize`, courseId: COURSE }] as never, trial });
  const itemId = [...new Set(storyList(COURSE).flatMap((s) => s.lexemes))].find((id) => sentenceFor(args(id))!.target !== "own")!;

  test("arm 0 keeps the sentence it knows; a word with no other sentence does not join", () => {
    for (const arm of [0, 1] as const) {
      const trial = enrol(startTrial("otherSentence", NOW), [{ itemId, length: 2, arm }], NOW);
      expect(sentenceFor(args(itemId, trial))!.target === "own").toBe(arm === 0);
    }
    // The tried way never falls back to the known sentence, whatever the number of answers.
    const tried = enrol(startTrial("otherSentence", NOW), [{ itemId, length: 2, arm: 1 }], NOW);
    for (let n = 0; n < 6; n++) expect(sentenceFor({ ...args(itemId, tried), reviewLog: Array(n).fill({ cardKey: `${itemId}|recognize`, courseId: COURSE }) as never })!.target).not.toBe("own");
    const fresh = sentenceChoice(args(itemId, startTrial("otherSentence", NOW)));
    expect(fresh.trialWord?.itemId).toBe(itemId);
    expect(fresh.sentence!.target === "own").toBe(fresh.trialWord!.arm === 0);
    expect(sentenceChoice(args(itemId)).trialWord).toBeUndefined();
    expect(sentenceChoice({ ...args("zh:w:none", startTrial("otherSentence", NOW)) })).toEqual({ sentence: own });
  });
});

describe("what a course offers", () => {
  test("only comparisons with enough words, counted for this learner", async () => {
    expect(trialsOf(COURSE)).toEqual(["predict", "storyRecall", "otherSentence"]);
    const known = Object.fromEntries(dailyWordEntries(COURSE).map((e) => [`${e.id}|recognize`, card(10)]));
    expect(trialsOf(COURSE, known)).not.toContain("predict");
    await loadCourse("fr-vi");
    expect(trialsOf("fr-vi")).toEqual([]);
    await loadCourse("de-vi");
    // The guesses of the European courses need words of an English course.
    expect(trialsOf("de-vi")).toEqual(["storyRecall", "otherSentence"]);
  });
});

describe("the store", () => {
  const ev = (over: Partial<ReviewEvidence> = {}): ReviewEvidence => ({ cardKey: { itemId: "zh:w:水", skill: "recognize" }, sessionId: "s", exerciseId: "e", modality: "recognizeText", srsRole: "assessment", source: "today", correct: true, hinted: false, assisted: false, toleranceUsed: false, latencyMs: 900, attemptIndex: 0, ...over });
  const word = () => useProgress.getState().trials.predict?.words["zh:w:水"];

  beforeEach(() => {
    const trial = enrol(startTrial("predict", Date.now() - 9 * DAY), [{ itemId: "zh:w:水", length: 1, arm: 1 }], Date.now() - 9 * DAY);
    useProgress.setState({ activeCourseId: COURSE, reviewLog: [], trials: { predict: trial }, courses: { [COURSE]: { xp: 0, completedLessons: {}, mistakes: [], wordStats: {}, cards: { "zh:w:水|recognize": card(10, Date.now() - 1) } } } as never });
  });

  test("a review of the word is its outcome, and undo takes it back", () => {
    expect(useProgress.getState().submitEvidence(ev(), COURSE)).toBe(true);
    expect(word()!.right).toBe(true);
    expect(word()!.answeredAt).toBe(useProgress.getState().reviewLog[0]!.at);
    expect(useProgress.getState().undoLastReview(COURSE)).toBe(true);
    expect(word()!.right).toBeUndefined();
  });

  test("undoing the answer that ended a trial brings the trial back", () => {
    const words = Object.fromEntries(([0, 1] as const).flatMap((arm) => Array.from({ length: arm === 0 ? 60 : 59 }, (_, i) => [`zh:w:${arm}${i}`, { arm, at: 0, group: "g", right: arm === 1, answeredAt: 8 * DAY }])));
    const running = useProgress.getState().trials.predict!;
    const before = { predict: { ...running, words: { ...words, ...running.words } } };
    useProgress.setState({ trials: before });
    useProgress.getState().submitEvidence(ev(), COURSE);
    expect(useProgress.getState().trials.predict!.result?.counts[1]).toEqual({ right: 60, total: 60 });
    useProgress.getState().undoLastReview(COURSE);
    expect(useProgress.getState().trials).toEqual(before);
  });

  test("an answer inside a story, a retry and a hint are not", () => {
    for (const over of [{ source: "story" as const }, { attemptIndex: 1 }, { hinted: true }, { srsRole: "practice" as const }]) {
      useProgress.getState().submitEvidence(ev(over), COURSE);
      expect(word()!.right).toBeUndefined();
    }
  });

  test("starting, joining, stopping; the story trial goes with its switch", () => {
    const s = useProgress.getState();
    s.setStoryRecall(false);
    s.startTrial("storyRecall");
    expect(useProgress.getState().storyRecall).toBe(true);
    expect(useProgress.getState().trials.predict!.endedAt).toBeDefined();
    s.joinTrial("storyRecall", [{ itemId: "zh:w:水", length: 1 }]);
    expect(Object.keys(useProgress.getState().trials.storyRecall!.words)).toEqual(["zh:w:水"]);
    s.setStoryRecall(false);
    expect(useProgress.getState().trials.storyRecall).toMatchObject({ words: {}, result: { counts: [{ total: 0 }, { total: 0 }] } });
    s.setOrdinaryFromNow("storyRecall", true);
    expect(useProgress.getState().trials.storyRecall!.ordinaryFromNow).toBe(true);
  });
});
