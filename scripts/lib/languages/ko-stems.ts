/**
 * P5c: the three stems a Korean predicate shows in running text, from its dictionary form: before a consonant ending
 * (춥고), before a vowel ending (추우면) and in the 아/어 form (추워). The app joins them with a closed list of endings
 * (src/lib/languages/ko-reading.ts), so a text needs no table of every form. Which verbs are irregular cannot be read
 * off the spelling (입다 / 춥다), so they are named here; scripts/__tests__/own-text-forms.test.ts checks the result against
 * the kaikki conjugation tables.
 */
import { koreanAeoForm } from "./ko-morph";

const BASE = 0xac00;
const FINAL = { none: 0, digeut: 7, rieul: 8, bieup: 17, siot: 19, hieut: 27 } as const;
const VOWEL_A_TO_AE: Record<number, number> = { 0: 1, 2: 3, 4: 1, 6: 5 }; // ㅏ→ㅐ, ㅑ→ㅒ, ㅓ→ㅐ, ㅕ→ㅔ

/** Stems whose last syllable keeps its consonant before a vowel, though its final is ㅂ, ㄷ, ㅅ or ㅎ. */
const REGULAR_BIEUP = /(?:입|잡|좁|뽑|씹|접|집|꼽|굽히|업)$/;
const IRREGULAR_DIGEUT = /(?:듣|걷|싣|깨닫|묻|긷)$/;
const IRREGULAR_SIOT = /(?:낫|짓|붓|잇|긋)$/;
const IRREGULAR_HIEUT = /(?:렇|떻|갛|랗|얗|맣)$/;

const finalOf = (ch: string) => (ch.charCodeAt(0) - BASE) % 28;
const vowelOf = (ch: string) => Math.floor(((ch.charCodeAt(0) - BASE) % 588) / 28);
const withFinal = (text: string, t: number) => text.slice(0, -1) + String.fromCharCode(text.charCodeAt(text.length - 1) - finalOf(text.slice(-1)) + t);
const isBright = (ch: string) => [0, 2, 8, 12].includes(vowelOf(ch));

/** "s|u|a", or null when `lemma` is no predicate. */
export function koreanStems(lemma: string): string | null {
  if (!lemma.endsWith("다") || lemma.length < 2 || /\s/.test(lemma)) return null;
  const s = lemma.slice(0, -1);
  const last = s.slice(-1);
  const head = s.slice(0, -1);
  if (!/^[가-힣]$/.test(last)) return null;
  const final = finalOf(last);
  const triple = (u: string, a: string) => `${s}|${u}|${a}`;
  if (last === "르" && head !== "") {
    const doubled = withFinal(head, FINAL.rieul);
    return triple(s, `${doubled}${isBright(head.slice(-1)) ? "라" : "러"}`);
  }
  if (final === FINAL.bieup && !REGULAR_BIEUP.test(s)) {
    const open = withFinal(s, FINAL.none);
    return triple(`${open}우`, `${open}${s === "돕" || s === "곱" ? "와" : "워"}`);
  }
  if (IRREGULAR_DIGEUT.test(s)) {
    const soft = withFinal(s, FINAL.rieul);
    return triple(`${soft}으`, `${soft}${isBright(last) ? "아" : "어"}`);
  }
  if (IRREGULAR_SIOT.test(s)) {
    const open = withFinal(s, FINAL.none);
    return triple(`${open}으`, `${open}${isBright(last) ? "아" : "어"}`);
  }
  if (final === FINAL.hieut && IRREGULAR_HIEUT.test(s)) {
    const open = withFinal(s, FINAL.none);
    const a = open.slice(0, -1) + String.fromCharCode(open.charCodeAt(open.length - 1) + (VOWEL_A_TO_AE[vowelOf(last)]! - vowelOf(last)) * 28);
    return triple(open, a);
  }
  if (final === FINAL.none || final === FINAL.rieul) return triple(s, koreanAeoForm(s));
  return triple(`${s}으`, koreanAeoForm(s));
}
