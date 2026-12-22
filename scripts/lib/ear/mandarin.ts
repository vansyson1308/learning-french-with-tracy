/**
 * Mandarin contrast words (P5g session A), from hanzi with the pinyin the corpus wrote for each syllable. AISHELL-3
 * writes tones as SAID (可以 ke2 yi3, 一个 yi2 ge4), so a syllable whose said tone differs from the dictionary tone has
 * gone through sandhi: the learner would hear one tone and read another. A word with such a syllable is not used: its options
 * would show a pinyin the course does not write.
 *
 * Kept out besides:
 *  - a third tone directly before a third tone, whatever the label says (said as a second tone);
 *  - 一 不 (their own sandhi) and 七 八 (optional before a fourth tone) as the target;
 *  - a second tone in the middle of three syllables after a first or second tone (rises less, near a first tone);
 *  - neutral tones, erhua syllables and polyphones the corpus read in another way than the course;
 *  - for zh ch sh / z c s, speakers the corpus does not label "north": many southern speakers merge the two series, and
 *    a recogniser with a language model cannot tell.
 *  - words whose changed spelling would not sound as it reads: 没有 with a third tone, mei3 you3, is said mei2 you3;
 *  - changed spellings with a syllable Mandarin does not have (sua, sei with s for sh).
 * A third tone before another tone is said low without the rise. That is what a third tone is in speech, so it stays.
 */

import type { Candidate, ContrastId, Swap, Utterance } from "./types";

export type Syllable = { base: string; tone: number };

/** "zhong1" → zhong, 1; 5 and 0 are the neutral tone (0). Null for erhua ("dianr3") and anything that is not pinyin. */
export function parseNumbered(p: string): Syllable | null {
  const m = /^([a-zü:]+)([0-5])$/u.exec(p.trim().toLowerCase().replace(/u:/g, "v").replace(/ü/g, "v"));
  if (!m) return null;
  const base = m[1]!;
  if (base.length > 1 && base.endsWith("r") && base !== "er") return null;
  const tone = Number(m[2]);
  return { base, tone: tone === 5 ? 0 : tone };
}

/** The course's words: surface → citation syllables. Only words of 2–4 hanzi with a full reading. */
export type MandarinWords = ReadonlyMap<string, readonly Syllable[]>;

const NO_TARGET = new Set([..."一不七八"]);
const OTHER_INITIAL: Readonly<Record<string, string>> = { zh: "z", ch: "c", sh: "s", z: "zh", c: "ch", s: "sh" };
const SERIES: readonly (readonly [string, string])[] = [["zh", "retroflex"], ["ch", "retroflex"], ["sh", "retroflex"], ["z", "dental"], ["c", "dental"], ["s", "dental"]];

/** A syllable that starts with one of zh ch sh z c s: its series, and the same syllable in the other series. */
export function sibilant(base: string): { category: string; other: string } | null {
  for (const [initial, category] of SERIES) if (base.startsWith(initial)) return { category, other: `${OTHER_INITIAL[initial]}${base.slice(initial.length)}` };
  return null;
}

/** The toneless syllables a corpus really has (a base labelled a handful of times is a slip). */
export function syllablesOf(sentences: Iterable<readonly { pinyin: string }[]>, atLeast = 20): Set<string> {
  const counts = new Map<string, number>();
  for (const units of sentences) {
    for (const x of units) {
      const s = parseNumbered(x.pinyin);
      if (s !== null) counts.set(s.base, (counts.get(s.base) ?? 0) + 1);
    }
  }
  return new Set([...counts].filter(([, n]) => n >= atLeast).map(([b]) => b));
}

/**
 * The course words of a sentence, each at a place where no other course word overlaps its edges (发展中国家: neither
 * 中国 nor 国家). A longer word hides the shorter ones inside it.
 */
export function wordsIn(units: readonly { text: string }[], words: MandarinWords): { from: number; to: number; word: string }[] {
  const found: { from: number; to: number; word: string }[] = [];
  for (let i = 0; i < units.length; i++) {
    let surface = "";
    for (let j = i; j < units.length && j - i < 4; j++) {
      if ([...units[j]!.text].length !== 1) break; // an erhua unit
      surface += units[j]!.text;
      if (words.has(surface)) found.push({ from: i, to: j + 1, word: surface });
    }
  }
  return found.filter((a) => !found.some((b) => b !== a && b.from < a.to && a.from < b.to));
}

export function mandarinCandidates(u: Utterance, words: MandarinWords, syllables: ReadonlySet<string>): Candidate[] {
  const units = u.units ?? [];
  const said = units.map((x) => parseNumbered(x.pinyin));
  const out: Candidate[] = [];
  for (const w of wordsIn(units, words)) {
    const citation = words.get(w.word)!;
    const heard = said.slice(w.from, w.to);
    if (w.to - w.from !== 2 || citation.length !== 2 || heard.some((s) => s === null)) continue;
    const syl = heard as Syllable[];
    if (syl.some((s, k) => s.base !== citation[k]!.base || s.tone !== citation[k]!.tone)) continue;
    const pinyin = syl.map((s) => `${s.base}${s.tone}`).join(" ");
    const spell = (at: number, s: Syllable) => syl.map((x, k) => (k === at ? s : x)).map((x) => `${x.base}${x.tone}`).join(" ");
    const add = (contrast: ContrastId, category: string, at: number, swaps: readonly Swap[]) =>
      out.push({
        id: `${contrast}|${u.id}|${w.from + at}`, contrast, category, utterance: u.id, speaker: u.speaker, sex: u.sex, word: w.word, said: pinyin,
        from: w.from, to: w.to, at, swaps, needsPause: false,
      });
    for (let at = 0; at < 2; at++) {
      const s = syl[at]!;
      const abs = w.from + at;
      if (NO_TARGET.has(units[abs]!.text) || s.tone === 0) continue;
      const next = said[abs + 1] ?? null;
      const before = said[abs - 1] ?? null;
      const other = syl[1 - at]!;
      if (s.tone === 2 || s.tone === 3) {
        // The label may miss sandhi across words: a third tone before a syllable that is a third tone, as said or rising from one.
        const nextIsThird = next !== null && (next.tone === 3 || (at === 0 && citation[1]!.tone === 3));
        const flattened = s.tone === 2 && next !== null && before !== null && (before.tone === 1 || before.tone === 2);
        // 2 → 3 beside another third tone would itself go through sandhi: the wrong option would sound like the right one.
        const twoThirds = s.tone === 2 && other.tone === 3;
        const tone = s.tone === 2 ? 3 : 2;
        if (!(s.tone === 3 && nextIsThird) && !flattened && !twoThirds) add("zh.tone-2-3", `tone${s.tone}`, at, [{ category: `tone${tone}`, word: spell(at, { base: s.base, tone }) }]);
      } else {
        const tone = s.tone === 1 ? 4 : 1;
        add("zh.tone-1-4", `tone${s.tone}`, at, [{ category: `tone${tone}`, word: spell(at, { base: s.base, tone }) }]);
      }
      if (u.accent === "north") {
        const sib = sibilant(s.base);
        if (sib && syllables.has(sib.other)) add("zh.retroflex-dental", sib.category, at, [{ category: sib.category === "dental" ? "retroflex" : "dental", word: spell(at, { base: sib.other, tone: s.tone }) }]);
      }
    }
  }
  return out;
}

/** Labels are as said: a third tone turned second (己 ji2) and slips (己 ji1, once) are not readings of the character. */
const MIN_READING_SHARE = 0.2;

/** hanzi → every reading a corpus or a lexicon gives it ("hao3"): the small pronunciation lookup of the ASR check. */
export type HanziReadings = ReadonlyMap<string, ReadonlySet<string>>;

export function collectReadings(sentences: Iterable<readonly { text: string; pinyin: string }[]>, words: MandarinWords): Map<string, Set<string>> {
  const counts = new Map<string, Map<string, number>>();
  for (const units of sentences) {
    for (const x of units) {
      const s = parseNumbered(x.pinyin);
      if (s === null || [...x.text].length !== 1) continue;
      const own = counts.get(x.text) ?? new Map<string, number>();
      own.set(`${s.base}${s.tone}`, (own.get(`${s.base}${s.tone}`) ?? 0) + 1);
      counts.set(x.text, own);
    }
  }
  const out = new Map<string, Set<string>>();
  for (const [ch, own] of counts) {
    const total = [...own.values()].reduce((a, b) => a + b, 0);
    out.set(ch, new Set([...own].filter(([, n]) => n >= total * MIN_READING_SHARE).map(([r]) => r)));
  }
  for (const [surface, syl] of words) [...surface].forEach((ch, k) => syl[k] && out.set(ch, (out.get(ch) ?? new Set()).add(`${syl[k]!.base}${syl[k]!.tone}`)));
  return out;
}

/**
 * Does the recogniser's hanzi say the target word? Homophones count (it cannot know the sentence): every syllable must
 * have a reading with the target's base, and the syllable that carries the contrast must have the target's exact reading.
 */
export function mandarinHeard(target: { said: string; at: number }, heard: string, readings: HanziReadings): boolean {
  const want = target.said.split(" ");
  const got = [...heard].filter((c) => /\p{Script=Han}/u.test(c));
  if (got.length !== want.length || [...heard].some((c) => /[\p{L}\p{N}]/u.test(c) && !/\p{Script=Han}/u.test(c))) return false;
  return want.every((w, i) => {
    const r = readings.get(got[i]!);
    if (r === undefined) return false;
    return i === target.at ? r.has(w) : [...r].some((x) => x.slice(0, -1) === w.slice(0, -1));
  });
}
