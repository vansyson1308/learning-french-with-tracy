/** P5j: assignment, outcome and the decision rule of a trial on the learner's own words. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";

import { REPORT, simulate } from "../../../scripts/self-trial-simulation";
import { hashSeed, seededRng } from "../review-builder";
import { MAX_PER_ARM, MIN_PER_ARM, verdict, zOf, normalCdf, type Counts } from "../trial/stats";
import { answerIn, countsOf, endTrial, enrol, isTrial, joinIn, normalizeTrials, runningTrial, startIn, stopIn, takeBackIn, type Trials, medianDays, noteAnswer, OUTCOME_DAYS, shareable, startTrial, takeBack, TRIAL_DAYS_MAX, usesTriedWay, type EligibleWord, type TrialAnswer } from "../trial/trial";

const NOW = Date.UTC(2026, 11, 22, 8);
const DAY = 86_400_000;
const words = (n: number): EligibleWord[] => Array.from({ length: n }, (_, i) => ({ itemId: `ko:w:w${i}`, partOfSpeech: ["noun", "verb", "adverb"][i % 3], length: 1 + (i % 9) }));
const answer = (itemId: string, over: Partial<TrialAnswer> = {}): TrialAnswer => ({ itemId, skill: "recognize", at: NOW + 8 * DAY, correct: true, assessment: true, helped: false, attemptIndex: 0, inStory: false, ...over });

describe("arms", () => {
  test("balanced in every group, also when words come one by one, and never moved", () => {
    let one = startTrial("predict", NOW);
    for (const w of words(301)) one = enrol(one, [w], NOW);
    expect(one.words).toEqual(enrol(startTrial("predict", NOW), words(301), NOW).words);
    const groups = new Map<string, number>();
    for (const w of Object.values(one.words)) groups.set(w.group, (groups.get(w.group) ?? 0) + (w.arm === 1 ? 1 : -1));
    for (const [, d] of groups) expect(Math.abs(d)).toBeLessThanOrEqual(1);
    expect(enrol(one, words(301), NOW + DAY)).toBe(one);
    expect(enrol(JSON.parse(JSON.stringify(one)), words(320), NOW).words).toEqual(enrol(one, words(320), NOW).words);
  });

  test("the first of a pair is a fair coin over starting times", () => {
    const first = Array.from({ length: 2000 }, (_, i) => Object.values(enrol(startTrial("predict", NOW + i * 977), words(1), NOW).words)[0]!.arm as number);
    const share = first.reduce((a, b) => a + b, 0) / first.length;
    expect(share).toBeGreaterThan(0.45);
    expect(share).toBeLessThan(0.55);
  });

  test("outside the trial, and once it has ended, the app does what it always does", () => {
    const trial = enrol(startTrial("predict", NOW), words(2), NOW);
    expect(words(2).map((w) => usesTriedWay(trial, "predict", w.itemId)).sort()).toEqual([true, true].map((_, i) => trial.words[`ko:w:w${i}`]!.arm === 1).sort());
    expect(usesTriedWay(trial, "predict", "ko:w:other")).toBe(true);
    for (const w of words(2)) {
      expect(usesTriedWay(trial, "storyRecall", w.itemId)).toBe(true);
      expect(usesTriedWay({ ...trial, endedAt: NOW }, "predict", w.itemId)).toBe(true);
      expect(usesTriedWay(undefined, "predict", w.itemId)).toBe(true);
    }
  });
});

describe("the outcome", () => {
  const trial = enrol(startTrial("predict", NOW), words(3), NOW);
  const id = "ko:w:w0";

  test("the first unhelped card answer from day seven on, once", () => {
    const done = noteAnswer(trial, answer(id, { correct: false }))!;
    expect(done.words[id]).toMatchObject({ right: false, answeredAt: NOW + 8 * DAY });
    expect(noteAnswer(done, answer(id, { at: NOW + 20 * DAY }))).toBe(done);
  });

  test("no other answer counts", () => {
    for (const over of [{ at: NOW + (OUTCOME_DAYS * DAY - 1) }, { helped: true }, { attemptIndex: 1 }, { assessment: false }, { inStory: true }, { skill: "listen" }]) expect(noteAnswer(trial, answer(id, over))).toBe(trial);
    expect(noteAnswer(trial, answer("ko:w:other"))).toBe(trial);
    const ended = { ...trial, endedAt: NOW + DAY };
    expect(noteAnswer(ended, answer(id))).toBe(ended);
  });

  test("an undone answer gives its outcome back, another answer does not", () => {
    const done = noteAnswer(trial, answer(id))!;
    expect(takeBack(done, id, NOW + 8 * DAY)).toEqual(trial);
    expect(takeBack(done, id, NOW + 8 * DAY + 1)).toBe(done);
  });

  test("in the story trial the days count from the word's first review, in both arms alike", () => {
    const story = enrol(startTrial("storyRecall", NOW), [{ itemId: id, length: 2, waits: true }, { itemId: "ko:w:w1", length: 2 }], NOW);
    const at = NOW + 9 * DAY;
    // Not reviewed in the story: the review in Today comes first and is no outcome, however late it is.
    const started = noteAnswer(story, answer(id, { at, correct: false }))!;
    expect(started.words[id]).toEqual({ arm: story.words[id]!.arm, group: "ko||short", at });
    expect(noteAnswer(started, answer(id, { at: at + 6 * DAY }))).toBe(started);
    expect(noteAnswer(started, answer(id, { at: at + 7 * DAY }))!.words[id]).toMatchObject({ right: true });
    expect(takeBack(started, id, at)!.words[id]).toMatchObject({ waits: true });
    // Reviewed in the story: counted from there.
    expect(noteAnswer(story, answer("ko:w:w1", { at }))!.words["ko:w:w1"]).toMatchObject({ right: true });
  });

  test("a trial ends after a year, with or without enough words", () => {
    const trials: Trials = { predict: trial };
    expect(answerIn(trials, answer("ko:w:other", { at: NOW + TRIAL_DAYS_MAX * DAY }))).toBe(trials);
    expect(answerIn(trials, answer("ko:w:other", { at: NOW + TRIAL_DAYS_MAX * DAY + 1 })).predict).toMatchObject({ words: {}, endedAt: expect.any(Number) });
  });

  test("what is shared holds counts only", () => {
    const done = noteAnswer(noteAnswer(trial, answer(id)), answer("ko:w:w1", { correct: false }))!;
    const text = JSON.stringify(shareable(done));
    expect(text).not.toContain("ko:w:");
    expect(text).not.toContain(String(NOW).slice(0, 6));
    expect(countsOf(done)[0].total + countsOf(done)[1].total).toBe(2);
    expect(medianDays(trial)).toEqual([null, null]);
  });

  test("stored trials are checked", () => {
    const done = noteAnswer(trial, answer(id))!;
    for (const t of [trial, done, endTrial(done, NOW)]) expect(isTrial(JSON.parse(JSON.stringify(t)))).toBe(true);
    for (const t of [null, {}, { ...trial, id: "x" }, { ...trial, words: [] }, { ...trial, words: { a: { arm: 2, at: 1, group: "g" } } }, { ...trial, words: { a: { arm: 1, at: 1, group: "g", right: true } } }]) expect(isTrial(t)).toBe(false);
  });
});

describe("the decision", () => {
  const at = (a: number, b: number, n: number): Counts => [{ right: Math.round(a * n), total: n }, { right: Math.round(b * n), total: n }];

  test("nothing is said before 60 answers in both arms", () => {
    expect(verdict([{ right: 0, total: 59 }, { right: 300, total: 300 }])).toEqual({ state: "collecting", needed: 1 });
  });

  test("a decided trial has a range without zero; the end without one says so", () => {
    for (const n of [MIN_PER_ARM, 150, MAX_PER_ARM]) for (const d of [0, 0.05, 0.1, 0.2, 0.3]) {
      const v = verdict(at(0.6, 0.6 + d, n));
      if (v.state === "collecting") throw new Error("collecting");
      if (v.state === "decided") expect(v.low).toBeGreaterThan(0);
      expect(v.better).toBe(v.state === "decided" ? 1 : undefined);
      expect(v.state === "none").toBe(n === MAX_PER_ARM && v.better === undefined);
    }
    expect(verdict(at(0.9, 0.6, 100))).toMatchObject({ state: "decided", better: 0 });
  });

  test("the normal approximation agrees with sampling from the two posteriors", () => {
    const rng = seededRng(hashSeed("beta"));
    // The k-th smallest of n uniforms is Beta(k, n - k + 1).
    const beta = (k: number, n: number) => Array.from({ length: n }, () => rng()).sort((a, b) => a - b)[k - 1]!;
    for (const counts of [at(0.6, 0.7, 60), at(0.9, 0.8, 80), at(0.5, 0.52, 120)]) {
      let above = 0;
      const runs = 6000;
      for (let i = 0; i < runs; i++) if (beta(counts[1].right + 1, counts[1].total + 1) > beta(counts[0].right + 1, counts[0].total + 1)) above += 1;
      expect(Math.abs(above / runs - normalCdf(zOf(counts)))).toBeLessThan(0.02);
    }
  });

  test("looking after every answer names a false winner in at most 5 % of trials, and the report is current", () => {
    const report = simulate();
    for (const { falseWinner } of report.noDifference) expect(falseWinner).toBeLessThanOrEqual(0.05);
    expect(JSON.parse(readFileSync(REPORT, "utf8"))).toEqual(JSON.parse(JSON.stringify(report)));
  });
});

describe("the trials of a learner", () => {
  const full = (right: [number, number], total = 60): Trials => {
    const trial = startTrial("predict", NOW);
    const words = Object.fromEntries(([0, 1] as const).flatMap((arm) => Array.from({ length: total }, (_, i) => [`ko:w:${arm}${i}`, { arm, at: NOW, group: "ko|noun|short", right: i < right[arm], answeredAt: NOW + 8 * DAY }])));
    return { predict: { ...trial, words } };
  };

  test("one runs at a time; the one that stops keeps its counts and none of its words", () => {
    const first = joinIn(startIn({}, "predict", NOW), "predict", words(4), NOW);
    const both = startIn(answerIn(first, answer("ko:w:w0")), "storyRecall", NOW + 9 * DAY);
    expect(runningTrial(both)?.id).toBe("storyRecall");
    expect(both.predict).toMatchObject({ words: {}, endedAt: NOW + 9 * DAY });
    expect(countsOf(both.predict!).reduce((n, c) => n + c.total, 0)).toBe(1);
    expect(joinIn(both, "predict", words(9), NOW)).toBe(both);
    expect(stopIn(both, "predict", NOW)).toBe(both);
    expect(runningTrial(stopIn(both, "storyRecall", NOW))).toBeUndefined();
  });

  test("a word joins with the arm it was shown", () => {
    for (const arm of [0, 1] as const) expect(joinIn(startIn({}, "predict", NOW), "predict", [{ ...words(1)[0]!, arm }], NOW).predict!.words["ko:w:w0"]!.arm).toBe(arm);
  });

  test("it ends by itself at the answer that decides, and that verdict stays", () => {
    const near = full([30, 57]);
    const open = joinIn(near, "predict", [{ ...words(1)[0]!, arm: 1 }], NOW);
    const ended = answerIn(open, answer("ko:w:w0"));
    expect(ended.predict!.endedAt).toBe(NOW + 8 * DAY);
    expect(verdict(countsOf(ended.predict!))).toMatchObject({ state: "decided", better: 1 });
    expect(answerIn(ended, answer("ko:w:w1"))).toBe(ended);
    const even = answerIn(joinIn(full([50, 50]), "predict", [{ ...words(1)[0]!, arm: 1 }], NOW), answer("ko:w:w0"));
    expect(even.predict!.endedAt).toBeUndefined();
    expect(takeBackIn(even, "ko:w:w0", NOW + 8 * DAY).predict!.words["ko:w:w0"]!.right).toBeUndefined();
  });

  test("the ordinary way for every word, once the learner asks for it", () => {
    const ended = { ...endTrial(full([57, 30]).predict!, NOW), ordinaryFromNow: true };
    expect(usesTriedWay(ended, "predict", "ko:w:any")).toBe(false);
    expect(usesTriedWay({ ...ended, ordinaryFromNow: false }, "predict", "ko:w:any")).toBe(true);
  });

  test("stored trials: broken ones go, one stays running", () => {
    const a = startTrial("predict", NOW);
    const b = startTrial("storyRecall", NOW + DAY);
    expect(normalizeTrials({ predict: a, storyRecall: b, otherSentence: a, x: 1 })).toEqual({ predict: endTrial(a, NOW + DAY), storyRecall: b });
    expect(normalizeTrials(JSON.parse(JSON.stringify({ predict: endTrial(a, NOW) })))).toEqual({ predict: endTrial(a, NOW) });
    for (const broken of [null, [], "x", { predict: { ...a, words: null } }, { predict: { ...a, endedAt: NOW } }, { predict: { ...endTrial(a, NOW), result: { counts: [{ right: 2, total: 1 }, { right: 0, total: 0 }], medianDays: [null, null] } } }]) expect(normalizeTrials(broken)).toEqual({});
  });
});
