/** P5a: what the learner sees of the schedule, and the schedule fitted to them, from the store to the card. */
import { afterAll, beforeEach, describe, expect, test } from "bun:test";

import { dayString } from "../dates";
import { fsrsScheduler, schedulerWith } from "../learning/fsrs-adapter";
import { FSRS_W } from "../learning/fsrs-defaults";
import { FIT_MIN_REVIEWS, nextMemory } from "../learning/fsrs-fit";
import { FIT_ENGINE, runFit, type MemoryFit } from "../learning/memory-fit";
import { estimatedRetention, memoryHealth, reviewForecast, whyNow, wordCards } from "../learning/memory-view";
import type { ReviewLogEntry } from "../learning/review-log";
import type { FsrsCardState } from "../learning/scheduler";
import { __setLearnerStoreForTests, recordLearnerDelta } from "../persistence/learner";
import { JsonLearnerStore } from "../persistence/learner-json";
import { useProgress, whenLearnerReady } from "../store";
import { memoryStorage } from "./helpers/mocks";

const DAY = 86_400_000;
const NOW = new Date(2026, 11, 22, 10);
const card = (over: Partial<FsrsCardState> = {}): FsrsCardState => ({
  ...fsrsScheduler.initialCard(NOW.getTime() - 30 * DAY),
  due: NOW.getTime(),
  stability: 10,
  difficulty: 5,
  scheduled_days: 10,
  reps: 3,
  state: "review",
  last_review: NOW.getTime() - 10 * DAY,
  ...over,
});
const W2 = FSRS_W.map((w, i) => (i === 2 ? 5 : i === 8 ? 2.1 : w));

describe("the week ahead", () => {
  test("words fall on their local day; those waiting fall on today; later ones are left out", () => {
    const due = (days: number) => card({ due: new Date(2026, 11, 22 + days, 23, 50).getTime() });
    const f = reviewForecast([due(-40), due(0), due(1), due(6), due(7)], NOW);
    expect(f.map((d) => d.count)).toEqual([2, 1, 0, 0, 0, 0, 1]);
    expect(f[0]).toMatchObject({ day: dayString(NOW), weekdayIndex: 2 });
  });

  test("spread: no day holds more than its share, nothing is lost before the last day", () => {
    const f = reviewForecast(Array.from({ length: 34 }, () => card()), NOW, { perDay: 10 });
    expect(f.map((d) => d.count)).toEqual([10, 10, 10, 4, 0, 0, 0]);
  });
});

describe("estimates", () => {
  test("a word is at 90 % after as many days as its stability; new words do not count", () => {
    expect(estimatedRetention([card(), fsrsScheduler.initialCard(NOW.getTime())], NOW.getTime())!).toBeCloseTo(0.9, 6);
    expect(estimatedRetention([fsrsScheduler.initialCard(NOW.getTime())], NOW.getTime())).toBeNull();
    expect(whyNow(card(), NOW.getTime())).toEqual({ daysSince: 10, recallPercent: 90, stabilityDays: 10 });
    expect(whyNow(fsrsScheduler.initialCard(NOW.getTime()), NOW.getTime())).toBeNull();
  });

  test("bands by stability", () => {
    expect(memoryHealth([1, 6.9, 7, 29, 30, 89, 90, 400].map((stability) => card({ stability })))).toEqual([2, 2, 2, 2]);
  });

  test("only words a review can show: no listening card, no orphan", () => {
    const cards = { "fr:w:homme|recognize": card(), "fr:w:homme|listen": card(), "fr:legacy:x|recognize": card() };
    expect(wordCards("fr-en", cards)).toHaveLength(1);
  });
});

describe("a fitted schedule", () => {
  test("the default weights are the default scheduler, and fitted ones follow the arithmetic of the fit", () => {
    expect(schedulerWith()).toBe(fsrsScheduler);
    const s = schedulerWith(W2);
    const t0 = NOW.getTime();
    const first = s.review(s.initialCard(t0), "good", t0).card;
    const second = s.review(first, "good", t0 + 5 * DAY).card;
    const m1 = nextMemory(W2, null, 0, 3);
    const m2 = nextMemory(W2, m1, 5, 3);
    expect(first.stability).toBeCloseTo(m1.stability, 5);
    expect(second.stability).toBeCloseTo(m2.stability, 4);
    expect(second.stability).not.toBeCloseTo(fsrsScheduler.review(fsrsScheduler.review(fsrsScheduler.initialCard(t0), "good", t0).card, "good", t0 + 5 * DAY).card.stability, 2);
  });

  test("the fit stops when its time is up", async () => {
    let clock = 0;
    const history = Array.from({ length: 300 }, (_, c) => Array.from({ length: 4 }, (_, i) => ({ days: i === 0 ? 0 : 4, grade: 3 as const, at: (c + i * 4) * DAY })));
    let reads = 0;
    const result = await runFit(history, 2_000, () => ((reads += 1), (clock += 1_500)));
    expect(result.kind).not.toBe("too_few");
    expect(reads).toBeLessThanOrEqual(3);
  });
});

describe("the store", () => {
  const fit: MemoryFit = { w: W2, engine: FIT_ENGINE, at: 1, reviews: 500, checkedOn: 100, lossBefore: 0.4, lossAfter: 0.3 };
  const review = (n: number) => ({
    cardKey: { itemId: "fr:w:homme", skill: "recognize" as const },
    exerciseId: `e${n}`,
    sessionId: `s${n}`,
    correct: true,
    latencyMs: 9_000,
    attemptIndex: 0,
    modality: "recognition" as const,
    hinted: false,
    assisted: false,
    srsRole: "assessment" as const,
    toleranceUsed: false,
    source: "review" as const,
  });

  beforeEach(async () => {
    await whenLearnerReady();
    memoryStorage.clear();
    const kept = new Map<string, string>();
    __setLearnerStoreForTests(new JsonLearnerStore({ getItem: async (k) => kept.get(k) ?? null, setItem: async (k, v) => void kept.set(k, v) }));
    useProgress.setState({ activeCourseId: "fr-en", courses: {}, reviewLog: [], memoryFits: {} });
  });

  afterAll(() => __setLearnerStoreForTests(null));

  const stabilityAfterReview = () => {
    useProgress.setState({ courses: {}, reviewLog: [] });
    expect(useProgress.getState().submitEvidence(review(1) as never, "fr-en")).toBe(true);
    return useProgress.getState().courses["fr-en"]!.cards!["fr:w:homme|recognize"]!.stability;
  };

  test("a review uses the weights of its language, for every course of that language, and no other", () => {
    const byDefault = stabilityAfterReview();
    useProgress.setState({ memoryFits: { ko: fit } });
    expect(stabilityAfterReview()).toBe(byDefault);
    useProgress.setState({ memoryFits: { fr: fit } });
    expect(stabilityAfterReview()).not.toBe(byDefault);
    useProgress.getState().resetMemoryFit("fr-vi");
    expect(useProgress.getState().memoryFits).toEqual({});
    expect(stabilityAfterReview()).toBe(byDefault);
  });

  test("too few reviews: it says so, counts only this language, and changes nothing", async () => {
    useProgress.setState({ memoryFits: { fr: fit } });
    const entry = (courseId: string, i: number): ReviewLogEntry =>
      ({ ...review(i), cardKey: "x:w:a|recognize", courseId, at: i * 2 * DAY, mutation: { grade: "good", prevCard: { ...card(), reps: i } } }) as unknown as ReviewLogEntry;
    recordLearnerDelta({ cardUpserts: [], logRemovals: [], logAppends: [0, 1, 2].flatMap((i) => [entry("fr-en", i), entry("ko-vi", i)]) });
    expect(await useProgress.getState().fitMemory("fr-vi")).toEqual({ kind: "too_few", reviews: 2, needed: FIT_MIN_REVIEWS });
    expect(useProgress.getState().memoryFits).toEqual({ fr: fit });
  });

  test("a learner who remembers for longer gets a schedule of their own; resetting it brings the default back", async () => {
    const entry = (c: number, i: number): ReviewLogEntry =>
      ({ ...review(i), sessionId: `s${c}-${i}`, cardKey: `fr:w:${c}|recognize`, courseId: "fr-en", at: NOW.getTime() - 200 * DAY + (c % 20) * DAY + i * 25 * DAY, mutation: { grade: "good", prevCard: { ...card(), reps: i } } }) as unknown as ReviewLogEntry;
    recordLearnerDelta({ cardUpserts: [], logRemovals: [], logAppends: Array.from({ length: 160 }, (_, c) => [0, 1, 2, 3].map((i) => entry(c, i))).flat() });
    const result = await useProgress.getState().fitMemory("fr-en");
    expect(result).toMatchObject({ kind: "fitted", reviews: 480 });
    const stored = useProgress.getState().memoryFits.fr!;
    expect(stored.lossAfter).toBeLessThan(stored.lossBefore);
    expect(stored.w[2]!).toBeGreaterThan(FSRS_W[2]!);
    useProgress.getState().resetMemoryFit("fr-en");
    expect(useProgress.getState().memoryFits).toEqual({});
  });
});
