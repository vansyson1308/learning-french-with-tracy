/**
 * P5j: is one way of teaching better for this learner? Both arms get a Beta(1, 1) prior; with at least MIN_PER_ARM
 * answers in each, the difference of the two posteriors is close to normal (checked against exact integration in the
 * tests), so its probability and its range come from the two means and variances.
 *
 * The learner may look after every answer, and looking often makes a lucky streak look like a result. The level that
 * decides is therefore stricter than the range that is shown: DECISION_Z was chosen by simulation so that with no real
 * difference the app names a winner in at most 5 % of trials (content/reports/self-trial-simulation.json).
 */
export type ArmCount = { right: number; total: number };
export type Counts = readonly [ArmCount, ArmCount];

export const MIN_PER_ARM = 60;
/** A trial ends here, with or without an answer. */
export const MAX_PER_ARM = 400;
export const DECISION_Z = 2.9;
const SHOWN_Z = 1.96;

export type Verdict =
  | { state: "collecting"; needed: number }
  | { state: "open" | "none" | "decided"; better?: 0 | 1; shares: [number, number]; difference: number; low: number; high: number; probability: number };

const posterior = ({ right, total }: ArmCount) => {
  const mean = (right + 1) / (total + 2);
  return { mean, variance: (mean * (1 - mean)) / (total + 3) };
};

/** Standard normal distribution function (Abramowitz and Stegun 7.1.26, error below 1.5e-7). */
export function normalCdf(z: number): number {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const erf = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return z >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
}

/** How many standard deviations the second arm is above the first. */
export function zOf(counts: Counts): number {
  const [a, b] = [posterior(counts[0]), posterior(counts[1])];
  return (b.mean - a.mean) / Math.sqrt(a.variance + b.variance);
}

/** `open`: enough answers to show a range, not enough to conclude. `none`: ended without a clear difference. */
export function verdict(counts: Counts): Verdict {
  const fewest = Math.min(counts[0].total, counts[1].total);
  if (fewest < MIN_PER_ARM) return { state: "collecting", needed: MIN_PER_ARM - fewest };
  const [a, b] = [posterior(counts[0]), posterior(counts[1])];
  const difference = b.mean - a.mean;
  const sd = Math.sqrt(a.variance + b.variance);
  const z = difference / sd;
  const decided = Math.abs(z) >= DECISION_Z;
  return {
    state: decided ? "decided" : fewest >= MAX_PER_ARM ? "none" : "open",
    ...(decided ? { better: z > 0 ? (1 as const) : (0 as const) } : {}),
    shares: [counts[0].right / counts[0].total, counts[1].right / counts[1].total],
    difference,
    low: difference - SHOWN_Z * sd,
    high: difference + SHOWN_Z * sd,
    probability: normalCdf(z),
  };
}
