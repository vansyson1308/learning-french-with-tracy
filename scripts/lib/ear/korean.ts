/**
 * Korean contrast words (P5g session A): where in a transcript is a word said with the consonant or the vowel it is
 * written with? Only the FIRST syllable of an eojeol (a written word) is used, because inside a word the sounds of the
 * spelling change with their neighbours. At a word's start they change with the word before, unless there is a pause
 * (표준 발음법: linking 13–15항, tensification 23–27항; plain stops are voiced between voiced sounds within a phrase):
 *
 *   word before ends in …   plain ㄱㄷㅂㅈ           ㅅ                      a vowel-initial word
 *   nothing (sentence start) as written              as written              as written
 *   a vowel                  VOICED                  as written              as written
 *   ㄴ ㅁ ㅇ                 VOICED                  as written              ㄴ ㅁ link onto it (ㅇ does not)
 *   ㄹ                       voiced, or TENSE after  may be TENSE (할 수)    ㄹ links onto it
 *                            the ending -(으)ㄹ
 *   ㄱ ㄷ ㅂ class           TENSE                   TENSE                   links onto it
 *
 * A context that changes the sound is not dropped: the candidate says `needsPause`, and the pipeline keeps it only when
 * it measures a pause before the word. Tense and aspirated stops do not change, but they follow the same rule as the
 * plain ones: otherwise a learner could tell the plain category from its voicing or its surroundings instead of the sound.
 */

import type { Candidate, ContrastId, Swap, Utterance } from "./types";

const CHO = [..."ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"];
const JUNG = [..."ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ"];
const JONG = ["", ..."ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ"];

export type Jamo = { onset: string; nucleus: string; coda: string };

/** 값 → ㄱㅏㅄ; null for anything but a complete syllable block. */
export function jamoOf(ch: string): Jamo | null {
  const n = (ch.codePointAt(0) ?? 0) - 0xac00;
  if (n < 0 || n > 11171) return null;
  return { onset: CHO[Math.floor(n / 588)]!, nucleus: JUNG[Math.floor((n % 588) / 28)]!, coda: JONG[n % 28]! };
}

/** The syllable block of three jamo (compatibility letters). */
export const blockOf = (j: Jamo): string => String.fromCodePoint(0xac00 + CHO.indexOf(j.onset) * 588 + JUNG.indexOf(j.nucleus) * 28 + JONG.indexOf(j.coda));

/** The seven codas that are heard at the end of a syllable (표준 발음법 8–12항). */
const CODA_SAID: Readonly<Record<string, string>> = {
  "": "", ㄱ: "ㄱ", ㄲ: "ㄱ", ㅋ: "ㄱ", ㄳ: "ㄱ", ㄺ: "ㄱ", ㄴ: "ㄴ", ㄵ: "ㄴ", ㄶ: "ㄴ",
  ㄷ: "ㄷ", ㅅ: "ㄷ", ㅆ: "ㄷ", ㅈ: "ㄷ", ㅊ: "ㄷ", ㅌ: "ㄷ", ㅎ: "ㄷ",
  ㄹ: "ㄹ", ㄼ: "ㄹ", ㄽ: "ㄹ", ㄾ: "ㄹ", ㅀ: "ㄹ", ㅁ: "ㅁ", ㄻ: "ㅁ", ㅂ: "ㅂ", ㅍ: "ㅂ", ㄿ: "ㅂ", ㅄ: "ㅂ", ㅇ: "ㅇ",
};
const NASAL: Readonly<Record<string, string>> = { ㄱ: "ㅇ", ㄷ: "ㄴ", ㅂ: "ㅁ" };

export type Before = "start" | "vowel" | "nasal" | "liquid" | "obstruent";

/** What the word before ends in, for the first sound of the next word. */
export function contextBefore(previous: string | null): Before {
  if (previous === null) return "start";
  const last = jamoOf([...previous].at(-1) ?? "");
  if (last === null) return "obstruent"; // a letter or digit: unknown, take the strictest
  const said = CODA_SAID[last.coda]!;
  if (said === "") return "vowel";
  if (said === "ㄹ") return "liquid";
  return NASAL[said] ? "obstruent" : "nasal";
}

const PLACE: Readonly<Record<string, readonly [string, string]>> = {
  ㄱ: ["K", "plain"], ㄲ: ["K", "tense"], ㅋ: ["K", "aspirated"],
  ㄷ: ["T", "plain"], ㄸ: ["T", "tense"], ㅌ: ["T", "aspirated"],
  ㅂ: ["P", "plain"], ㅃ: ["P", "tense"], ㅍ: ["P", "aspirated"],
  ㅈ: ["C", "plain"], ㅉ: ["C", "tense"], ㅊ: ["C", "aspirated"],
};

/**
 * Words written with a plain consonant (or ㅓ) that many speakers say otherwise: the written form is not what is heard.
 * Loanwords spelt ㄱㄷㅂㅈㅅ by rule but commonly said tense (버스 [뻐스], 서비스 [써비스]), a few native words said tense in
 * everyday speech (좀 [쫌], 세다 [쎄다]), and long ㅓ said ㅡ (없다 [읍따], 어른 [으른]). Matched at the start of the word.
 * Our own list; a native reader has not checked it (plan/reports/P5g-source.md).
 */
export const SAID_OTHERWISE: readonly string[] = [
  "가스", "가운", "개그", "갱", "게스트", "게임", "고글", "골", "굿", "그래프", "그램", "그룹", "기타리",
  "다운", "달러", "댄스", "댐", "더블", "데뷔", "데이터", "데이트", "도어", "듀엣", "드라마", "디자인", "딜러",
  "바겐", "박스", "발라드", "밴드", "버그", "버스", "버전", "버터", "버튼", "베스트", "벨트", "보너스", "보디", "볼", "부츠", "브랜드", "블로그", "빌딩",
  "잼", "재즈", "저널", "점프", "제스처", "조깅", "쥬스", "주스",
  "사이버", "사이즈", "사이클", "사이트", "사인", "샌드", "샐러드", "샘플", "서비스", "서버", "서클", "선글라스", "세미나", "세일", "세트", "섹", "센서", "센스", "센터", "셀", "소스", "소프트", "솔로", "송", "쇼", "숍", "수퍼", "슈퍼", "시스템", "시즌", "시트", "심포지엄", "싱글", "싱크",
  "다른", "설을", "설이", "설은", "좀", "조금", "세다", "세게", "센", "작다", "작은", "자르", "잘라", "과사무실", "소주", "번데기", "족집게", "없", "어른", "거지", "더럽", "더러",
  "과자", "고추", "거꾸로", "당기", "두껍", "닦", "볶", "조그만", "동그라미", "부러", "삶", "소나기",
  "사우나", "사이렌", "사이다", "세차", "사이드", "소시지", "시멘트", "서핑", "서브", "본드", "배터리", "디스크",
];
const saidOtherwise = (word: string) => SAID_OTHERWISE.some((w) => word.startsWith(w));

/**
 * 표준 발음법 28항: behind a noun these nouns are said tense without a written sign (바람 소리 [바람쏘리], 마음 속 [마음쏙],
 * 점심 시간 [점심씨간], 눈 살 [눈쌀]). The transcript does not show which reading a speaker took, so behind any word they
 * need a measured pause. Alone or with a particle only: 수도, 살인 and 상황 are other words.
 */
const COMPOUND_TENSE = /^(속|소리|수|시간|술|살|새|손|상|솜씨)(이|가|을|를|은|는|에|에서|에는|에도|의|도|만|로|으로|과|와|까지|부터|보다|처럼|마다|이다|조차|밖에)?$/u;

/**
 * The syllables of a run of words as they are said, as far as the contrasts go: an obstruent coda makes the next plain
 * consonant tense (국제 [국쩨], 표준 발음법 23항), ㅎ makes it aspirated (좋다 [조타], 12항; 특히 [트키]), and a
 * coda links onto a vowel (꽃이 [꼬치], 13–15항). `coda` is the last sound of the word before, or "".
 */
export function saidOnsets(chars: readonly string[]): { onset: string; nucleus: string }[] {
  const js = chars.map(jamoOf);
  const tense: Readonly<Record<string, string>> = { ㄱ: "ㄲ", ㄷ: "ㄸ", ㅂ: "ㅃ", ㅅ: "ㅆ", ㅈ: "ㅉ" };
  const breathy: Readonly<Record<string, string>> = { ㄱ: "ㅋ", ㄷ: "ㅌ", ㅂ: "ㅍ", ㅈ: "ㅊ" };
  const links: Readonly<Record<string, string>> = { ㄳ: "ㅆ", ㄵ: "ㅈ", ㄶ: "ㄴ", ㄺ: "ㄱ", ㄻ: "ㅁ", ㄼ: "ㅂ", ㄽ: "ㅆ", ㄾ: "ㅌ", ㄿ: "ㅍ", ㅀ: "ㄹ", ㅄ: "ㅆ", ㅇ: "ㅇ", ㅎ: "ㅇ" };
  return js.map((j, i) => {
    if (j === null) return { onset: "", nucleus: "" };
    const before = i > 0 ? js[i - 1]! : null;
    const coda = before?.coda ?? "";
    const plain = { onset: j.onset, nucleus: j.nucleus };
    if (coda === "") return plain;
    if (j.onset === "ㅇ") return { ...plain, onset: links[coda] ?? coda };
    if (j.onset === "ㅎ") return { ...plain, onset: breathy[CODA_SAID[coda]!] ?? "ㅎ" };
    if (coda === "ㅎ" || coda === "ㄶ" || coda === "ㅀ") return { ...plain, onset: breathy[j.onset] ?? tense[j.onset] ?? j.onset };
    return NASAL[CODA_SAID[coda]!] || coda === "ㄼ" || coda === "ㄾ" ? { ...plain, onset: tense[j.onset] ?? j.onset } : plain;
  });
}

const EO = new Set(["ㅓ", "ㅕ", "ㅝ"]);
const O = new Set(["ㅗ", "ㅛ"]);
/** On which side of a contrast is a syllable as it is said, or null when it is on none. */
export function sideOf(contrast: string, s: { onset: string; nucleus: string }): string | null {
  if (contrast === "ko.laryngeal") return PLACE[s.onset]?.[1] ?? null;
  if (contrast === "ko.s-ss") return s.onset === "ㅅ" ? "s" : s.onset === "ㅆ" ? "ss" : null;
  return EO.has(s.nucleus) ? "eo" : O.has(s.nucleus) ? "o" : null;
}

/**
 * Is the sound of the wrong button heard next to the asked syllable? The learner is asked about the first syllable of a
 * word. 목적지 holds ㅗ and right behind it ㅓ; 국제 is said with a tense ㅉ: both buttons would be true. Checked are the
 * rest of the word and the syllables directly before and behind the asked one.
 */
export function rivalNear(contrast: string, foil: string, words: readonly string[], index: number): boolean {
  const word = [...words[index]!];
  const own = saidOnsets(word).slice(1);
  const neighbour = (w: string | undefined, end: -1 | 0) => (w === undefined ? [] : saidOnsets([...w]).slice(...(end === -1 ? [-1] : [0, 1])));
  return [...own, ...neighbour(words[index - 1], -1), ...(word.length === 1 ? neighbour(words[index + 1], 0) : [])].some((s) => sideOf(contrast, s) === foil);
}

export const KO_MAX_SYLLABLES = 4;

const allHangul = (w: string) => [...w].length > 0 && [...w].every((c) => jamoOf(c) !== null);

/** Every Korean candidate of one sentence. */
export function koreanCandidates(u: Utterance): Candidate[] {
  const words = u.text.split(/\s+/u).filter((w) => w.length > 0);
  const out: Candidate[] = [];
  let from = 0;
  words.forEach((word, i) => {
    const chars = [...word];
    const start = from;
    from += chars.length;
    if (chars.length > KO_MAX_SYLLABLES || !allHangul(word) || saidOtherwise(word)) return;
    const first = jamoOf(chars[0]!)!;
    const rest = chars.slice(1).join("");
    const before = contextBefore(i === 0 ? null : words[i - 1]!);
    const swap = (category: string, change: Partial<Jamo>): Swap => ({ category, word: `${blockOf({ ...first, ...change })}${rest}` });
    const add = (contrast: ContrastId, category: string, all: readonly Swap[], needsPause: boolean) => {
      const swaps = all.filter((s) => !rivalNear(contrast, s.category, words, i));
      if (swaps.length === 0) return;
      out.push({
        id: `${contrast}|${u.id}|${start}`, contrast, category, utterance: u.id, speaker: u.speaker, sex: u.sex, word,
        from: start, to: start + chars.length, at: 0, swaps, needsPause,
      });
    };
    const stop = PLACE[first.onset];
    if (stop) {
      const others = Object.entries(PLACE).filter(([onset, p]) => p[0] === stop[0] && onset !== first.onset);
      add("ko.laryngeal", stop[1], others.map(([onset, p]) => swap(p[1], { onset })), before !== "start");
    }
    if (first.onset === "ㅅ" || first.onset === "ㅆ") {
      const plain = first.onset === "ㅅ";
      add("ko.s-ss", plain ? "s" : "ss", [swap(plain ? "ss" : "s", { onset: plain ? "ㅆ" : "ㅅ" })], before === "liquid" || before === "obstruent" || (before !== "start" && COMPOUND_TENSE.test(word)));
    }
    if (first.nucleus === "ㅓ" || first.nucleus === "ㅗ") {
      const linked = first.onset === "ㅇ" && before !== "start" && before !== "vowel" && !endsInNg(words[i - 1]!);
      const eo = first.nucleus === "ㅓ";
      add("ko.eo-o", eo ? "eo" : "o", [swap(eo ? "o" : "eo", { nucleus: eo ? "ㅗ" : "ㅓ" })], linked || before === "liquid" || before === "obstruent");
    }
  });
  return out;
}

const endsInNg = (word: string) => jamoOf([...word].at(-1)!)?.coda === "ㅇ";

/** Is the heard word on the same side of the contrast, in the syllable that carries it? (ASR spelling of the rest may differ.) */
export function koreanHeardSide(contrast: ContrastId, target: string, heard: string): boolean {
  const want = jamoOf([...target][0] ?? "");
  const got = jamoOf([...heard.replace(/\s/gu, "")][0] ?? "");
  if (want === null || got === null) return false;
  if (contrast === "ko.eo-o") return want.nucleus === got.nucleus;
  return want.onset === got.onset && want.nucleus === got.nucleus;
}
