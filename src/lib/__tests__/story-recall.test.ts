/**
 * P5i: words in stories. What may reach the scheduler, which sentences ask, where the voice waits, which story comes
 * first, what Today asks first, which sentence a stable word shows, and the pair of words mixed up twice.
 */
import { describe, expect, test } from "bun:test";

import { getPack } from "../content";
import { chosenWord, confusionToContrast, looksAlike } from "../learning/confusions";
import { syllabusWords } from "../learning/daily-words";
import { applyEvidence } from "../learning/engine";
import { itemIdFor } from "../learning/ids";
import { lexemeMetaFor } from "../learning/lexicon-index";
import type { ReviewLogEntry } from "../learning/review-log";
import type { FsrsCardState } from "../learning/scheduler";
import { composeTodayFromSnapshot } from "../learning/today";
import { createEnvelope, stageImport } from "../persistence/backup-core";
import { learnerDataFromBlob } from "../persistence/learner";
import { migrateProgress, PERSIST_VERSION } from "../persistence/migrations";
import { buildCheckEvidence } from "../session/evidence";
import type { ExerciseStep, SessionDefinition } from "../session/types";
import { useProgress } from "../store";
import { STORY_BANDS } from "../stories/bands";
import { storyList } from "../stories/content";
import { appendEncounters, ENCOUNTERS_MAX, inTextEvidence, justLookedUp, lookedUpWords, sentenceRanges, storiesReadLately, type Encounter, type InTextAnswer, type PassiveEncounter } from "../stories/encounters";
import { sentenceFor } from "../stories/other-sentence";
import { initialStoryPlayback, storyPlaybackReducer } from "../stories/playback";
import { initialReadAlong, readAlongCommand, readAlongReducer } from "../stories/read-along";
import { ASK_EVERY_SENTENCES, ASK_MAX, askIsOpen, planStoryRecall, READING_TIME, sentencesWith, storyAsks } from "../stories/recall";
import { recordAnswer, recordExposure, recordLookUp } from "../stories/record";
import { rankStories, todayStorySuggestion } from "../stories/selection";
import { glossSenses, senseStandsIn, shareSense } from "../stories/sense";

const lexemeId = (courseId: string, surface: string) => storyList(courseId).flatMap((s) => s.lexemes).find((id) => lexemeMetaFor(courseId, id)!.surface === surface)!;
const syllabusIds = (courseId: string) => syllabusWords(courseId).map((w) => itemIdFor(courseId, w.target));
const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 22, 12);
const C = "es-vi";
const COURSES = ["fr-en", "fr-vi", "en-vi", "es-vi", "de-vi", "it-vi", "ja-vi", "zh-vi", "ko-vi"];

/** A card reviewed `daysAgo` days ago whose recall falls to 90 % after `stability` days. */
const card = (stability: number, daysAgo: number, due = NOW - 1): FsrsCardState => ({
  due, stability, difficulty: 5, elapsed_days: 0, scheduled_days: 1, reps: 4, lapses: 0, learning_steps: 0, state: "review", last_review: NOW - daysAgo * DAY,
}) as unknown as FsrsCardState;
const strong = () => card(10, 11);
const weak = () => card(1, 60);
const cardsOf = (ids: readonly string[], make: () => FsrsCardState) => Object.fromEntries(ids.map((id) => [`${id}|recognize`, make()]));

const story = storyList(C).find((s) => s.sentences.length >= 24)!;
const plan = (over: Partial<Parameters<typeof planStoryRecall>[0]> = {}) =>
  planStoryRecall({ courseId: C, story, cards: cardsOf(story.lexemes, strong), encounters: [], now: NOW, enabled: true, ...over });

describe("what may reach the scheduler", () => {
  test("by type: only an in-text answer can be turned into evidence", () => {
    const at = { at: NOW, courseId: C, story: story.id };
    const answer: InTextAnswer = { kind: "in-text-answer", ...at, sentence: 1, lexeme: "es:w:x", correct: true };
    expect(inTextEvidence(answer, { sessionId: "s", latencyMs: 5 })).toMatchObject({ srsRole: "assessment", source: "story", attemptIndex: 0, cardKey: { itemId: "es:w:x", skill: "recognize" } });
    const others: Encounter[] = [
      { kind: "passive-read", ...at, from: 0, to: 3 },
      { kind: "passive-listen", ...at, from: 0, to: 3 },
      { kind: "gloss-tap", ...at, sentence: 1, lexeme: "es:w:x" },
    ];
    // @ts-expect-error passive reading is not an answer
    void (() => inTextEvidence(others[0] as PassiveEncounter, { sessionId: "s", latencyMs: 0 }));
    // @ts-expect-error listening is not an answer
    void (() => inTextEvidence(others[1] as PassiveEncounter, { sessionId: "s", latencyMs: 0 }));
    // @ts-expect-error looking a word up is not an answer
    void (() => inTextEvidence(others[2] as Extract<Encounter, { kind: "gloss-tap" }>, { sessionId: "s", latencyMs: 0 }));
  });

  test("in the store: reading, listening and looking up leave cards and review log untouched; an answer moves its card once a session", () => {
    const opened = Date.now();
    const lexeme = story.lexemes[0]!;
    const cards = cardsOf(story.lexemes, () => ({ ...card(10, 11, opened - 1), last_review: opened - 11 * DAY }));
    useProgress.setState({ activeCourseId: C, courses: { [C]: { xp: 0, completedLessons: {}, mistakes: [], wordStats: {}, cards } } as never, reviewLog: [], encounters: [] });
    const at = { courseId: C, story: story.id };
    recordExposure(at, { heard: [0, 1, 2, 5], readSentences: story.sentences.length });
    recordLookUp(at, 0, lexeme);
    let state = useProgress.getState();
    expect(state.encounters.map((e) => e.kind)).toEqual(["passive-listen", "passive-listen", "passive-read", "gloss-tap"]);
    expect(state.courses[C]!.cards).toBe(cards);
    expect(state.reviewLog).toEqual([]);

    const args = { sessionId: "story-1", openedAt: opened };
    recordAnswer(at, { sentence: 0, lexeme, correct: true }, args);
    recordAnswer(at, { sentence: 0, lexeme, correct: false }, args);
    state = useProgress.getState();
    expect(state.reviewLog.map((e) => [e.source, e.mutation !== undefined])).toEqual([["story", true], ["story", false]]);
    expect(state.courses[C]!.cards![`${lexeme}|recognize`]!.last_review).toBeGreaterThanOrEqual(opened);
    expect(Object.keys(state.courses[C]!.cards!).filter((k) => state.courses[C]!.cards![k] !== cards[k])).toEqual([`${lexeme}|recognize`]);
    useProgress.setState({ courses: {}, reviewLog: [], encounters: [] });
  });

  test("ranges and the cap", () => {
    expect(sentenceRanges([5, 0, 2, 1, 1])).toEqual([{ from: 0, to: 2 }, { from: 5, to: 5 }]);
    const one: Encounter = { kind: "gloss-tap", at: 1, courseId: C, story: "s", sentence: 0, lexeme: "x" };
    const full = Array.from({ length: ENCOUNTERS_MAX }, () => one);
    const out = appendEncounters(full, [{ ...one, at: 2 }]);
    expect(out.length).toBe(ENCOUNTERS_MAX);
    expect(out[out.length - 1]!.at).toBe(2);
  });
});

describe("which sentences ask", () => {
  test("every course, every story: at most one question in 8 sentences, 5 a story, never a new word of the story", () => {
    let asked = 0;
    for (const courseId of COURSES) {
      for (const s of storyList(courseId)) {
        const { asks, glosses } = planStoryRecall({ courseId, story: s, cards: cardsOf(s.lexemes, strong), encounters: [], now: NOW, enabled: true });
        asked += asks.length;
        expect(glosses).toEqual([]);
        expect(asks.length).toBeLessThanOrEqual(Math.min(ASK_MAX, Math.floor(s.sentences.length / ASK_EVERY_SENTENCES)));
        asks.forEach((a, i) => {
          expect(s.newLexemes).not.toContain(a.lexeme);
          expect(s.sentences[a.sentence]!.pieces.some((p) => p[1] === a.lexeme)).toBe(true);
          if (i > 0) expect(a.sentence - asks[i - 1]!.sentence).toBeGreaterThanOrEqual(ASK_EVERY_SENTENCES);
        });
      }
    }
    expect(asked).toBeGreaterThan(100);
  });

  test("a due word with weak recall is shown its meaning and never asked; a word not due, or never reviewed, gets neither", () => {
    const weakPlan = plan({ cards: cardsOf(story.lexemes, weak) });
    expect(weakPlan.asks).toEqual([]);
    expect(weakPlan.glosses.length).toBeGreaterThan(0);
    expect(plan({ cards: cardsOf(story.lexemes, () => card(10, 11, NOW + DAY)) })).toEqual({ asks: [], glosses: [] });
    expect(plan({ cards: cardsOf(story.lexemes, () => ({ ...strong(), last_review: undefined }) as FsrsCardState) })).toEqual({ asks: [], glosses: [] });
    expect(plan({ enabled: false })).toEqual({ asks: [], glosses: [] });
  });

  test("the first reading of a hard story asks nothing; the second does", () => {
    const known = story.lexemes.filter((id) => !story.newLexemes.includes(id)).slice(0, story.lexemes.length - 8);
    const cards = cardsOf(known, strong);
    expect(plan({ cards }).asks).toEqual([]);
    const read: Encounter = { kind: "passive-read", at: NOW - 3 * DAY, courseId: C, story: story.id, from: 0, to: 9 };
    expect(plan({ cards, encounters: [read] }).asks.length).toBeGreaterThan(0);
    const heard = (to: number): Encounter => ({ ...read, kind: "passive-listen", to }) as Encounter;
    expect(plan({ cards, encounters: [heard(story.sentences.length - 1)] }).asks.length).toBeGreaterThan(0);
    expect(plan({ cards, encounters: [heard(3)] }).asks).toEqual([]);
  });

  test("a story read to the end a few hours ago asks nothing", () => {
    const read: Encounter = { kind: "passive-read", at: NOW - 3_600_000, courseId: C, story: story.id, from: 0, to: 9 };
    expect(plan({ encounters: [read] }).asks).toEqual([]);
  });

  test("a word is asked, and its meaning shown, only where the sentence's translation has that meaning", () => {
    for (const courseId of COURSES) {
      for (const s of storyList(courseId)) {
        for (const make of [strong, weak]) {
          const { asks, glosses } = planStoryRecall({ courseId, story: s, cards: cardsOf(s.lexemes, make), encounters: [], now: NOW, enabled: true });
          for (const spot of [...asks, ...glosses]) expect(senseStandsIn(courseId, spot.lexeme, s.sentences[spot.sentence]!.translation)).toBe(true);
        }
      }
    }
    // The links found wrong in review: Sie (you) → sie (she), auf (on) → auf (open), das (the) → das (that), ora (now) → l'ora (hour).
    for (const [courseId, id, translation] of [
      ["de-vi", "de:w:sie", "Ở đây có trà không anh?"],
      ["de-vi", "de:w:sie", "Cô ấy uống nước ép."],
      ["de-vi", "de:w:das", "Đứa trẻ uống sữa."],
      ["de-vi", "de:w:auf", "Tôi ở trên đường cao tốc bảy tiếng."],
      ["it-vi", lexemeId("it-vi", "l'ora"), "Giờ mình phải đi."],
    ] as const) expect({ id, asked: senseStandsIn(courseId, id, translation) }).toEqual({ id, asked: false });
    expect(senseStandsIn("de-vi", "de:w:wasser", "Giờ nghỉ mọi người uống nước.")).toBe(true);
  });

  test("the meanings of a gloss", () => {
    expect(glossSenses("chúng ta (gồm cả người nghe); mình / ta")).toEqual(["chúng ta", "mình", "ta"]);
    expect(glossSenses("to like, to love")).toEqual(["like", "love"]);
    expect(shareSense("chúng tôi; chúng ta", "chúng ta (gồm cả người nghe)")).toBe(true);
    expect(shareSense("rượu vang", "chân")).toBe(false);
  });

  test("a word looked up or answered in a story today is not asked", () => {
    const first = plan().asks[0]!;
    const tap: Encounter = { kind: "gloss-tap", at: NOW - 3_600_000, courseId: C, story: story.id, sentence: 0, lexeme: first.lexeme };
    expect(plan({ encounters: [tap] }).asks.map((a) => a.lexeme)).not.toContain(first.lexeme);
    expect(plan({ encounters: [{ ...tap, at: NOW - 2 * DAY }] }).asks).toEqual(plan().asks);
  });

  test("seeing the meaning, or the translation of a sentence with the word, closes the question", () => {
    const ask = plan().asks[0]!;
    const open = (glosses: string[], translations: number[]) => askIsOpen(story, ask, { glosses: new Set(glosses), translations: new Set(translations) });
    const holding = sentencesWith(story, ask.lexeme);
    expect(open([], [])).toBe(true);
    expect(open([ask.lexeme], [])).toBe(false);
    for (const i of holding) expect(open([], [i])).toBe(false);
    expect(open([], story.sentences.map((_, i) => i).filter((i) => !holding.includes(i)))).toBe(true);
  });

  test("the question has the word's meaning among its options, the same on the same day", () => {
    const build = () => storyAsks({ courseId: C, story, plan: plan(), lookup: (id) => lexemeMetaFor(C, id), pool: syllabusWords(C), day: "2026-12-22" });
    const asks = build();
    expect(asks.length).toBe(plan().asks.length);
    for (const a of asks) expect(a.exercise.options[a.exercise.correct]!.text).toBe(lexemeMetaFor(C, a.lexeme)!.gloss);
    expect(build()).toEqual(asks);
  });
});

describe("the voice waits at the end of a sentence", () => {
  const stops = new Set([1]);
  test("bundled audio", () => {
    const r = storyPlaybackReducer(4, stops);
    let s = r(r(initialStoryPlayback, { type: "play" }), { type: "sentenceEnded" });
    expect(s).toMatchObject({ index: 1, playing: true });
    s = r(s, { type: "sentenceEnded" });
    expect(s).toMatchObject({ index: 2, playing: false });
    expect(s.waitsAfter).toBe(1);
    const on = r(s, { type: "play" });
    expect(on).toMatchObject({ index: 2, playing: true });
    // A pause of the learner in the next sentence is not a question.
    expect(r(on, { type: "pause" }).waitsAfter).toBeUndefined();
  });
  test("device voice", () => {
    const r = readAlongReducer(4, stops);
    let s = r(initialReadAlong, { type: "playFrom", index: 1 });
    s = r(s, { type: "utteranceDone", utterance: s.utterance });
    expect(readAlongCommand(s)).toEqual({ kind: "stop" });
    s = r(s, { type: "play" });
    expect(readAlongCommand(s)).toMatchObject({ kind: "speak", index: 2 });
  });
  test("after the last sentence the story simply ends", () => {
    const r = storyPlaybackReducer(2, stops);
    expect(r({ index: 1, playing: true, finishedOnce: false }, { type: "sentenceEnded" })).toEqual({ index: null, playing: false, finishedOnce: true });
  });
});

describe("which story comes first", () => {
  const stories = storyList(C);
  test("without a time, and with nothing due, the order is the old one", () => {
    const cards = cardsOf(stories[0]!.lexemes, () => card(10, 1, NOW + DAY));
    const ids = (now?: number) => rankStories(stories, cards, now).map((p) => p.story.id);
    expect(ids(NOW)).toEqual(ids());
  });
  test("among readable stories the one with more due words comes first; hard stories stay in order of closeness", () => {
    const all = [...new Set(stories.flatMap((s) => s.lexemes))];
    const chosen = stories[stories.length - 1]!;
    const cards = { ...cardsOf(all, () => card(10, 1, NOW + DAY)), ...cardsOf(chosen.lexemes, strong) };
    expect(rankStories(stories, cards, NOW)[0]!.story.id).toBe(chosen.id);
    // Where words are still missing, more due words never lift a story over one of a lower band.
    const missing = cardsOf(all.filter((_, i) => i % 12 !== 0), strong);
    const bands = rankStories(stories, missing, NOW).filter((p) => p.reason === "target").map((p) => STORY_BANDS.indexOf(p.story.band));
    expect(new Set(bands).size).toBeGreaterThan(1);
    expect(bands).toEqual([...bands].sort((a, b) => a - b));
    const stretch = rankStories(stories, cardsOf(stories[3]!.lexemes.slice(0, 5), strong), NOW).filter((p) => p.reason === "stretch");
    expect(stretch.map((p) => p.unknown.length)).toEqual(stretch.map((p) => p.unknown.length).sort((a, b) => a - b));
  });
});

describe("a story read this week", () => {
  const stories = storyList(C);
  const cards = cardsOf(stories[0]!.lexemes, () => card(10, 1, NOW + DAY));
  const read = (id: string, days: number): Encounter => ({ kind: "passive-read", at: NOW - days * DAY, courseId: C, story: id, from: 0, to: 9 });
  test("waits behind the other readable ones, and comes back", () => {
    const pick = (days?: number) => {
      const s = todayStorySuggestion(stories, cards, NOW, storiesReadLately(days === undefined ? [] : [read(first, days)], C, NOW));
      return s?.kind === "story" ? s.pick.story.id : null;
    };
    const suggestion = todayStorySuggestion(stories, cards, NOW);
    const first = suggestion?.kind === "story" ? suggestion.pick.story.id : "";
    expect(pick()).toBe(first);
    expect(pick(1)).not.toBe(first);
    expect(pick(1)).not.toBeNull();
    expect(pick(8)).toBe(first);
  });
  test("is still offered when nothing else is readable", () => {
    const all = new Set(stories.map((s) => s.id));
    const first = todayStorySuggestion(stories, cards, NOW);
    expect(todayStorySuggestion(stories, cards, NOW, all)).toEqual(first);
    expect(storiesReadLately([read("x", 1)], "fr-vi", NOW).size).toBe(0);
  });
});

describe("Today asks a well-known word that was looked up", () => {
  const pack = getPack(C);
  const ids = syllabusWords(C).slice(0, 8).map((w) => `${[...storyWordsById()].find(([, s]) => s === w.target)?.[0]}`).filter((id) => id !== "undefined");
  function storyWordsById(): Map<string, string> {
    return new Map(storyList(C).flatMap((s) => s.lexemes).map((id) => [id, lexemeMetaFor(C, id)!.surface]));
  }
  const tap = (lexeme: string, at = NOW - DAY): Encounter => ({ kind: "gloss-tap", at, courseId: C, story: "s", sentence: 0, lexeme });

  test("only stable cards, not reviewed since the look-up, at most 3, the latest first", () => {
    const cards = cardsOf(["a", "b", "c", "d", "e"].map((x) => `es:w:${x}`), () => card(30, 5, NOW + 9 * DAY));
    const taps = ["a", "b", "c", "d"].map((x, i) => tap(`es:w:${x}`, NOW - DAY - (5 - i) * 3_600_000));
    expect(lookedUpWords(taps, C, cards, NOW)).toEqual(["es:w:d", "es:w:c", "es:w:b"]);
    expect(lookedUpWords([tap("es:w:a", NOW - 6 * DAY)], C, cards, NOW)).toEqual([]);
    expect(lookedUpWords([tap("es:w:a")], C, { "es:w:a|recognize": card(20, 5) }, NOW)).toEqual([]);
    expect(lookedUpWords([tap("es:w:a")], "fr-vi", cards, NOW)).toEqual([]);
  });

  test("not minutes after the meaning was read, and not for a word whose question was answered just before", () => {
    const cards = cardsOf(["es:w:a"], () => card(60, 35, NOW + 25 * DAY));
    expect(lookedUpWords([tap("es:w:a", NOW - 120_000)], C, cards, NOW)).toEqual([]);
    expect(lookedUpWords([tap("es:w:a", NOW - 21 * 3_600_000)], C, cards, NOW)).toEqual(["es:w:a"]);
    const answered: Encounter = { kind: "in-text-answer", at: NOW - DAY - 30_000, courseId: C, story: "s", sentence: 0, lexeme: "es:w:a", correct: true };
    expect(lookedUpWords([answered, tap("es:w:a")], C, cards, NOW)).toEqual([]);
  });

  test("it is the first review, once; nothing looked up leaves the plan as it was", () => {
    expect(ids.length).toBeGreaterThan(3);
    const cards = { ...cardsOf(ids.slice(1), strong), ...cardsOf(ids.slice(0, 1), () => card(30, 5, NOW + 9 * DAY)) };
    const compose = (lookedUp?: string[]) =>
      composeTodayFromSnapshot({ courseId: C, pack, completedLessons: {}, cards, preset: "regular", lexiconWords: syllabusWords(C), now: NOW, day: "2026-12-22", lookedUp });
    const warm = (p: ReturnType<typeof compose>) => p.steps.flatMap((s) => (s.type === "exercise" && s.phase === "warmup" ? [s.evidence!.itemId] : []));
    expect(JSON.stringify(compose([]))).toBe(JSON.stringify(compose()));
    expect(warm(compose())).not.toContain(ids[0]!);
    const out = compose([ids[0]!]);
    expect(warm(out)[0]).toBe(ids[0]!);
    expect(out.backlogRemaining).toBe(compose().backlogRemaining);
    // After a break the few reviews are for due words only.
    const back = (lookedUp?: string[]) => composeTodayFromSnapshot({ courseId: C, pack, completedLessons: {}, cards: { ...cardsOf(syllabusIds(C), strong), ...cardsOf(ids.slice(0, 1), () => card(30, 5, NOW + 9 * DAY)) }, preset: "regular", lexiconWords: syllabusWords(C), now: NOW, day: "2026-12-22", comeback: true, lookedUp });
    expect(back().comeback).toBe(true);
    expect(JSON.stringify(back([ids[0]!]))).toBe(JSON.stringify(back()));
    // A due word looked up moves to the front and is not asked twice.
    const due = warm(compose([ids[2]!]));
    expect(due[0]).toBe(ids[2]!);
    expect(new Set(due).size).toBe(due.length);
    // Looked up an hour ago, a due word waits: the answer was just on the screen.
    const first = warm(compose())[0]!;
    const tapped = [{ kind: "gloss-tap", courseId: C, lexeme: first, story: "s", at: NOW - 3_600_000 }] as Encounter[];
    const waiting = composeTodayFromSnapshot({ courseId: C, pack, completedLessons: {}, cards, preset: "regular", lexiconWords: syllabusWords(C), now: NOW, day: "2026-12-22", justLookedUp: justLookedUp(tapped, C, NOW) });
    expect(warm(waiting)).not.toContain(first);
    expect([...justLookedUp(tapped, C, NOW + 20 * 3_600_000)]).toEqual([]);
  });
});

describe("another sentence for a stable word", () => {
  const all = [...new Set(storyList(C).flatMap((s) => s.lexemes))];
  const itemId = all.find((id) => storyList(C).flatMap((s) => s.sentences).filter((s) => s.pieces.some((p) => p[1] === id)).length > 6)!;
  const own = { target: "own", native: "của nó" };
  const answers = (n: number) => Array.from({ length: n }, () => ({ courseId: C, cardKey: `${itemId}|recognize` }) as ReviewLogEntry);
  const at = (stability: number, n: number, known = all) =>
    sentenceFor({ courseId: C, itemId, own, cards: cardsOf(known, () => card(stability, 1)), reviewLog: answers(n) });

  test("a word that is not stable keeps its own", () => {
    for (let n = 0; n < 5; n++) expect(at(20.9, n)).toBe(own);
  });
  test("two answers in a row never show the same one", () => {
    for (let n = 0; n < 20; n++) expect(at(21, n)!.target).not.toBe(at(21, n + 1)!.target);
  });
  test("a sentence with a word the learner does not know is never used", () => {
    for (let n = 0; n < 5; n++) expect(at(40, n, [itemId])).toBe(own);
  });
});

describe("two words mixed up", () => {
  test("look-alikes by spelling, in every script", () => {
    for (const [a, b] of [["Wein", "Bein"], ["hombre", "hombro"], ["sweet", "sweat"], ["今天", "昨天"], ["불", "물"], ["はな", "はし"], ["男人", "女人"]]) expect({ a, b, alike: looksAlike(a!, b!) }).toEqual({ a: a!, b: b!, alike: true });
    for (const [a, b] of [["monnaie", "argent"], ["gauche", "droite"], ["猫", "犬"], ["학교", "사람"], ["a", "e"], ["Wein", "Wein"], ["男人", "中国人"], ["不好意思", "晚上好"], ["passaporto", "aeroporto"], ["orecchio", "braccio"]]) expect({ a, b, alike: looksAlike(a!, b!) }).toEqual({ a: a!, b: b!, alike: false });
  });

  const G = "de-vi";
  const [wine, leg] = ["Wein", "Bein"].map((lemma) => syllabusWords(G).find((w) => w.target.endsWith(` ${lemma}`))!);
  const step = (id: string): ExerciseStep => ({
    type: "exercise",
    stepId: "x",
    exercise: { type: "select", id: "x", mode: "targetToNative", prompt: wine!.target, options: [{ text: wine!.native }, { text: leg!.native }], correct: 0 },
    evidence: { itemId: id, srsRole: "assessment" },
  });
  const definition = { kind: "today", courseId: G, evidenceSource: "today" } as SessionDefinition;
  const evidence = (sessionId: string, answer: number) =>
    buildCheckEvidence({ definition, step: step("de:w:wein"), sessionId, correct: answer === 0, attemptIndex: 0, latencyMs: 1, answer })!;

  test("the wrong word chosen is noted by its id, and a right answer notes nothing", () => {
    expect(evidence("s", 1).chosen).toBe("de:w:bein");
    expect("chosen" in evidence("s", 0)).toBe(false);
    expect(chosenWord(G, "de:w:wein", step("de:w:wein").exercise, 1)).toBe("de:w:bein");
  });

  test("the note survives a backup, and an undo takes it away with its review", () => {
    const cards = { "de:w:wein|recognize": { ...strong(), last_review: Date.now() - 3 * DAY } };
    useProgress.setState({ activeCourseId: G, courses: { [G]: { xp: 0, completedLessons: {}, mistakes: [], wordStats: {}, cards } } as never, reviewLog: [] });
    expect(useProgress.getState().submitEvidence(evidence("s", 1), G)).toBe(true);
    const { reviewLog, courses } = useProgress.getState();
    expect(reviewLog[0]!.chosen).toBe("de:w:bein");
    const state = { ...migrateProgress({} as never, 0, new Date()), activeCourseId: G, courses, reviewLog };
    const staged = stageImport(JSON.stringify(createEnvelope(state as never, learnerDataFromBlob(state as never), PERSIST_VERSION, new Date())), new Date());
    expect(staged.ok && staged.learner.reviewLog[0]!.chosen).toBe("de:w:bein");
    expect(useProgress.getState().undoLastReview(G)).toBe(true);
    expect(useProgress.getState().reviewLog).toEqual([]);
    expect(useProgress.getState().courses[G]!.cards).toEqual(cards);
    useProgress.setState({ courses: {}, reviewLog: [] });
  });

  test("after the second time: one practice question with both; after it, none until they are mixed up twice again", () => {
    let course = { xp: 0, completedLessons: {}, mistakes: [], wordStats: {}, cards: {} } as never;
    let log: ReviewLogEntry[] = [];
    const answer = (sessionId: string, i: number) => {
      const out = applyEvidence({ courseId: G, course, reviewLog: log, ev: evidence(sessionId, i), now: NOW + log.length });
      [course, log] = [out.course as never, out.reviewLog];
    };
    answer("s1", 1);
    expect(confusionToContrast(log, G)).toBeNull();
    answer("s2", 1);
    const pair = confusionToContrast(log, G);
    expect(pair).toEqual({ target: "de:w:wein", chosen: "de:w:bein" });
    const compose = (confusion?: typeof pair) =>
      composeTodayFromSnapshot({ courseId: G, pack: getPack(G), completedLessons: {}, cards: {}, preset: "short", lexiconWords: syllabusWords(G), now: NOW, day: "2026-12-22", confusion });
    const added = compose(pair).steps.filter((s) => s.stepId.startsWith("contrast-")) as ExerciseStep[];
    expect(added).toHaveLength(1);
    expect(added[0]!.evidence).toEqual({ itemId: "de:w:wein", srsRole: "practice" });
    expect(added[0]!.contrastWith).toBe("de:w:bein");
    expect(JSON.stringify(compose(null))).toBe(JSON.stringify(compose()));
    log = [...log, { ...log[0]!, exerciseId: added[0]!.exercise.id, correct: true, chosen: undefined }];
    expect(confusionToContrast(log, G)).toBeNull();
    answer("s3", 1);
    expect(confusionToContrast(log, G)).toBeNull();
    answer("s4", 1);
    expect(confusionToContrast(log, G)).toEqual(pair);
  });
});

test("asking and showing meanings adds at most 0.3 of the assumed reading time, in every story (an estimate, nobody was timed)", () => {
  let worst = 0;
  const { wordsPerMinute, askSeconds, glossSeconds } = READING_TIME;
  for (const courseId of COURSES) {
    for (const s of storyList(courseId)) {
      const base = (s.tokens / wordsPerMinute) * 60;
      // All due words strong, all weak, and half and half.
      const mixed = Object.fromEntries(s.lexemes.map((id, i) => [`${id}|recognize`, i % 2 ? strong() : weak()]));
      for (const cards of [cardsOf(s.lexemes, strong), cardsOf(s.lexemes, weak), mixed]) {
        const { asks, glosses } = planStoryRecall({ courseId, story: s, cards, encounters: [], now: NOW, enabled: true });
        worst = Math.max(worst, (base + asks.length * askSeconds + glosses.length * glossSeconds) / base);
      }
    }
  }
  expect(worst).toBeGreaterThan(1.2);
  expect(worst).toBeLessThanOrEqual(1.3);
});
