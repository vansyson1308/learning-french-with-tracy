/**
 * One training session (E2, E6, E9 of plan/11-BREAKTHROUGHS.md): one voice for ten questions while the learner is weak,
 * all voices mixed once 80 % of the last twenty are right, back to single voices below 60 %. Pure: the state goes in and
 * comes out, and the same seed asks the same questions.
 */
import { hashSeed, seededRng } from "../review-builder";

import { trainingClips } from "./checks";
import { drawClip, eitherSide, toTrial, usablePairs } from "./draw";
import type { EarClip, EarContrast, EarTrial } from "./types";

export const BLOCK = 10;
export const WINDOW = 20;
export const TO_MIXED = 0.8;
export const TO_BLOCKS = 0.6;
export const SESSION_TRIALS = 60;
export const SESSION_MS = 10 * 60_000;
/** A phone put down in the middle of a question is not practice. */
export const TRIAL_MS_MAX = 60_000;
/** Leaving earlier than this leaves no session behind: it was not one. */
export const SESSION_TRIALS_MIN = 20;
/** A voice needs this many clips to fill ten questions without the learner knowing the clips by heart. */
const BLOCK_CLIPS_MIN = 4;

export type TrainingMode = "blocks" | "mixed";
export type TrainingState = {
  seed: number;
  mode: TrainingMode;
  /** Voices of the blocks so far, the current one last. */
  voices: string[];
  blockLeft: number;
  /** Right or wrong since the last change of mode, at most WINDOW. */
  recent: boolean[];
  asked: string[];
  right: number;
  mixed: number;
  activeMs: number;
};

export function blockVoices(contrast: EarContrast): string[] {
  const clips = trainingClips(contrast);
  return [...new Set(clips.map((c) => c.voice))].sort().filter((v) => {
    const own = clips.filter((c) => c.voice === v);
    return own.length >= BLOCK_CLIPS_MIN && usablePairs(own).length > 0;
  });
}

/** `spentMs`: listening already done today (the probe before the first session). */
export function startTraining(contrast: EarContrast, options: { seed: number; mode?: TrainingMode; spentMs?: number }): TrainingState {
  const mode = blockVoices(contrast).length === 0 ? "mixed" : (options.mode ?? "blocks");
  return withBlock(contrast, { seed: options.seed, mode, voices: [], blockLeft: 0, recent: [], asked: [], right: 0, mixed: 0, activeMs: options.spentMs ?? 0 });
}

function withBlock(contrast: EarContrast, state: TrainingState): TrainingState {
  if (state.mode === "mixed" || state.blockLeft > 0) return state;
  const uses = (v: string) => state.voices.filter((x) => x === v).length;
  const voices = blockVoices(contrast);
  const order = [...voices].sort((a, b) => uses(a) - uses(b) || hashSeed(`${state.seed}|${a}`) - hashSeed(`${state.seed}|${b}`));
  const last = state.voices[state.voices.length - 1];
  const voice = order.find((v) => v !== last) ?? order[0]!;
  return { ...state, voices: [...state.voices, voice], blockLeft: BLOCK };
}

export const trainingOver = (state: TrainingState): boolean => state.asked.length >= SESSION_TRIALS || state.activeMs >= SESSION_MS;

export function trainingTrial(contrast: EarContrast, state: TrainingState): EarTrial | undefined {
  if (trainingOver(state)) return undefined;
  const clips = trainingClips(contrast);
  const byKey = new Map(clips.map((c) => [c.key, c]));
  const pool = state.mode === "mixed" ? clips : clips.filter((c) => c.voice === state.voices[state.voices.length - 1]);
  const asked = state.asked.map((k) => byKey.get(k)).filter((c): c is EarClip => c !== undefined);
  const rng = seededRng(hashSeed(`${contrast.id}|${state.seed}|${state.asked.length}`));
  const clip = drawClip(pool, asked, rng);
  return clip && toTrial(clip, eitherSide(rng));
}

export function answerTraining(contrast: EarContrast, state: TrainingState, trial: EarTrial, chosen: 0 | 1, ms: number): TrainingState {
  const right = chosen === trial.answer;
  const recent = [...state.recent, right].slice(-WINDOW);
  const next: TrainingState = {
    ...state,
    recent,
    asked: [...state.asked, trial.clip.key],
    right: state.right + (right ? 1 : 0),
    mixed: state.mixed + (state.mode === "mixed" ? 1 : 0),
    blockLeft: state.mode === "blocks" ? state.blockLeft - 1 : 0,
    activeMs: state.activeMs + Math.min(Math.max(0, ms), TRIAL_MS_MAX),
  };
  const share = recent.filter(Boolean).length / recent.length;
  if (recent.length === WINDOW && next.mode === "blocks" && share >= TO_MIXED) return { ...next, mode: "mixed", recent: [], blockLeft: 0 };
  if (recent.length === WINDOW && next.mode === "mixed" && share < TO_BLOCKS && blockVoices(contrast).length > 0) return withBlock(contrast, { ...next, mode: "blocks", recent: [], blockLeft: 0 });
  return withBlock(contrast, next);
}

/**
 * After a wrong answer the learner hears both sounds and then the clip again (E9). The other sound is the other word by
 * the same voice. Recordings of people have no such twin: another clip of that category stands in, by the same voice if
 * there is one. The question number (`turn`) moves the choice on, so that it is mostly the sound that repeats and not one
 * sentence. Held-out clips are never used.
 */
export function otherSound(contrast: EarContrast, clip: EarClip, turn: number): EarClip | undefined {
  const other = trainingClips(contrast).filter((c) => c.category === clip.foil.category);
  const own = other.filter((c) => c.voice === clip.voice);
  const twin = own.find((c) => c.word === clip.foil.word && c.reading === clip.foil.reading);
  if (twin) return twin;
  const from = own.length > 0 ? own : other;
  return from[(hashSeed(clip.key) + turn) % from.length];
}
