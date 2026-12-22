/**
 * The choices of the human-speech source (P5g session A), pure and deterministic: which candidates have a near-minimal
 * partner, which speakers and clips a contrast uses, what is held out for the probe, and what the stop rule says.
 * Nothing here is random: ties are broken by a hash of the candidate's id, so the same corpus gives the same choice.
 */

import { createHash } from "crypto";

import { contrastSpec, EAR_GATE, type Candidate, type ContrastId, type Sex } from "./types";

export const stableHash = (s: string): string => createHash("sha256").update(s, "utf8").digest("hex");

const byHash = <T>(key: (x: T) => string) => {
  const cache = new Map<string, string>();
  const h = (x: T) => {
    const k = key(x);
    let v = cache.get(k);
    if (v === undefined) cache.set(k, (v = stableHash(k)));
    return v;
  };
  return (a: T, b: T) => (h(a) < h(b) ? -1 : h(a) > h(b) ? 1 : 0);
};

const group = <T, K>(xs: readonly T[], key: (x: T) => K): Map<K, T[]> => {
  const out = new Map<K, T[]>();
  for (const x of xs) {
    const k = key(x);
    const list = out.get(k);
    if (list) list.push(x);
    else out.set(k, [x]);
  }
  return out;
};

export type Paired<C extends Candidate = Candidate> = C & {
  /** A word on the other side: `minimal` differs in the contrast only, `near` shares the syllable that carries it. */
  foil: { word: string; said?: string; category: string; level: "minimal" | "near" };
};

/** Candidates that have a partner in another category of their contrast, with the best partner found in the transcripts. */
export function withFoils<C extends Candidate>(candidates: readonly C[]): Paired<C>[] {
  const out: Paired<C>[] = [];
  for (const [, ofContrast] of group(candidates, (c) => c.contrast)) {
    const wholes = group(ofContrast, (c) => c.whole);
    const frames = group(ofContrast, (c) => c.frame);
    // The commonest word of each category of a frame stands for it; ties by hash.
    const representative = (list: readonly C[], not: string): C | undefined => {
      const words = [...group(list.filter((c) => c.category !== not), (c) => c.word).values()];
      words.sort((a, b) => b.length - a.length || byHash<C[]>((l) => l[0]!.word)(a, b));
      return words[0]?.[0];
    };
    const memo = new Map<string, { c: C; level: "minimal" | "near" } | null>();
    for (const c of ofContrast) {
      const key = `${c.whole} ${c.category}`;
      let found = memo.get(key);
      if (found === undefined) {
        const minimal = representative(wholes.get(c.whole)!, c.category);
        const near = minimal ?? representative(frames.get(c.frame)!, c.category);
        found = near === undefined ? null : { c: near, level: minimal ? "minimal" : "near" };
        memo.set(key, found);
      }
      if (found) out.push({ ...c, foil: { word: found.c.word, ...(found.c.said === undefined ? {} : { said: found.c.said }), category: found.c.category, level: found.level } });
    }
  }
  return out;
}

export type BalanceOptions = {
  women: number;
  men: number;
  /** Clips of one speaker in one category, at most. */
  perCell: number;
  /** Uses of one word by all speakers together, at most (many words beat one word many times). */
  perWord: number;
  /** Keep a speaker's categories within one clip of each other (the final choice; off while over-sampling). */
  level: boolean;
};

/**
 * The clips of ONE contrast. Speakers who say every category come first (a trial compares categories in one voice), then
 * those with the most clips in their poorest category; as many women as `women`, as many men as `men`. Within a speaker
 * and category: candidates that need no pause, then minimal pairs, then words used least so far.
 */
export function balance<C extends Paired>(candidates: readonly C[], opts: BalanceOptions): C[] {
  if (candidates.length === 0) return [];
  const spec = contrastSpec(candidates[0]!.contrast);
  const order = byHash<C>((c) => c.id);
  const speakers = [...group(candidates, (c) => c.speaker).entries()].map(([speaker, list]) => {
    const words = spec.categories.map((k) => new Set(list.filter((c) => c.category === k).map((c) => c.word)).size);
    const present = words.filter((n) => n > 0);
    return { speaker, sex: list[0]!.sex, list, covered: present.length, least: present.length === 0 ? 0 : Math.min(...present.map((n) => Math.min(n, opts.perCell))), total: words.reduce((s, n) => s + Math.min(n, opts.perCell), 0) };
  });
  const rank = (sex: Sex, n: number) =>
    speakers
      .filter((s) => s.sex === sex && s.covered >= 2)
      .sort((a, b) => b.covered - a.covered || b.least - a.least || b.total - a.total || (stableHash(a.speaker) < stableHash(b.speaker) ? -1 : 1))
      .slice(0, n);
  const chosen = [...rank("f", opts.women), ...rank("m", opts.men)];
  const used = new Map<string, number>();
  const out: C[] = [];
  // One clip per cell and round, so no speaker uses up a rare word before the others had a turn.
  const cells = chosen.flatMap((s) => spec.categories.map((category) => ({ s, category, pool: s.list.filter((c) => c.category === category), picked: [] as C[] })));
  for (let round = 0; round < opts.perCell; round++) {
    for (const cell of cells) {
      if (cell.picked.length !== round) continue;
      const free = cell.pool.filter((c) => !cell.picked.some((p) => p.word === c.word) && (used.get(c.word) ?? 0) < opts.perWord);
      free.sort((a, b) => Number(a.needsPause) - Number(b.needsPause) || Number(a.foil.level !== "minimal") - Number(b.foil.level !== "minimal") || (used.get(a.word) ?? 0) - (used.get(b.word) ?? 0) || order(a, b));
      const pick = free[0];
      if (!pick) continue;
      cell.picked.push(pick);
      used.set(pick.word, (used.get(pick.word) ?? 0) + 1);
    }
  }
  for (const s of chosen) {
    const own = cells.filter((c) => c.s === s && c.picked.length > 0);
    if (own.length < 2) continue;
    const cap = opts.level ? Math.min(...own.map((c) => c.picked.length)) + 1 : opts.perCell;
    for (const c of own) out.push(...c.picked.slice(0, cap));
  }
  return out;
}

export type HeldOut = { speakers: string[]; words: string[] };

/**
 * What training never plays: one woman and one man, and a fifth of the words of every category. The held-out speakers
 * must say every category (the probe needs both sides in their voice); among those, the ones whose loss costs training
 * the least. No held-out speaker is named when training would be left without a voice of that sex.
 */
export function holdOut(clips: readonly Candidate[], share = 0.2): HeldOut {
  if (clips.length === 0) return { speakers: [], words: [] };
  const spec = contrastSpec(clips[0]!.contrast);
  const speakers = [...group(clips, (c) => c.speaker).entries()];
  const held: string[] = [];
  for (const sex of ["f", "m"] as const) {
    const ofSex = speakers.filter(([, l]) => l[0]!.sex === sex);
    const full = ofSex.filter(([, l]) => spec.categories.every((k) => l.some((c) => c.category === k)));
    full.sort((a, b) => a[1].length - b[1].length || (stableHash(a[0]) < stableHash(b[0]) ? -1 : 1));
    if (full.length > 0 && ofSex.length >= 2) held.push(full[0]![0]);
  }
  const words: string[] = [];
  for (const k of spec.categories) {
    const own = [...new Set(clips.filter((c) => c.category === k).map((c) => c.word))].sort(byHash<string>((w) => `held ${k} ${w}`));
    const n = own.length < 2 ? 0 : Math.min(own.length - 1, Math.ceil(own.length * share));
    words.push(...own.slice(0, n));
  }
  return { speakers: held, words: [...new Set(words)].sort() };
}

export type ContrastTally = { contrast: ContrastId; items: number; clips: number; speakers: number; women: number; men: number };

/** An item is a distinct word on one side of the contrast (the strict reading of "24 items"); a clip is one recording of it. */
export function tally(contrast: ContrastId, clips: readonly Candidate[]): ContrastTally {
  const sexOf = new Map(clips.map((c) => [c.speaker, c.sex] as const));
  const sexes = [...sexOf.values()];
  return {
    contrast,
    items: new Set(clips.map((c) => `${c.category} ${c.word}`)).size,
    clips: clips.length,
    speakers: sexOf.size,
    women: sexes.filter((s) => s === "f").length,
    men: sexes.filter((s) => s === "m").length,
  };
}

/** What a contrast still lacks for the go decision (empty: it passes). */
export function gateProblems(t: ContrastTally, clips: readonly Candidate[]): string[] {
  const g = EAR_GATE;
  const problems: string[] = [];
  const need = (have: number, min: number, what: string) => {
    if (have < min) problems.push(`${have} ${what}, ${min} needed`);
  };
  need(t.items, g.minItems, "items");
  need(t.speakers, g.minSpeakers, "speakers");
  need(t.women, g.minWomen, "women");
  need(t.men, g.minMen, "men");
  for (const k of contrastSpec(t.contrast).categories) if (!clips.some((c) => c.category === k)) problems.push(`no clip of "${k}"`);
  return problems;
}

export type StageResult = { attempted: number; passed: number };
export type StopDecision = { use: "words" | "utterances" | "synthetic" | "undecided"; reason: string };

/** The stop rule: words cut from sentences, else whole short utterances, else synthetic voices only (labelled). */
export function stopRule(words: StageResult, utterances: StageResult | null): StopDecision {
  const failed = (r: StageResult) => (r.attempted === 0 ? 1 : 1 - r.passed / r.attempted);
  const pct = (r: StageResult) => `${r.attempted - r.passed} of ${r.attempted} failed QA`;
  if (words.attempted === 0) return { use: "undecided", reason: "no word was cut: nothing was measured" };
  if (failed(words) <= EAR_GATE.stopFailRate) return { use: "words", reason: `cut words: ${pct(words)}` };
  if (utterances === null) return { use: "undecided", reason: `cut words: ${pct(words)}, more than half: whole short utterances must be tried` };
  if (utterances.attempted === 0) return { use: "synthetic", reason: `cut words: ${pct(words)}; no short utterance qualifies` };
  if (failed(utterances) <= EAR_GATE.stopFailRate) return { use: "utterances", reason: `cut words: ${pct(words)}; whole utterances: ${pct(utterances)}` };
  return { use: "synthetic", reason: `cut words: ${pct(words)}; whole utterances: ${pct(utterances)}` };
}

/** Go / no-go of the session for a language (null: the prompt sets no number for it). */
export function goDecision(lang: string, passing: number): boolean | null {
  const need = EAR_GATE.goContrasts[lang];
  return need === undefined ? null : passing >= need;
}
