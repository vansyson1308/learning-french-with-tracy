/**
 * P5a: the review schedule fitted to one learner's memory of one language, as it is stored (persist v12), and how it is
 * made. Dependency-free but for the fit itself, so that migrations and backups can read it without loading content.
 */
import { FSRS_PARAMS } from "./fsrs-defaults";
import { memoryAfter, startFit, validWeights, type FitHistory, type FitResult, type FitReview } from "./fsrs-fit";
import type { FsrsCardState } from "./scheduler";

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

const DAY_MS = 86_400_000;

/**
 * The cards as other weights see them: stability and difficulty worked out again from the whole history, which is what
 * the check of a fit judged. Dates stay, except with `earlier` (back to the default schedule): then a review that the
 * default schedule would ask sooner moves to that day. Never later. Only changed cards are returned; one whose history
 * is not complete in the log stays as it is.
 */
export function replan(cards: Readonly<Record<string, FsrsCardState>>, histories: ReadonlyMap<string, readonly FitReview[]>, w: readonly number[], earlier: boolean): Record<string, FsrsCardState> {
  const out: Record<string, FsrsCardState> = {};
  for (const [key, history] of histories) {
    const card = cards[key];
    const memory = memoryAfter(w, history);
    if (!card || !memory || card.reps !== history.length || card.last_review !== history[history.length - 1]!.at) continue;
    const next = { ...card, ...memory };
    if (earlier && card.state === "review") {
      const days = Math.min(FSRS_PARAMS.maximum_interval, Math.max(1, Math.round(memory.stability)));
      if (card.last_review + days * DAY_MS < card.due) Object.assign(next, { due: card.last_review + days * DAY_MS, scheduled_days: days });
    }
    out[key] = next;
  }
  return out;
}
