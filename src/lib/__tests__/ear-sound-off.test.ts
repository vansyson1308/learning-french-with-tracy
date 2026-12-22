/**
 * Somebody who trains with the sound off and remembers everything the app ever showed. If the probe can be learned that
 * way, "you tell these sounds apart better" says nothing about the ear. Before this test the Korean probe showed the
 * sentence and two spellings of which one was no word: such a learner went from 12 to 15 of 24 (refuted 2026-12-22).
 */
import { describe, expect, test } from "bun:test";

import { diagnosticTrials, probeTrials } from "../ear/checks";
import { verdictOf } from "../ear/progress";
import { answerTraining, otherSound, startTraining, trainingOver, trainingTrial } from "../ear/training";
import type { EarContrast, EarTrial } from "../ear/types";
import { seededRng } from "../review-builder";
import { earContrast, signedEarContrast } from "./helpers/ear-contrast";

/** All that is on the screen before the answer. */
const seen = (t: EarTrial) => ({ options: t.options.map((o) => o.word).sort().join("|"), place: t.clip.at?.from ?? 0 });
type Memory = { options: string; place: number; right: string };
type Strategy = (memory: readonly Memory[], t: EarTrial) => readonly string[];

const strategies: Record<string, Strategy> = {
  "the same question again": (m, t) => m.filter((x) => x.options === seen(t).options && x.place === seen(t).place).map((x) => x.right),
  "the nearest places": (m, t) => m.filter((x) => x.options === seen(t).options).map((x) => ({ x, d: Math.abs(x.place - seen(t).place) })).sort((a, b) => a.d - b.d).slice(0, 5).map(({ x }) => x.right),
  "a spelling that was right before": (m, t) => m.map((x) => x.right).filter((w) => t.options.some((o) => o.word === w)),
};

function train(contrast: EarContrast, strategy: Strategy, seed: number) {
  const rng = seededRng(seed);
  const memory: Memory[] = [];
  const answer = (t: EarTrial): 0 | 1 => {
    const known = strategy(memory, t);
    const lead = known.filter((w) => w === t.options[0].word).length - known.filter((w) => w === t.options[1].word).length;
    return lead > 0 ? 0 : lead < 0 ? 1 : rng() < 0.5 ? 0 : 1;
  };
  const trials = probeTrials(contrast);
  const probe = () => ({ at: 0, right: trials.filter((t) => answer(t) === t.answer).length, total: trials.length, set: 1 });
  const before = probe();
  let mode: "blocks" | "mixed" = "blocks";
  for (let n = 0; n < 6; n++) {
    let state = startTraining(contrast, { seed: seed * 10 + n, mode });
    while (!trainingOver(state)) {
      const t = trainingTrial(contrast, state)!;
      state = answerTraining(contrast, state, t, answer(t), 6_000);
      memory.push({ ...seen(t), right: t.options[t.answer].word });
    }
    mode = state.mode;
  }
  const after = probe();
  return { share: after.right / after.total, verdict: verdictOf(before, after) };
}

describe("with the sound off, remembering all feedback", () => {
  for (const [name, strategy] of Object.entries(strategies)) {
    test(`${name}: half right in the probe, told of a gain about as often as luck does it`, () => {
      for (const make of [(s: number) => signedEarContrast(["a", "b"], s), (s: number) => signedEarContrast(["plain", "tense", "aspirated"], s), () => earContrast()]) {
        const runs = Array.from({ length: 60 }, (_, i) => train(make(i + 1), strategy, i + 1));
        expect(Math.abs(runs.reduce((n, r) => n + r.share, 0) / runs.length - 0.5)).toBeLessThan(0.05);
        expect(runs.filter((r) => r.verdict === "better").length / runs.length).toBeLessThan(0.15);
      }
    }, 30_000);
  }
});

test("recordings of people: the buttons carry the letters of the category, never the word that was said", () => {
  const contrast = signedEarContrast(["plain", "tense", "aspirated"]);
  const trials = [...probeTrials(contrast), ...diagnosticTrials(contrast, 3)];
  for (const t of trials) {
    expect(t.options[t.answer]).toEqual({ category: t.clip.category, word: t.clip.sign! });
    expect(t.options[1 - t.answer]!.word).toBe(t.clip.foil.category.toUpperCase());
  }
  // One pair of categories, one pair of buttons.
  expect(new Set(trials.map((t) => t.options.map((o) => o.word).sort().join("|"))).size).toBe(3);
});

test("after a mistake another clip is compared each time, by the same voice, never a held-out one", () => {
  const contrast = signedEarContrast();
  const clip = contrast.clips.find((c) => !c.heldOut)!;
  const others = [1, 2, 3, 4].map((turn) => otherSound(contrast, clip, turn)!);
  expect(new Set(others.map((o) => o.key)).size).toBeGreaterThan(2);
  expect(others.every((o) => o.category === clip.foil.category && o.voice === clip.voice && !o.heldOut)).toBe(true);
  // A voice with one side only: somebody else says the other one.
  const alone = { ...contrast, clips: contrast.clips.filter((c) => c.voice !== clip.voice || c.category === clip.category) };
  expect(otherSound(alone, clip, 1)!.voice).not.toBe(clip.voice);
});
