/** The two kinds of listening without feedback: the short diagnostic, and the probe that is the same every time. */
import { hashSeed, seededRng } from "../review-builder";

import { drawTrials, toTrial, usablePairs } from "./draw";
import type { EarClip, EarContrast, EarTrial } from "./types";

export const DIAGNOSTIC_TRIALS = 12;
/** Training is offered below this share of right answers in the diagnostic. */
export const OFFER_BELOW = 0.85;
export const PROBE_TRIALS_MAX = 24;
/** Fewer than this and a probe says nothing: the contrast is not offered. */
export const PROBE_TRIALS_MIN = 16;

export const trainingClips = (contrast: EarContrast): EarClip[] => contrast.clips.filter((c) => c.heldOut === undefined);
export const heldOutClips = (contrast: EarContrast): EarClip[] => contrast.clips.filter((c) => c.heldOut !== undefined);

/** Never from held-out clips: the probe must stay new. */
export function diagnosticTrials(contrast: EarContrast, seed: number): EarTrial[] {
  return drawTrials(trainingClips(contrast), DIAGNOSTIC_TRIALS, seededRng(hashSeed(`${contrast.id}|diagnostic|${seed}`)));
}

/**
 * Every held-out clip at most once, in one fixed order with fixed positions: before, after and later ask the same
 * questions. Both sides of each pair are right equally often, and each side stands left as often as right, so neither
 * "always the first button" nor "always ㅆ" does better on one day than on another.
 */
export function probeTrials(contrast: EarContrast): EarTrial[] {
  const rng = seededRng(hashSeed(`${contrast.id}|probe`));
  const ordered = [...heldOutClips(contrast)].sort((a, b) => hashSeed(`${contrast.id}|${a.key}`) - hashSeed(`${contrast.id}|${b.key}`) || (a.key < b.key ? -1 : 1));
  // New in both voice and word first, then new in one of them; among equals two real words before a mere spelling.
  const trained = new Set(trainingClips(contrast).map((c) => c.word));
  const rank = (c: EarClip) => (c.heldOut === "voice" && !trained.has(c.word) ? 0 : 2) + (c.foil.real ? 0 : 1);
  ordered.sort((a, b) => rank(a) - rank(b));
  const queues = usablePairs(ordered).map((pair, i) => {
    const [a, b] = pair.split("|");
    const of = (x?: string, y?: string) => ordered.filter((c) => c.category === x && c.foil.category === y);
    return { a: of(a, b), b: of(b, a), round: i };
  });
  const chosen: EarTrial[] = [];
  for (let moved = true; moved && chosen.length + 2 <= PROBE_TRIALS_MAX; ) {
    moved = false;
    for (const q of queues) {
      if (chosen.length + 2 > PROBE_TRIALS_MAX || q.a.length === 0 || q.b.length === 0) continue;
      const a = q.a.shift()!;
      // The other word of the pair by the same voice, where there is one: then every word is right once and wrong once.
      const partner = q.b.findIndex((b) => b.voice === a.voice && b.word === a.foil.word && a.word === b.foil.word);
      const [b] = q.b.splice(Math.max(0, partner), 1);
      const left = q.round % 2 === 0;
      chosen.push(toTrial(a, left ? 0 : 1), toTrial(b!, left ? 1 : 0));
      q.round += 1;
      moved = true;
    }
  }
  for (let i = chosen.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [chosen[i], chosen[j]] = [chosen[j]!, chosen[i]!];
  }
  return chosen;
}

/** Two probes can be compared only when they asked the same questions; an update of the clips changes this number. */
export const probeSet = (trials: readonly EarTrial[]): number => hashSeed(trials.map((t) => `${t.clip.key}:${t.answer}`).join("|"));
