/**
 * Which clip is asked next, and on which side the right spelling stands. Two things a learner could use instead of the
 * ear are taken away here: a side of a category pair that is right more often than the other, and a fixed position.
 */
import type { EarClip, EarOption, EarTrial } from "./types";

type Rng = () => number;

const pairKey = (clip: EarClip) => [clip.category, clip.foil.category].sort().join("|");
/** Only what the button shows: anything more would give the answer to whoever reads it. */
const option = ({ category, word, reading }: EarOption): EarOption => ({ category, word, ...(reading === undefined ? {} : { reading }) });
const asked = (clip: EarClip): EarOption => (clip.sign === undefined ? option(clip) : { category: clip.category, word: clip.sign });

/** Category pairs with clips on both sides. A pair with one side only would always have the same answer. */
export function usablePairs(clips: readonly EarClip[]): string[] {
  const sides = new Map<string, Set<string>>();
  for (const clip of clips) {
    if (clip.category === clip.foil.category) continue;
    const key = pairKey(clip);
    sides.set(key, (sides.get(key) ?? new Set()).add(clip.category));
  }
  return [...sides].filter(([, s]) => s.size === 2).map(([k]) => k).sort();
}

export const eitherSide = (rng: Rng): 0 | 1 => (rng() < 0.5 ? 0 : 1);

export function toTrial(clip: EarClip, answer: 0 | 1): EarTrial {
  const right = asked(clip);
  const other = option(clip.foil);
  return { clip, answer, options: answer === 0 ? [right, other] : [other, right] };
}

/** How far one side of a pair may run ahead: small enough that counting helps nobody, large enough not to alternate. */
const LEAD_MAX = 2;

/**
 * The next clip, given the ones asked so far (oldest first). Real words on both buttons come first; then the clip asked
 * least; never the one just asked, unless nothing else is there.
 */
export function drawClip(clips: readonly EarClip[], before: readonly EarClip[], rng: Rng): EarClip | undefined {
  const pairs = usablePairs(clips);
  if (pairs.length === 0) return undefined;
  const pairUses = (p: string) => before.filter((c) => pairKey(c) === p).length;
  const fewest = Math.min(...pairs.map(pairUses));
  const near = pairs.filter((p) => pairUses(p) <= fewest + 1);
  const pair = near[Math.floor(rng() * near.length)]!;
  const [a, b] = pair.split("|") as [string, string];
  const lead = before.filter((c) => pairKey(c) === pair).reduce((n, c) => n + (c.category === a ? 1 : -1), 0);
  const category = lead >= LEAD_MAX ? b : lead <= -LEAD_MAX ? a : rng() < 0.5 ? a : b;
  const last = before[before.length - 1]?.key;
  const side = clips.filter((c) => pairKey(c) === pair && c.category === category);
  const pool = side.length > 1 ? side.filter((c) => c.key !== last) : side;
  const uses = (c: EarClip) => before.filter((x) => x.key === c.key).length;
  const least = Math.min(...pool.map(uses));
  const fresh = pool.filter((c) => uses(c) === least);
  const real = fresh.filter((c) => c.foil.real);
  const from = real.length > 0 ? real : fresh;
  return from[Math.floor(rng() * from.length)];
}

export function drawTrials(clips: readonly EarClip[], count: number, rng: Rng): EarTrial[] {
  const before: EarClip[] = [];
  const trials: EarTrial[] = [];
  while (trials.length < count) {
    const clip = drawClip(clips, before, rng);
    if (clip === undefined) break;
    before.push(clip);
    trials.push(toTrial(clip, eitherSide(rng)));
  }
  return trials;
}
