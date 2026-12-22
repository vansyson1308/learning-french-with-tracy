import { describe, expect, test } from "bun:test";

import { diagnosticTrials, DIAGNOSTIC_TRIALS, heldOutClips, PROBE_TRIALS_MAX, probeSet, probeTrials, trainingClips } from "../ear/checks";
import { drawTrials, usablePairs } from "../ear/draw";
import {
  EAR_DEFAULT, hearsIt, isEarState, nextStep, normalizeEar, recordDiagnosis, recordOf, recordProbe, recordSession, sessionMode, SESSIONS_MAX,
  suggestion, verdictOf, type EarState,
} from "../ear/progress";
import { answerTraining, otherSound, SESSION_MS, SESSION_TRIALS, startTraining, trainingOver, trainingTrial, type TrainingState } from "../ear/training";
import type { EarContrast, EarTrial } from "../ear/types";
import { seededRng } from "../review-builder";
import { earContrast } from "./helpers/ear-contrast";

const two = earContrast();
const three = earContrast(["plain", "tense", "aspirated"]);
const DAY = 86_400_000;
const START = new Date(2026, 5, 1, 12).getTime();

describe("which clip is asked", () => {
  test("neither a side nor a position is right more often", () => {
    for (const contrast of [two, three]) {
      const trials = drawTrials(trainingClips(contrast), 600, seededRng(5));
      expect(Math.abs(trials.filter((t) => t.answer === 0).length - 300)).toBeLessThan(60);
      for (const pair of usablePairs(contrast.clips)) {
        const own = trials.filter((t) => [t.clip.category, t.clip.foil.category].sort().join("|") === pair);
        expect(own.length).toBeGreaterThan(150);
        const [a] = pair.split("|");
        expect(Math.abs(own.filter((t) => t.clip.category === a).length * 2 - own.length)).toBeLessThanOrEqual(2);
      }
    }
  });

  test("the answer is one of two spellings, never repeated at once, real words first", () => {
    const trials = drawTrials(trainingClips(two), 40, seededRng(9));
    trials.forEach((t, i) => {
      expect(t.options[t.answer].word).toBe(t.clip.word);
      expect(t.options[1 - t.answer]!.word).toBe(t.clip.foil.word);
      if (i > 0) expect(t.clip.key).not.toBe(trials[i - 1]!.clip.key);
    });
    expect(trials.slice(0, 12).every((t) => t.clip.foil.real)).toBe(true);
  });

  test("a pair with clips on one side only is never asked", () => {
    const oneSided = trainingClips(two).filter((c) => c.category === "a");
    expect(usablePairs(oneSided)).toEqual([]);
    expect(drawTrials(oneSided, 5, seededRng(1))).toEqual([]);
  });
});

describe("diagnostic and probe", () => {
  test("the diagnostic has 12 questions and never touches a held-out clip", () => {
    for (let seed = 0; seed < 50; seed++) {
      const trials = diagnosticTrials(three, seed);
      expect(trials).toHaveLength(DIAGNOSTIC_TRIALS);
      expect(trials.every((t) => t.clip.heldOut === undefined)).toBe(true);
    }
  });

  test("the probe asks the same balanced held-out questions every time", () => {
    for (const contrast of [two, three]) {
      const probe = probeTrials(contrast);
      expect(probe).toEqual(probeTrials({ ...contrast, clips: [...contrast.clips].reverse() }));
      expect(probe.length).toBeLessThanOrEqual(PROBE_TRIALS_MAX);
      expect(probe.length).toBeGreaterThanOrEqual(18);
      expect(probe.every((t) => t.clip.heldOut !== undefined)).toBe(true);
      expect(new Set(probe.map((t) => t.clip.key)).size).toBe(probe.length);
      // Neither a side of a pair nor a button is right more often: a habit gives the same count before and after.
      for (const pair of usablePairs(probe.map((t) => t.clip))) {
        const own = probe.filter((t) => [t.clip.category, t.clip.foil.category].sort().join("|") === pair);
        expect(own.filter((t) => t.clip.category === pair.split("|")[0])).toHaveLength(own.length / 2);
        expect(own.filter((t) => t.answer === 0)).toHaveLength(own.length / 2);
      }
      const spelled = new Map<string, number>();
      for (const t of contrast === two ? probe : []) t.options.forEach((o, i) => spelled.set(o.word, (spelled.get(o.word) ?? 0) + (i === t.answer ? 1 : -1)));
      expect([...spelled.values()].filter((n) => n !== 0)).toEqual([]);
      const words = new Set(trainingClips(contrast).map((c) => c.word));
      expect(heldOutClips(contrast).filter((c) => c.heldOut === "word").some((c) => words.has(c.word))).toBe(false);
    }
  });
});

const answerWith = (trial: EarTrial, right: boolean) => (right ? trial.answer : trial.answer === 0 ? 1 : 0);

function run(contrast: EarContrast, p: (state: TrainingState) => number, options: { seed: number; mode?: "blocks" | "mixed"; ms?: number }) {
  const rng = seededRng(options.seed * 7919 + 1);
  let state = startTraining(contrast, options);
  const trace: { mode: string; trial: EarTrial }[] = [];
  while (!trainingOver(state)) {
    const trial = trainingTrial(contrast, state)!;
    trace.push({ mode: state.mode, trial });
    state = answerTraining(contrast, state, trial, answerWith(trial, rng() < p(state)), options.ms ?? 6_000);
  }
  return { state, trace };
}

describe("training", () => {
  test("ten questions of one voice while weak, then another voice", () => {
    const { trace } = run(two, () => 0, { seed: 3 });
    expect(trace).toHaveLength(SESSION_TRIALS);
    const voices = [0, 1, 2, 3, 4, 5].map((b) => new Set(trace.slice(b * 10, b * 10 + 10).map((x) => x.trial.clip.voice)));
    expect(voices.every((v) => v.size === 1)).toBe(true);
    expect(new Set(voices.map((v) => [...v][0])).size).toBe(6);
  });

  test("80 % of the last twenty mixes the voices, below 60 % goes back", () => {
    const up = run(two, () => 1, { seed: 4 });
    expect(up.trace.slice(0, 20).every((x) => x.mode === "blocks")).toBe(true);
    expect(up.trace[20]!.mode).toBe("mixed");
    expect(new Set(up.trace.slice(20).map((x) => x.trial.clip.voice)).size).toBeGreaterThan(3);
    expect(up.state.mixed).toBe(40);
    const down = run(two, (s) => (s.asked.length < 20 ? 1 : 0), { seed: 4 });
    expect(down.trace[39]!.mode).toBe("mixed");
    expect(down.trace[40]!.mode).toBe("blocks");
    expect(startTraining(two, { seed: 1, mode: "mixed" }).mode).toBe("mixed");
  });

  test("ends after ten minutes of listening; a phone put down counts one minute", () => {
    const slow = run(two, () => 0.7, { seed: 5, ms: 20_000 });
    expect(slow.trace).toHaveLength(30);
    expect(slow.state.activeMs).toBe(SESSION_MS);
    let state = startTraining(two, { seed: 1, spentMs: 120_000 });
    state = answerTraining(two, state, trainingTrial(two, state)!, 0, 5 * 3_600_000);
    expect(state.activeMs).toBe(180_000);
  });

  test("no held-out clip in training or in its feedback", () => {
    for (const contrast of [two, three]) {
      for (let seed = 0; seed < 20; seed++) {
        for (const { trial } of run(contrast, () => 0.7, { seed }).trace) {
          expect(trial.clip.heldOut).toBeUndefined();
          const other = otherSound(contrast, trial.clip, seed)!;
          expect(other.heldOut).toBeUndefined();
          expect([other.voice, other.category]).toEqual([trial.clip.voice, trial.clip.foil.category]);
        }
      }
    }
  });

  test("without a voice that has both sounds, all voices are mixed from the start", () => {
    const split = { ...two, clips: two.clips.filter((c) => (c.category === "a") === (c.sex === "f")) };
    expect(startTraining(split, { seed: 1 }).mode).toBe("mixed");
    expect(run(split, () => 0, { seed: 1 }).trace).toHaveLength(SESSION_TRIALS);
  });
});

/** A learner with a chance of being right on any clip, before and after each session. */
function live(contrast: EarContrast, chance: (sessions: number) => number, seed: number) {
  const rng = seededRng(seed);
  const count = (n: number, p: number) => Array.from({ length: n }, () => rng() < p).filter(Boolean).length;
  let state: EarState = EAR_DEFAULT;
  let modes = { blocks: 0, mixed: 0 };
  let days = 0;
  for (; days < 80; days++) {
    const now = START + days * DAY;
    const p = () => chance(recordOf(state, contrast.id).sessions.length);
    for (let guard = 0; guard < 5; guard++) {
      const step = nextStep(state, contrast.id, now);
      if (step.step === "diagnose") {
        if (days > 0) break;
        state = recordDiagnosis(state, contrast.id, count(diagnosticTrials(contrast, seed).length, p()), DIAGNOSTIC_TRIALS, now);
      } else if (step.step === "probe") state = recordProbe(state, contrast, step.kind, count(probeTrials(contrast).length, p()), now);
      else if (step.step === "train" || (step.step === "waitLater" && step.mayTrain)) {
        const { state: done } = run(contrast, p, { seed: seed + days, mode: sessionMode(recordOf(state, contrast.id)) });
        modes = { blocks: modes.blocks + done.asked.length - done.mixed, mixed: modes.mixed + done.mixed };
        state = recordSession(state, contrast.id, done, now);
      } else break;
    }
  }
  return { record: recordOf(state, contrast.id), modes, state };
}

describe("three learners", () => {
  test("a strong one is told so and is not trained", () => {
    const offered = Array.from({ length: 400 }, (_, i) => live(two, () => 0.98, i + 1)).filter((x) => x.record.sessions.length > 0).length;
    expect(offered / 400).toBeLessThan(0.05);
  });

  test("a weak one who learns starts with single voices, reaches mixed ones and is told of the gain", () => {
    const all = Array.from({ length: 60 }, (_, i) => live(two, (n) => 0.6 + 0.06 * Math.min(n, 6), i + 1));
    const trained = all.filter((x) => x.record.probes.after !== undefined);
    expect(trained.length / all.length).toBeGreaterThan(0.9);
    expect(trained.every((x) => x.modes.blocks > 20 && x.record.sessions.length >= 6 && x.record.sessions.length <= SESSIONS_MAX && x.record.probes.later !== undefined)).toBe(true);
    expect(trained.filter((x) => x.modes.mixed > 40).length / trained.length).toBeGreaterThan(0.9);
    expect(trained.filter((x) => verdictOf(x.record.probes.before!, x.record.probes.after!) === "better").length / trained.length).toBeGreaterThan(0.75);
  });

  test("a guessing one stays with single voices, stops after nine sessions and is seldom told of a gain", () => {
    const all = Array.from({ length: 120 }, (_, i) => live(two, () => 0.5, i + 1));
    expect(all.filter((x) => x.record.sessions.length === SESSIONS_MAX).length / all.length).toBeGreaterThan(0.97);
    const mixed = all.reduce((n, x) => n + x.modes.mixed, 0);
    expect(mixed / all.reduce((n, x) => n + x.modes.mixed + x.modes.blocks, 0)).toBeLessThan(0.05);
    const verdicts = all.filter((x) => x.record.probes.after).map((x) => verdictOf(x.record.probes.before!, x.record.probes.after!));
    expect(verdicts.filter((v) => v === "better").length / verdicts.length).toBeLessThan(0.08);
  });
});

test("the chance of a false gain, worked out exactly, stays near one in twenty whatever the ear", () => {
  for (const n of [16, 20, 24]) {
    for (const p of [0.5, 0.6, 0.7, 0.8]) {
      const pmf = (k: number) => {
        let c = 1;
        for (let i = 0; i < k; i++) c = (c * (n - i)) / (i + 1);
        return c * p ** k * (1 - p) ** (n - k);
      };
      let wrong = 0;
      for (let b = 0; b <= n; b++) for (let a = 0; a <= n; a++) if (verdictOf({ at: 0, right: b, total: n, set: 1 }, { at: 0, right: a, total: n, set: 1 }) === "better") wrong += pmf(b) * pmf(a);
      expect(wrong).toBeLessThan(0.066);
    }
  }
});

describe("what comes next", () => {
  const probe = (right: number, at = START) => ({ at, right, total: 24, set: probeSet(probeTrials(two)) });
  const session = (at: number) => ({ at, trials: 60, right: 40, mode: "blocks" as const });
  const state = (record: EarState["contrasts"][string]): EarState => ({ contrasts: { [two.id]: record } });

  test("offered below 85 % only", () => {
    expect(hearsIt({ at: 0, right: 10, total: 12 })).toBe(false);
    expect(hearsIt({ at: 0, right: 11, total: 12 })).toBe(true);
    const strong = state({ diagnosis: { at: START, right: 11, total: 12 }, probes: {}, sessions: [] });
    expect(nextStep(strong, two.id, START + DAY).step).toBe("hearsIt");
    expect(nextStep(strong, two.id, START + 31 * DAY).step).toBe("diagnose");
  });

  test("one session a day over all contrasts, a probe after the sixth on another day, a last one 30 days later", () => {
    const diagnosis = { at: START, right: 6, total: 12 };
    expect(nextStep(state({ diagnosis, probes: {}, sessions: [] }), two.id, START)).toEqual({ step: "probe", kind: "before" });
    const busy: EarState = { contrasts: { "xx.other": { probes: {}, sessions: [session(START)] }, [two.id]: { diagnosis, probes: { before: probe(12) }, sessions: [] } } };
    expect(nextStep(busy, two.id, START + 3_600_000)).toEqual({ step: "tomorrow" });
    expect(nextStep(busy, two.id, START + DAY)).toEqual({ step: "train", session: 1 });
    const six = [0, 1, 2, 3, 4, 5].map((d) => session(START + d * DAY));
    const after6 = state({ diagnosis, probes: { before: probe(12) }, sessions: six });
    expect(nextStep(after6, two.id, START + 5 * DAY + 1000)).toEqual({ step: "tomorrow" });
    expect(nextStep(after6, two.id, START + 6 * DAY)).toEqual({ step: "probe", kind: "after" });
    const probed = (right: number) => state({ diagnosis, probes: { before: probe(12), after: probe(right, START + 6 * DAY) }, sessions: six });
    expect(nextStep(probed(18), two.id, START + 7 * DAY)).toMatchObject({ step: "waitLater", mayTrain: true });
    expect(nextStep(probed(22), two.id, START + 7 * DAY)).toMatchObject({ step: "waitLater", mayTrain: false });
    expect(nextStep(probed(18), two.id, START + 36 * DAY)).toEqual({ step: "probe", kind: "later" });
    const nine = { ...probed(18).contrasts[two.id]!, sessions: [...six, session(START + 7 * DAY), session(START + 8 * DAY), session(START + 9 * DAY)] };
    expect(nextStep(state(nine), two.id, START + 20 * DAY)).toMatchObject({ step: "waitLater", mayTrain: false });
  });

  test("a probe above 90 % before training ends it", () => {
    expect(nextStep(state({ diagnosis: { at: START, right: 9, total: 12 }, probes: { before: probe(22) }, sessions: [] }), two.id, START)).toEqual({ step: "finished" });
  });

  test("a result that is not due writes nothing", () => {
    const s = state({ diagnosis: { at: START, right: 6, total: 12 }, probes: { before: probe(12) }, sessions: [session(START)] });
    expect(recordSession(s, two.id, { asked: ["x"], right: 1, mode: "blocks" }, START + 1)).toBe(s);
    expect(recordProbe(s, two, "before", 20, START)).toBe(s);
    expect(recordDiagnosis(s, two.id, 12, 12, START)).toBe(s);
  });

  test("different questions are not compared; the same or fewer right is no gain; one more may be luck", () => {
    expect(verdictOf(probe(12), { ...probe(20), set: 1 })).toBe("notComparable");
    expect(verdictOf(probe(12), probe(12))).toBe("none");
    expect(verdictOf(probe(12), probe(9))).toBe("none");
    expect(verdictOf(probe(12), probe(14))).toBe("maybe");
    expect(verdictOf(probe(12), probe(19))).toBe("better");
  });

  test("Today names the weakest diagnosed contrast at most one day a week, and nothing without a diagnostic", () => {
    const weak = (right: number) => ({ diagnosis: { at: START, right, total: 12 }, probes: {}, sessions: [] });
    const s: EarState = { contrasts: { "xx.b": weak(9), "xx.a": weak(6), "xx.ok": weak(12) } };
    expect(suggestion(EAR_DEFAULT, ["xx.a"], START)).toBeNull();
    expect(suggestion(s, ["xx.b", "xx.a", "xx.ok"], START)).toBe("xx.a");
    expect(suggestion(s, ["xx.ok"], START)).toBeNull();
    expect(suggestion({ ...s, suggestedDay: "2026-06-01" }, ["xx.a"], START)).toBe("xx.a");
    expect(suggestion({ ...s, suggestedDay: "2026-06-01" }, ["xx.a"], START + 6 * DAY)).toBeNull();
    expect(suggestion({ ...s, suggestedDay: "2026-06-01" }, ["xx.a"], START + 7 * DAY)).toBe("xx.a");
    // Written while the clock of the phone was years ahead.
    expect(suggestion({ ...s, suggestedDay: "2030-01-01" }, ["xx.a"], START)).toBe("xx.a");
  });
});

test("stored results are read back whole, and only the damaged part is dropped", () => {
  const good = live(two, () => 0.6, 3).state;
  expect(isEarState(good)).toBe(true);
  expect(normalizeEar(JSON.parse(JSON.stringify(good)))).toEqual(good);
  expect(normalizeEar(undefined)).toEqual(EAR_DEFAULT);
  const bad = { contrasts: { ...good.contrasts, "xx.bad": { probes: {}, sessions: [{ at: 1, trials: 5, right: 9, mode: "blocks" }] }, "__proto__x": {} }, suggestedDay: "soon" };
  expect(isEarState(bad)).toBe(false);
  expect(normalizeEar(bad)).toEqual({ contrasts: good.contrasts });
});
