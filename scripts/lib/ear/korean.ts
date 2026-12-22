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

import type { Candidate, ContrastId, Utterance } from "./types";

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

/** The seven codas that are heard at the end of a syllable (표준 발음법 8–12항). */
const CODA_SAID: Readonly<Record<string, string>> = {
  "": "", ㄱ: "ㄱ", ㄲ: "ㄱ", ㅋ: "ㄱ", ㄳ: "ㄱ", ㄺ: "ㄱ", ㄴ: "ㄴ", ㄵ: "ㄴ", ㄶ: "ㄴ",
  ㄷ: "ㄷ", ㅅ: "ㄷ", ㅆ: "ㄷ", ㅈ: "ㄷ", ㅊ: "ㄷ", ㅌ: "ㄷ", ㅎ: "ㄷ",
  ㄹ: "ㄹ", ㄼ: "ㄹ", ㄽ: "ㄹ", ㄾ: "ㄹ", ㅀ: "ㄹ", ㅁ: "ㅁ", ㄻ: "ㅁ", ㅂ: "ㅂ", ㅍ: "ㅂ", ㄿ: "ㅂ", ㅄ: "ㅂ", ㅇ: "ㅇ",
};
const NASAL: Readonly<Record<string, string>> = { ㄱ: "ㅇ", ㄷ: "ㄴ", ㅂ: "ㅁ" };

/** The coda heard on a syllable before another syllable of the same word: 옷이 → none (it links), 국물 → ㅇ. */
export function codaSaid(coda: string, nextOnset: string | null): string {
  if (coda === "") return "";
  if (nextOnset === "ㅇ" && coda !== "ㅇ") return CLUSTERS.has(coda) ? CODA_SAID[coda]! : "";
  const said = CODA_SAID[coda]!;
  if ((nextOnset === "ㄴ" || nextOnset === "ㅁ") && NASAL[said]) return NASAL[said]!;
  if (nextOnset === "ㄹ" && NASAL[said]) return NASAL[said]!;
  if (nextOnset === "ㄹ" && said === "ㄴ") return "ㄹ"; // 신라 [실라]
  if (nextOnset === "ㄴ" && said === "ㄹ") return "ㄹ";
  if (nextOnset === "ㅎ" && NASAL[said]) return ""; // 국화 [구콰]: the stop joins ㅎ
  if (coda === "ㅎ" && nextOnset !== null) return ""; // 좋고 [조코]
  return said;
}
const CLUSTERS = new Set([..."ㄳㄵㄶㄺㄻㄼㄽㄾㄿㅀㅄ"]);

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
  "좀", "조금", "세다", "세게", "센", "작다", "작은", "자르", "잘라", "과사무실", "소주", "번데기", "족집게", "없", "어른", "거지", "더럽", "더러",
];
const saidOtherwise = (word: string) => SAID_OTHERWISE.some((w) => word.startsWith(w));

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
    const nextOnset = chars.length > 1 ? jamoOf(chars[1]!)!.onset : null;
    const rhyme = `${first.nucleus}${codaSaid(first.coda, nextOnset)}`;
    const rest = chars.slice(1).join("");
    const before = contextBefore(i === 0 ? null : words[i - 1]!);
    const add = (contrast: ContrastId, category: string, frame: string, needsPause: boolean) =>
      out.push({
        id: `${contrast}|${u.id}|${start}`, contrast, category, utterance: u.id, speaker: u.speaker, sex: u.sex, word,
        from: start, to: start + chars.length, at: 0, frame, whole: `${frame}${first.coda}+${rest}`, needsPause,
      });
    const stop = PLACE[first.onset];
    if (stop) add("ko.laryngeal", stop[1], `${stop[0]}·${rhyme}`, before !== "start");
    if (first.onset === "ㅅ" || first.onset === "ㅆ") add("ko.s-ss", first.onset === "ㅅ" ? "s" : "ss", `S·${rhyme}`, before === "liquid" || before === "obstruent");
    if (first.nucleus === "ㅓ" || first.nucleus === "ㅗ") {
      const linked = first.onset === "ㅇ" && before !== "start" && before !== "vowel" && !endsInNg(words[i - 1]!);
      const frame = `${first.onset}·${codaSaid(first.coda, nextOnset)}`;
      add("ko.eo-o", first.nucleus === "ㅓ" ? "eo" : "o", frame, linked || before === "liquid" || before === "obstruent");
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
