/**
 * P5a: the review schedule fitted to one learner's memory of one language, as it is stored (persist v12), and how it is
 * made. Dependency-free but for the fit itself, so that migrations and backups can read it without loading content.
 */
import { startFit, validWeights, type FitHistory, type FitResult } from "./fsrs-fit";

/** What the 21 weights belong to: a result of another engine version is dropped, never reinterpreted. */
export const FIT_ENGINE = "fsrs-6";

export type MemoryFit = {
  w: number[];
  engine: typeof FIT_ENGINE;
  /** When it was fitted (ms), on how many reviews, and how many later reviews it was then checked on. */
  at: number;
  reviews: number;
  checkedOn: number;
  /** Mean log loss on those later reviews, with the default weights and with these. */
  lossBefore: number;
  lossAfter: number;
};

/** Target language code → fit. No key: the default schedule. */
export type MemoryFits = Record<string, MemoryFit>;

const count = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n >= 0;
const loss = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0;

export function isMemoryFit(value: unknown): value is MemoryFit {
  const f = value as MemoryFit | null;
  return (
    !!f && typeof f === "object" && f.engine === FIT_ENGINE && validWeights(f.w) && count(f.at) && count(f.reviews) && count(f.checkedOn) && loss(f.lossBefore) && loss(f.lossAfter)
  );
}

export function isMemoryFits(value: unknown): value is MemoryFits {
  return !!value && typeof value === "object" && !Array.isArray(value) && Object.values(value).every(isMemoryFit);
}

/** The valid entries of a stored value; a broken one falls back to the default schedule. */
export function normalizeMemoryFits(value: unknown): MemoryFits {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter((e): e is [string, MemoryFit] => isMemoryFit(e[1])));
}

const pause = () => new Promise<void>((done) => setTimeout(done, 0));

/**
 * Run a fit without freezing the screen: one sweep at a time, at most `budgetMs` in all. A fit stopped by the clock is
 * judged like a finished one, on the reviews it never saw.
 */
export async function runFit(histories: FitHistory, budgetMs = 2_000, clock: () => number = Date.now): Promise<FitResult> {
  await pause();
  const start = clock();
  const fit = startFit(histories);
  while (fit.sweep() && clock() - start < budgetMs) await pause();
  return fit.finish();
}

export function memoryFitOf(result: Extract<FitResult, { kind: "fitted" }>, now: number): MemoryFit {
  const { w, reviews, checkedOn, lossBefore, lossAfter } = result;
  return { w, engine: FIT_ENGINE, at: now, reviews, checkedOn, lossBefore, lossAfter };
}
