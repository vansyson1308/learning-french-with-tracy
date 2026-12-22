/**
 * P5h: the guess before a word is taught (src/lib/bridge). On the real compiled data: what each kind of link asks, that
 * a false friend never stands without its sentence and its trap, that a sound question rests on words the learner
 * holds, and that a course without a bridge composes exactly the plan it composed before.
 */
import { describe, expect, test } from "bun:test";

import { bridgeFor, type Bridge, type BridgeLink } from "../bridge/content";
import { heldWords, nearlyKnown } from "../bridge/near";
import { meaningQuestion, PREDICT_MAX, PREDICT_SOUND_MAX, senses, soundQuestion, type PredictQuestion } from "../bridge/predict";
import { getPack } from "../content";
import { dailyWordCandidates, syllabusWords } from "../learning/daily-words";
import { lexemeMetaFor } from "../learning/lexicon-index";
import type { FsrsCardState } from "../learning/scheduler";
import { composeTodaySession } from "../learning/today";
import type { SessionStep } from "../session/types";
import type { Word } from "../types";

const NOW = Date.UTC(2026, 11, 22, 8);
const COURSES = ["ja-vi", "ko-vi", "zh-vi", "de-vi", "es-vi", "fr-vi", "it-vi", "pt-vi"];
const keep = <T,>(items: T[]) => [...items];
const all = () => true;
const card = (state: FsrsCardState["state"] = "review"): FsrsCardState => ({ due: NOW + 86_400_000, stability: 9, difficulty: 5, scheduled_days: 9, learning_steps: 0, reps: 3, lapses: 0, state, last_review: NOW - 86_400_000 });

const wordOf = (courseId: string, itemId: string): Word | undefined => {
  const meta = lexemeMetaFor(courseId, itemId);
  return meta === undefined ? undefined : syllabusWords(courseId).find((w) => w.target === (meta as { surface?: string }).surface) ?? undefined;
};
const questionsOf = (courseId: string, holds: (id: string) => boolean = all) => {
  const bridge = bridgeFor(courseId)!;
  const distractors = syllabusWords(courseId).slice(0, 12).map((w) => w.native);
  return Object.keys(bridge.links).flatMap((itemId) => {
    const word = wordOf(courseId, itemId);
    const q = word && meaningQuestion({ courseId, itemId, word, bridge, holds, distractors, shuffle: keep });
    return q ? [{ itemId, word: word!, link: bridge.links[itemId]!, q: q as Extract<PredictQuestion, { kind: "meaning" }> }] : [];
  });
};

describe("the bridge of a course", () => {
  test("every Vietnamese course with reviewed links has one; English courses have none", () => {
    for (const id of COURSES) expect([id, bridgeFor(id) !== null]).toEqual([id, true]);
    for (const id of ["fr-en", "ko-en", "pt-en", "en-vi"]) expect([id, bridgeFor(id)]).toEqual([id, null]);
  });
});

describe("the meaning question", () => {
  test.each(COURSES)("%s: one right option, no option twice, a sentence always", (courseId) => {
    const questions = questionsOf(courseId);
    expect(questions.length).toBeGreaterThan(10);
    for (const { word, q } of questions) {
      expect(q.sentence.length).toBeGreaterThan(0);
      expect(q.options[q.correct]!.text).toBe(word.native);
      expect(new Set(q.options.map((o) => o.text)).size).toBe(q.options.length);
      const own = senses(word.native);
      for (const [i, o] of q.options.entries()) if (i !== q.correct) expect([word.target, senses(o.text).filter((s) => own.includes(s))]).toEqual([word.target, []]);
    }
  });

  test.each(COURSES)("%s: a false friend offers its wrong sense; a shifted one explains it and never offers it", (courseId) => {
    for (const { word, link, q } of questionsOf(courseId)) {
      const offered = q.options.some((o, i) => i !== q.correct && o.text === link.sense);
      expect([word.target, link.match, offered]).toEqual([word.target, link.match, link.match === "false"]);
      if (link.match !== "same") expect([word.target, (link.note ?? link.sense).length > 0]).toEqual([word.target, true]);
    }
  });

  test("학생 is not asked: the Hán-Việt word is the answer itself", () => {
    const bridge: Bridge = { language: "ko", from: "vi", near: {}, rules: [], links: { "ko:w:haksaeng": { match: "same", pos: "same", word: "học sinh", sense: "người đi học" } } };
    const word = wordOf("ko-vi", "ko:w:haksaeng")!;
    expect(meaningQuestion({ courseId: "ko-vi", itemId: "ko:w:haksaeng", word, bridge, holds: all, distractors: ["bàn"], shuffle: keep })).toBeNull();
  });

  test("an English link is asked only when that English word is held", () => {
    expect(questionsOf("de-vi", () => false)).toEqual([]);
    const [first] = questionsOf("de-vi");
    expect(questionsOf("de-vi", (id) => id === first!.link.enId).every((x) => x.link.enId === first!.link.enId)).toBe(true);
  });

  test("a word with no example sentence is not asked", () => {
    const link: BridgeLink = { match: "false", pos: "same", word: "x", sense: "y" };
    const bridge: Bridge = { language: "ko", from: "vi", near: {}, rules: [], links: { "ko:w:nope": link } };
    expect(meaningQuestion({ courseId: "ko-vi", itemId: "ko:w:nope", word: { target: "노", native: "không" } as Word, bridge, holds: all, distractors: ["bàn"], shuffle: keep })).toBeNull();
  });
});

describe("the sound question", () => {
  const bridge = bridgeFor("ko-vi")!;
  const rule = bridge.rules.find((r) => r.id === "final:-t")!;
  const asked = rule.heldOut[0]!;
  const ask = (held: string[]) => soundQuestion({ itemId: asked.id, bridge: { ...bridge, rules: [rule] }, holds: (id) => held.includes(id), shuffle: keep, used: new Set() });

  test("needs two held words of the rule with different sounds", () => {
    expect(ask([])).toBeNull();
    expect(ask([rule.examples[0]!.id])).toBeNull();
    const q = ask(rule.examples.map((c) => c.id));
    expect(q?.kind).toBe("sound");
  });

  test("the known words are held ones, the asked word is not among them, and the answer is one of the options", () => {
    const q = ask(rule.examples.map((c) => c.id)) as Extract<PredictQuestion, { kind: "sound" }>;
    expect(q.known.length).toBeGreaterThanOrEqual(2);
    expect(q.known.some((c) => c.id === asked.id || c.char === asked.char)).toBe(false);
    expect(q.options[q.correct]!.text).toBe(asked.to);
    expect(new Set(q.options.map((o) => o.text)).size).toBe(q.options.length);
  });

  test("a rule states its real figure, and a held-out case is no example", () => {
    for (const id of ["ja-vi", "ko-vi", "zh-vi"]) for (const r of bridgeFor(id)!.rules) {
      expect([r.id, r.examples.length + r.heldOut.length, r.exceptions.length]).toEqual([r.id, r.hits, r.total - r.hits]);
      expect(r.hits / r.total).toBeGreaterThanOrEqual(0.75);
      const shown = new Set(r.examples.map((c) => c.char));
      expect(r.heldOut.filter((c) => shown.has(c.char))).toEqual([]);
    }
  });
});

describe("words nearly known from another course", () => {
  test("only a word past its learning steps counts, never one of the course itself", () => {
    const courses = { "zh-vi": { cards: { "zh:w:a|recognize": card(), "zh:w:b|recognize": card("learning"), "zh:w:c|produce": card() } }, "ko-vi": { cards: { "ko:w:d|recognize": card() } } };
    expect([...heldWords(courses, "ko-vi")]).toEqual(["zh:w:a"]);
  });

  test("a twin that is held gives the word, unless the word has a card already", () => {
    const bridge = bridgeFor("ko-vi")!;
    const [itemId, twins] = Object.entries(bridge.near)[0]!;
    expect(nearlyKnown(bridge, new Set([twins[0]!]), {})).toContainEqual({ itemId, via: twins[0]! });
    expect(nearlyKnown(bridge, new Set([twins[0]!]), { [`${itemId}|recognize`]: card() }).some((w) => w.itemId === itemId)).toBe(false);
    expect(nearlyKnown(bridge, new Set([twins[0]!]), { [`${itemId}|recognize`]: { ...card(), state: "new" } }).some((w) => w.itemId === itemId)).toBe(true);
    expect(nearlyKnown(bridge, new Set(), {})).toEqual([]);
    expect(nearlyKnown(null, new Set([twins[0]!]), {})).toEqual([]);
  });
});

describe("TODAY with a bridge", () => {
  const pack = getPack("ko-vi");
  const lessons = pack.sections.flatMap((s) => s.units.flatMap((u) => u.lessons.map((l) => l.id)));
  const completedLessons = Object.fromEntries(lessons.map((id) => [id, true as const]));
  const compose = (extra: Partial<Parameters<typeof composeTodaySession>[0]> = {}) =>
    composeTodaySession({
      courseId: "ko-vi", pack, completedLessons, cards: {}, now: NOW, seed: "s", preset: "long",
      dailyWords: dailyWordCandidates({ courseId: "ko-vi", pack, completedLessons, cards: {}, max: 400 }), dailyNewWords: 15, lexiconWords: syllabusWords("ko-vi"), ...extra,
    } as Parameters<typeof composeTodaySession>[0]);
  const guesses = (steps: SessionStep[]) => steps.filter((s) => s.type === "predict");

  test("the guesses stand directly before the teach step of their word, and never exceed the limit", () => {
    const steps = compose({ bridge: bridgeFor("ko-vi"), heldElsewhere: new Set() }).steps;
    const found = guesses(steps);
    expect(found.length).toBeGreaterThan(0);
    expect(found.length).toBeLessThanOrEqual(PREDICT_MAX);
    expect(found.filter((s) => s.type === "predict" && s.question.kind === "sound").length).toBeLessThanOrEqual(PREDICT_SOUND_MAX);
    steps.forEach((s, i) => {
      if (s.type !== "predict") return;
      const next = steps[i + 1]!;
      expect(next.type === "teach" && next.itemId === s.itemId).toBe(true);
    });
  });

  test("without them the plan is exactly the plan without a bridge", () => {
    const steps = compose({ bridge: bridgeFor("ko-vi"), heldElsewhere: new Set() }).steps;
    expect<SessionStep[]>(steps.filter((s) => s.type !== "predict")).toEqual(compose().steps);
    expect(guesses(compose({ bridge: null }).steps)).toEqual([]);
  });
});
