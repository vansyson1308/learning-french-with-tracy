/**
 * P5j: what the decision rule of src/lib/trial/stats.ts does when the learner looks after every answer.
 *   bun scripts/self-trial-simulation.ts           print
 *   bun scripts/self-trial-simulation.ts --write   content/reports/self-trial-simulation.json
 * Deterministic: seeded runs. The test runs it again and compares the report.
 */
import { writeFileSync } from "fs";

import { canonicalJson, safeResolve } from "./lib/pipeline";
import { hashSeed, seededRng } from "../src/lib/review-builder";
import { DECISION_Z, MAX_PER_ARM, MIN_PER_ARM, zOf, type ArmCount } from "../src/lib/trial/stats";

export const REPORT = "content/reports/self-trial-simulation.json";
export const RUNS = 4000;
/** Answered words of one way after a year with one course, in a simulation of the whole app (plan/reports/P5j.md). */
export const ONE_COURSE = 90;

/** Answers come one at a time, to either arm; the learner looks after each. Null: the end without a winner. */
export function runTrial(rng: () => number, shares: readonly [number, number], z = DECISION_Z, max = MAX_PER_ARM): { winner: 0 | 1; words: number } | null {
  const counts: [ArmCount, ArmCount] = [{ right: 0, total: 0 }, { right: 0, total: 0 }];
  while (Math.min(counts[0].total, counts[1].total) < max) {
    const arm = counts[0].total >= max ? 1 : counts[1].total >= max ? 0 : rng() < 0.5 ? 0 : 1;
    counts[arm].total += 1;
    if (rng() < shares[arm]) counts[arm].right += 1;
    if (Math.min(counts[0].total, counts[1].total) < MIN_PER_ARM) continue;
    const at = zOf(counts);
    if (Math.abs(at) >= z) return { winner: at > 0 ? 1 : 0, words: counts[0].total + counts[1].total };
  }
  return null;
}

const round = (x: number, digits = 3) => Number(x.toFixed(digits));

export function simulate(runs = RUNS, z = DECISION_Z) {
  const batch = (shares: readonly [number, number], max = MAX_PER_ARM) => {
    const rng = seededRng(hashSeed(`self-trial|${shares.join("|")}`));
    const ends = Array.from({ length: runs }, () => runTrial(rng, shares, z, max));
    const won = ends.filter((e) => e !== null);
    const words = won.map((e) => e.words).sort((a, b) => a - b);
    return { shares, winner: round(won.length / runs), wrongWinner: round(won.filter((e) => e.winner === 0).length / runs), medianWords: words.length === 0 ? null : words[Math.floor(words.length / 2)]! };
  };
  const differences = (max: number) =>
    [0.05, 0.1, 0.2].flatMap((d) => [0.6, 0.7].map((p) => batch([p, round(p + d, 2)], max))).map((b) => ({ shares: b.shares, foundBetter: round(b.winner - b.wrongWinner), wrongWinner: b.wrongWinner, medianWords: b.medianWords }));
  return {
    rule: { decisionZ: z, minPerArm: MIN_PER_ARM, maxPerArm: MAX_PER_ARM, runs, looks: "after every answer" },
    noDifference: [0.5, 0.6, 0.7, 0.8, 0.9].map((p) => batch([p, p])).map(({ shares, winner }) => ({ share: shares[0], falseWinner: winner })),
    difference: differences(MAX_PER_ARM),
    oneCourse: { perArm: ONE_COURSE, difference: differences(ONE_COURSE) },
  };
}

if (import.meta.main) {
  const report = `${canonicalJson(simulate())}\n`;
  if (process.argv.includes("--write")) writeFileSync(safeResolve(REPORT), report);
  else console.log(report);
}
