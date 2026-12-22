/**
 * Where to cut a word out of a recorded sentence (P5g session A), pure: Whisper's word times are matched to the
 * transcript, then moved to the quietest point nearby, because the times of a recogniser are off by up to about 0.1 s.
 */

export type HeardWord = { text: string; start: number; end: number };

/** The units a sentence is counted in: syllables / hanzi without spaces, or words. */
export type UnitKind = "characters" | "words";
export const unitsOf = (text: string, kind: UnitKind): string[] =>
  kind === "words" ? text.toLowerCase().replace(/[^\p{L}\p{N}'\s]/gu, "").split(/\s+/u).filter(Boolean) : [...text].filter((c) => /[\p{L}\p{N}]/u.test(c));

/** For each transcript unit the index of the heard unit it equals in a minimal edit-distance alignment, or -1. */
export function alignUnits(transcript: readonly string[], heard: readonly string[], same: (a: string, b: string) => boolean = (a, b) => a === b): number[] {
  const n = transcript.length;
  const m = heard.length;
  const d = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_v, j) => (i === 0 ? j : j === 0 ? i : 0)));
  const cost = (i: number, j: number) => (same(transcript[i - 1]!, heard[j - 1]!) ? 0 : 1);
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) d[i]![j] = Math.min(d[i - 1]![j - 1]! + cost(i, j), d[i - 1]![j]! + 1, d[i]![j - 1]! + 1);
  const match = new Array<number>(n).fill(-1);
  for (let i = n, j = m; i > 0 && j > 0; ) {
    if (d[i]![j] === d[i - 1]![j - 1]! + cost(i, j)) {
      if (cost(i, j) === 0) match[i - 1] = j - 1;
      i--;
      j--;
    } else if (d[i]![j] === d[i - 1]![j]! + 1) i--;
    else j--;
  }
  return match;
}

/** Is every unit of [from, to) heard, in a row? (Whole utterances: did the recogniser hear the word that was asked for?) */
export function spanHeard(transcript: readonly string[], heard: readonly string[], from: number, to: number, same?: (a: string, b: string) => boolean): boolean {
  const own = alignUnits(transcript, heard, same).slice(from, to);
  return own.length > 0 && own.every((x, k) => x >= 0 && (k === 0 || x === own[k - 1]! + 1));
}

/**
 * The time span of units [from, to) of the transcript, or why there is none. The heard units are aligned to the
 * transcript by edit distance; the word must be heard in full, and must begin and end where a heard word begins and
 * ends (a time inside a heard word would be a guess).
 */
export function spanTimes(
  transcript: readonly string[],
  heard: readonly HeardWord[],
  from: number,
  to: number,
  kind: UnitKind,
  same: (a: string, b: string) => boolean = (a, b) => a === b
): { start: number; end: number; previousEnd: number | null; nextStart: number | null } | { problem: string } {
  const hyp: { unit: string; word: number; first: boolean; last: boolean }[] = [];
  heard.forEach((w, i) => {
    const us = unitsOf(w.text, kind);
    us.forEach((unit, k) => hyp.push({ unit, word: i, first: k === 0, last: k === us.length - 1 }));
  });
  const match = alignUnits(transcript, hyp.map((h) => h.unit), same);
  const own = match.slice(from, to);
  if (own.some((x) => x < 0)) return { problem: "the recogniser did not hear the word in the sentence" };
  if (own.some((x, k) => k > 0 && x !== own[k - 1]! + 1)) return { problem: "the recogniser heard something inside the word" };
  const a = hyp[own[0]!]!;
  const b = hyp[own[own.length - 1]!]!;
  if (!a.first || !b.last) return { problem: "the recogniser joined the word to its neighbour" };
  return { start: heard[a.word]!.start, end: heard[b.word]!.end, previousEnd: a.word > 0 ? heard[a.word - 1]!.end : null, nextStart: heard[b.word + 1]?.start ?? null };
}

export const CUT = {
  frameSec: 0.01,
  /** The recogniser's boundaries come early (see calibration in plan/reports/P5g-source.md): both are moved by this. */
  shiftSec: 0.06,
  /** How far an edge may then move, out of the word and into it. */
  slackOutSec: 0.08,
  slackInSec: 0.04,
  /** Speech has begun when the level stays within this of the speech level for `onsetSec`. */
  onsetBelowSpeechDb: 20,
  onsetSec: 0.05,
  /** What a weak onset (a burst, breath) may take before that. */
  onsetLeadSec: 0.15,
  /** Silence kept at an edge that lies in a pause. */
  marginSec: 0.06,
  /**
   * A pause is at least this long. The closed phase of a tense or aspirated stop is itself up to about 0.15 s of silence
   * between vowels, so anything shorter could be the consonant.
   */
  pauseSec: 0.2,
  /** A frame is quiet when it is this far under the sentence's speech level, or near its noise floor. */
  quietBelowSpeechDb: 30,
  quietAboveFloorDb: 6,
  /** Speech level against noise floor in the sentence: under this the recording is noisy. */
  minSnrDb: 25,
  /** An edge outside a pause must be this far under the loudest part of the word (else it cuts through a sound). */
  edgeDropDb: 9,
} as const;

/** Level of each 10 ms frame, in dB. */
export function frameLevels(samples: ArrayLike<number>, rate: number, frameSec: number = CUT.frameSec): number[] {
  const size = Math.max(1, Math.round(rate * frameSec));
  const out: number[] = [];
  for (let i = 0; i + size <= samples.length; i += size) {
    let sum = 0;
    for (let k = i; k < i + size; k++) sum += samples[k]! * samples[k]!;
    out.push(10 * Math.log10(sum / size + 1e-10));
  }
  return out;
}

const percentile = (xs: readonly number[], p: number) => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(xs.length * p))] ?? -100;

export type Levels = { frames: readonly number[]; speech: number; floor: number; quiet: number };
export function levelsOf(frames: readonly number[]): Levels {
  const speech = percentile(frames, 0.9);
  const floor = percentile(frames, 0.05);
  return { frames, speech, floor, quiet: Math.max(Math.min(speech - CUT.quietBelowSpeechDb, floor + 3 * CUT.quietAboveFloorDb), floor + CUT.quietAboveFloorDb) };
}

export type Window = { start: number; end: number; pauseBeforeSec: number; pauseAfterSec: number };

/** The cut around a word's recognised times. Edges move to a pause when there is one, else to the quietest frame. */
export function cutWindow(word: { start: number; end: number }, levels: Levels): Window | { problem: string } {
  const f = CUT.frameSec;
  const { frames, quiet } = levels;
  const n = frames.length;
  const at = (t: number) => Math.max(0, Math.min(n - 1, Math.round(t / f)));
  const isQuiet = (i: number) => i < 0 || i >= n || frames[i]! <= quiet;
  const edge = (time: number, side: "start" | "end") => {
    const lo = at(side === "start" ? time - CUT.slackOutSec : time - CUT.slackInSec);
    const hi = at(side === "start" ? time + CUT.slackInSec : time + CUT.slackOutSec);
    let best = lo;
    for (let i = lo; i <= hi; i++) if (frames[i]! < frames[best]! || (frames[i] === frames[best] && Math.abs(i * f - time) < Math.abs(best * f - time))) best = i;
    return best;
  };
  const quietRun = (i: number) => {
    let a = i;
    let b = i;
    if (!isQuiet(i)) return { a: i, b: i, length: 0 };
    while (a > 0 && isQuiet(a - 1)) a--;
    while (b < n - 1 && isQuiet(b + 1)) b++;
    // Silence that reaches the end of the recording counts as a pause of any length.
    return { a, b, length: a === 0 || b === n - 1 ? Math.max((b - a + 1) * f, CUT.pauseSec) : (b - a + 1) * f };
  };
  const shift = word.start <= 0.01 ? 0 : CUT.shiftSec; // 0.0 is "the beginning", not a measured time
  let s = edge(word.start + shift, "start");
  const e = edge(word.end + CUT.shiftSec, "end");
  // The first word of a sentence is timed from 0.0, silence and breath included: start where the speech starts.
  const need = Math.round(CUT.onsetSec / f);
  const lead = Math.round(CUT.onsetLeadSec / f);
  let onset = s;
  while (onset < e && !frames.slice(onset, onset + need).every((x) => x > levels.speech - CUT.onsetBelowSpeechDb)) onset++;
  if (onset < e && onset - s > lead) {
    s = onset;
    for (let i = onset - lead; i < onset; i++) if (frames[i]! < frames[s]!) s = i;
  }
  const before = quietRun(s);
  const after = quietRun(e);
  const margin = Math.round(CUT.marginSec / f);
  const start = before.length >= CUT.pauseSec ? Math.max(before.a, before.b - margin) : s;
  const end = after.length >= CUT.pauseSec ? Math.min(after.b, after.a + margin) : e;
  if (end - start < 8) return { problem: "nothing is left between the two edges" };
  const peak = Math.max(...frames.slice(start, end + 1));
  if (before.length < CUT.pauseSec && frames[start]! > peak - CUT.edgeDropDb) return { problem: "the start cuts through a sound" };
  if (after.length < CUT.pauseSec && frames[end]! > peak - CUT.edgeDropDb) return { problem: "the end cuts through a sound" };
  return { start: start * f, end: (end + 1) * f, pauseBeforeSec: s === 0 ? CUT.pauseSec : before.length, pauseAfterSec: after.length };
}

/** A whole sentence without the silence around it: from the first to the last sustained speech, with a little room. */
export function speechWindow(levels: Levels): { start: number; end: number } | null {
  const need = Math.round(CUT.onsetSec / CUT.frameSec);
  const loud = (i: number) => levels.frames.slice(i, i + need).every((x) => x > levels.speech - CUT.onsetBelowSpeechDb);
  const last = levels.frames.length - need;
  let a = 0;
  while (a <= last && !loud(a)) a++;
  if (a > last) return null;
  let b = last;
  while (!loud(b)) b--;
  // A weak final fricative or a fading vowel takes longer than a weak onset.
  return { start: Math.max(0, a * CUT.frameSec - CUT.onsetLeadSec), end: Math.min(levels.frames.length * CUT.frameSec, (b + need) * CUT.frameSec + 0.2) };
}

/** The mark is never shorter than this: a syllable of 0.1 s could not be seen or followed. */
const MARK_MIN_SEC = 0.2;
/**
 * Where one syllable of a word is heard, in seconds from the start of the window. The word's own time is measured; the
 * syllables inside it are taken as equally long, which is right to about half a syllable in words of up to four.
 */
export function syllablePlace(word: { start: number; end: number }, syllable: { at: number; of: number }, window: { start: number; end: number }): { from: number; to: number } {
  // The first word is timed from 0.0, silence included; speechWindow leaves this much room before the first sound.
  const start = Math.max(word.start <= 0.01 ? 0 : word.start + CUT.shiftSec, window.start + (window.start > 0 ? CUT.onsetLeadSec : 0));
  const end = Math.max(word.end + CUT.shiftSec, start + 0.1);
  const one = (end - start) / syllable.of;
  const length = window.end - window.start;
  const from = Math.min(Math.max(0, start + one * syllable.at - window.start), length - MARK_MIN_SEC);
  const to = Math.min(length, Math.max(from + MARK_MIN_SEC, from + one));
  const round = (x: number) => Math.round(x * 1000) / 1000;
  return { from: round(from), to: round(to) };
}

export const snrDb = (l: Levels) => l.speech - l.floor;
