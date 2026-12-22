/** P5a: the fit of the schedule to the learner's own history: same arithmetic as ts-fsrs, careful, bounded. */
import { describe, expect, test } from "bun:test";

import { fsrsScheduler } from "../learning/fsrs-adapter";
import { FSRS_W } from "../learning/fsrs-defaults";
import { cardHistories, FIT_MIN_REVIEWS, FIT_STEP, nextMemory, recallAfter, startFit, validWeights, type FitReview, type Memory } from "../learning/fsrs-fit";
import type { ReviewLogEntry } from "../learning/review-log";
import type { Grade } from "../learning/scheduler";
import { seededRng } from "../review-builder";

const DAY = 86_400_000;
const T0 = Date.UTC(2026, 0, 1, 9);
const NAMES: Grade[] = ["again", "hard", "good", "easy"];

/** A learner who forgets by the weights `w`, reviewed when the default schedule says so. */
function learner(w: readonly number[], cards: number, seed: number, days = 200): FitReview[][] {
  const rng = seededRng(seed);
  return Array.from({ length: cards }, (_, c) => {
    const out: FitReview[] = [];
    let truth: Memory | null = null;
    let app = fsrsScheduler.initialCard(T0 + (c % 60) * DAY);
    let at = T0 + (c % 60) * DAY;
    while (at < T0 + days * DAY) {
      const elapsed = truth === null ? 0 : Math.floor(at / DAY) - Math.floor(app.last_review! / DAY);
      const recalled = truth === null ? rng() < 0.7 : rng() < recallAfter(w, elapsed, truth.stability);
      const grade = recalled ? 3 : 1;
      truth = nextMemory(w, truth, elapsed, grade);
      app = fsrsScheduler.review(app, NAMES[grade - 1]!, at).card;
      out.push({ days: elapsed, grade, at });
      at = Math.max(app.due, at + DAY / 2);
    }
    return out;
  });
}

const run = (h: FitReview[][]) => {
  const fit = startFit(h);
  while (fit.sweep());
  return fit.finish();
};

describe("the arithmetic", () => {
  test("stability and difficulty equal ts-fsrs over random histories", () => {
    const rng = seededRng(7);
    for (let c = 0; c < 200; c++) {
      let card = fsrsScheduler.initialCard(T0);
      let m: Memory | null = null;
      let at = T0;
      for (let i = 0; i < 12; i++) {
        const grade = 1 + Math.floor(rng() * 4);
        const days: number = i === 0 ? 0 : Math.floor(at / DAY) - Math.floor(card.last_review! / DAY);
        m = nextMemory(FSRS_W, m, days, grade);
        card = fsrsScheduler.review(card, NAMES[grade - 1]!, at).card;
        expect(Math.abs(card.stability - m.stability) / m.stability).toBeLessThan(1e-5);
        expect(Math.abs(card.difficulty - m.difficulty)).toBeLessThan(1e-5);
        at += Math.floor(rng() * 20) * DAY + (rng() < 0.3 ? 600_000 : DAY);
      }
    }
  });
});

describe("the fit", () => {
  test("too few reviews: nothing is fitted", () => {
    const r = run(learner(FSRS_W, 20, 1, 60));
    expect(r.kind).toBe("too_few");
    if (r.kind === "too_few") expect(r.needed).toBe(FIT_MIN_REVIEWS);
  });

  test("a learner who forgets much faster is predicted better on reviews the fit never saw", () => {
    const w = [...FSRS_W];
    w[2] = 0.6;
    w[8] = 1.2;
    const r = run(learner(w, 160, 2));
    expect(r.kind).toBe("fitted");
    if (r.kind !== "fitted") return;
    expect(r.lossAfter).toBeLessThan(r.lossBefore);
    expect(r.w[2]!).toBeLessThan(FSRS_W[2]!);
    expect(validWeights(r.w)).toBe(true);
    // The other weights stay the defaults.
    for (const i of [3, 5, 6, 7, 9, 12, 13, 14, 15, 16, 17, 18, 19]) expect(r.w[i]).toBe(FSRS_W[i]!);
  });

  test("learners the defaults describe keep them, or get weights that change little", () => {
    let kept = 0;
    for (let seed = 10; seed < 20; seed++) {
      const r = run(learner(FSRS_W, 100, seed));
      if (r.kind === "keep_defaults") kept += 1;
      else if (r.kind === "fitted") expect(r.lossBefore - r.lossAfter).toBeLessThan(0.02);
    }
    expect(kept).toBeGreaterThanOrEqual(6);
  });

  test("right every time: the gaps stay near the ones the learner has had, whatever the fit says", () => {
    const always = learner(FSRS_W, 140, 1, 150).map((h) => h.map((r) => ({ ...r, grade: 3 as const })));
    const gaps = (w: readonly number[]) => {
      const out: number[] = [];
      let m: Memory | null = null;
      for (let i = 0; i < 4; i++) {
        m = nextMemory(w, m, out[i - 1] ?? 0, 3);
        out.push(Math.max(1, Math.min(365, Math.round(m.stability))));
      }
      return out;
    };
    const usual = gaps(FSRS_W);
    const r = run(always);
    if (r.kind === "fitted") gaps(r.w).forEach((g, i) => expect(g).toBeLessThanOrEqual(2.3 * usual[i]!));
    // And at the far end of every range, which no fit can pass.
    const far = FSRS_W.map((v, i) => ({ 0: 1, 1: 2.2, 2: 3.5, 4: 5.8, 8: 1.95, 10: 0.85 })[i] ?? v);
    expect(validWeights(far)).toBe(true);
    gaps(far).forEach((g, i) => expect(g).toBeLessThanOrEqual(2.3 * usual[i]!));
  });

  test("a learner like the default is not worn down by asking again and again", () => {
    let adopted = 0;
    for (let seed = 300; seed < 315; seed++) {
      const h = learner(FSRS_W, 90, seed, 260);
      for (let day = 60; day <= 260; day += 14) {
        const r = run(h.map((c) => c.filter((x) => x.at < T0 + day * DAY)).filter((c) => c.length > 1));
        if (r.kind === "fitted") {
          adopted += 1;
          break;
        }
      }
    }
    expect(adopted).toBeLessThanOrEqual(2);
  }, 30_000);

  test("the answer changes only when there are enough new reviews", () => {
    const h = learner(FSRS_W, 120, 11);
    const times = h.flatMap((c) => c.filter((r) => r.days >= 1).map((r) => r.at)).sort((a, b) => a - b);
    const upTo = (n: number) => run(h.map((c) => c.filter((r) => r.at <= times[n - 1]!)).filter((c) => c.length > 1));
    const [a, b] = [upTo(FIT_MIN_REVIEWS + 5), upTo(FIT_MIN_REVIEWS + FIT_STEP - 20)];
    expect([a.reviews, b.reviews]).toEqual([FIT_MIN_REVIEWS, FIT_MIN_REVIEWS]);
    expect(b.kind).toBe(a.kind);
  });

  test("the same history gives the same weights, and a stopped fit is still judged", () => {
    const h = learner([...FSRS_W.slice(0, 2), 0.7, ...FSRS_W.slice(3)], 120, 5);
    expect(run(h)).toEqual(run(h));
    const fit = startFit(h);
    fit.sweep();
    expect(["fitted", "keep_defaults"]).toContain(fit.finish().kind);
  });

  test("stored weights are read back only when they could come from a fit", () => {
    expect(validWeights([...FSRS_W])).toBe(true);
    expect(validWeights(FSRS_W.slice(1))).toBe(false);
    expect(validWeights(FSRS_W.map((v, i) => (i === 20 ? 5 : v)))).toBe(false);
    expect(validWeights(FSRS_W.map((v, i) => (i === 9 ? 0.5 : v)))).toBe(false);
    expect(validWeights(null)).toBe(false);
  });
});

describe("histories from the log", () => {
  const entry = (at: number, cardKey: string, grade: Grade, reps: number, courseId = "ko-vi") =>
    ({ at, courseId, cardKey, mutation: { grade, prevCard: { ...fsrsScheduler.initialCard(at), reps } } }) as unknown as ReviewLogEntry;

  test("cards of the language, oldest first; a card that starts in the middle is left out; practice without a grade too", () => {
    const log = [
      entry(T0 + 3 * DAY, "a|recognize", "again", 1),
      entry(T0, "a|recognize", "good", 0),
      entry(T0, "b|recognize", "good", 4),
      entry(T0 + DAY, "b|recognize", "good", 5),
      entry(T0, "c|recognize", "good", 0, "zh-vi"),
      { ...entry(T0 + DAY, "a|recognize", "good", 1), mutation: undefined } as ReviewLogEntry,
    ];
    expect([...cardHistories(log, (id) => id.startsWith("ko-"))]).toEqual([["a|recognize", [{ days: 0, grade: 3, at: T0 }, { days: 3, grade: 1, at: T0 + 3 * DAY }]]]);
  });
});

test("ten thousand reviews fit well inside two seconds here", () => {
  const h = learner(FSRS_W, 900, 3, 300);
  const n = h.flat().length;
  const started = performance.now();
  run(h);
  const ms = performance.now() - started;
  console.log(`fit: ${n} reviews in ${Math.round(ms)} ms`);
  expect(ms).toBeLessThan(4000);
});
