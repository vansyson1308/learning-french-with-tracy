/** P5e: what is kept about broken rules, when a rule gets a card, and that a rule is never counted as a word. */
import { beforeAll, beforeEach, describe, expect, test } from "bun:test";

import { isOpen, isGrammarProgress, noteFixed, noteHits, normalizeGrammar, RULE_HITS_MAX, sentenceRef, wantsCard } from "../grammar/progress";
import { isRuleItemId } from "../learning/card-key";
import type { ReviewEvidence } from "../learning/evidence";
import { fsrsScheduler } from "../learning/fsrs-adapter";
import { cardHistories } from "../learning/fsrs-fit";
import { useProgress } from "../store";

const DAY = 86_400_000;
const RULE = "en:rule:do-does";
const KEY = `${RULE}|recognize`;
const COURSE = "en-vi";

describe("the notes", () => {
  test("the same sentence twice is one mistake; two sentences are two", () => {
    const once = noteHits({}, [{ rule: RULE, ref: "a" }], 1);
    const again = noteHits(once, [{ rule: RULE, ref: "a" }], 2);
    expect(again[RULE]!.hits).toEqual([{ at: 2, ref: "a" }]);
    expect(wantsCard(again[RULE])).toBe(false);
    expect(wantsCard(noteHits(again, [{ rule: RULE, ref: "b" }], 3)[RULE])).toBe(true);
    expect(wantsCard(undefined)).toBe(false);
  });

  test("a rule is open until a right sentence, and again after the next mistake", () => {
    const broken = noteHits({}, [{ rule: RULE, ref: "a" }], 5);
    expect(isOpen(broken[RULE]!)).toBe(true);
    const fixed = noteFixed(broken, RULE, 6);
    expect(isOpen(fixed[RULE]!)).toBe(false);
    expect(isOpen(noteHits(fixed, [{ rule: RULE, ref: "a" }], 7)[RULE]!)).toBe(true);
    expect(noteFixed({}, RULE, 6)).toEqual({});
  });

  test("the list is capped, and nothing but rules, times and short refs passes", () => {
    let progress = {};
    for (let i = 0; i < 30; i++) progress = noteHits(progress, [{ rule: RULE, ref: String(i) }], i);
    expect(normalizeGrammar(progress)[RULE]!.hits.length).toBe(RULE_HITS_MAX);
    expect(isGrammarProgress(progress)).toBe(true);
    expect(sentenceRef("She don't like tea.").length).toBeLessThanOrEqual(8);
    expect(isGrammarProgress({ [RULE]: { hits: [{ at: 1, ref: "She don't like tea." }] } })).toBe(false);
    expect(normalizeGrammar([1])).toEqual({});
  });

  test("rule ids and rule card keys are told from words", () => {
    expect([RULE, KEY, "zh:rule:bi-comparison"].every(isRuleItemId)).toBe(true);
    expect(["en:w:rule", "fr:concept:x", "en:w:rule|recognize", "own:abc"].some(isRuleItemId)).toBe(false);
  });
});

describe("the card of a rule", () => {
  // The switch reads the stored cards; it has to end before a test begins.
  beforeAll(async () => {
    useProgress.setState({ activeCourseId: COURSE });
    await useProgress.getState().loadLearnerCourse(COURSE);
  });
  beforeEach(() => {
    useProgress.setState({ courses: {}, reviewLog: [], grammar: {}, learnerReady: true });
  });
  const cards = () => useProgress.getState().courses[COURSE]?.cards ?? {};
  const review = (sessionId: string, correct: boolean, source: ReviewEvidence["source"] = "review"): ReviewEvidence => ({
    cardKey: { itemId: RULE, skill: "recognize" }, sessionId, exerciseId: `rule:${sessionId}`, modality: "produceText", srsRole: "assessment",
    source, correct, hinted: false, assisted: false, toleranceUsed: false, latencyMs: 1000, attemptIndex: 0,
  });

  test("the second different sentence makes it, due tomorrow; a third leaves it alone", () => {
    const { noteRules } = useProgress.getState();
    noteRules(COURSE, [{ rule: RULE, ref: "a" }]);
    noteRules(COURSE, [{ rule: RULE, ref: "a" }]);
    expect(cards()[KEY]).toBeUndefined();
    const from = Date.now();
    noteRules(COURSE, [{ rule: RULE, ref: "b" }]);
    const card = cards()[KEY]!;
    expect(card.reps).toBe(0);
    expect(card.due - from).toBeGreaterThanOrEqual(DAY);
    expect(card.due - from).toBeLessThan(DAY + 5_000);
    noteRules(COURSE, [{ rule: RULE, ref: "c" }]);
    expect(cards()[KEY]).toEqual(card);
    expect(useProgress.getState().reviewLog).toEqual([]);
  });

  test("before the stored cards are read no card is made over them", () => {
    useProgress.setState({ learnerReady: false });
    useProgress.getState().noteRules(COURSE, [{ rule: RULE, ref: "a" }, { rule: RULE, ref: "b" }]);
    expect(cards()).toEqual({});
    expect(useProgress.getState().grammar[RULE]!.hits.length).toBe(2);
  });

  test("the first gaps are at most three days when every answer is right", () => {
    let card = fsrsScheduler.initialCard(0);
    let now = 0;
    for (let right = 0; right < 2; right++) {
      card = fsrsScheduler.review(card, "good", now).card;
      expect(card.due - now).toBeLessThanOrEqual(3 * DAY);
      now = card.due;
    }
  });

  test("a review moves the card and no word count, and a schedule fitted on words never sees it", () => {
    for (const source of ["review", "today"] as const) {
      expect(useProgress.getState().submitEvidence(review(`s-${source}`, true, source), COURSE)).toBe(true);
    }
    const { courses, reviewLog } = useProgress.getState();
    expect(cards()[KEY]!.reps).toBe(2);
    expect(courses[COURSE]!.wordStats).toEqual({});
    expect(reviewLog.length).toBe(2);
    expect(cardHistories(reviewLog, () => true).size).toBe(0);
  });
});
