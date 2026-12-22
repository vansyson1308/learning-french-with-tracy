/**
 * P5h: sound and spelling rules between a language the learner has and the one they learn, COMPUTED from the reviewed
 * bridge files, never written by hand: Hán-Việt final -c ↔ Korean ㄱ, English -tion ↔ Spanish -ción. A rule is shown
 * only with at least MIN_EXAMPLES cases and MIN_SHARE of them right, always with its real figure and with an exception
 * when there is one. HELD_OUT of the cases never appear as examples: the app asks them as unseen words (EVIDENCE E12).
 *
 * The unit of a Han rule is one character with one reading, counted once however many words use it.
 */
import type { BridgeFile, BridgeLexeme, EnglishEntry, HanEntry } from "./bridge";
import { hangulReadings, initialSoundLaw, onReadings } from "./hanviet";
import type { UnihanReadings } from "./hanviet-unihan";

export const MIN_EXAMPLES = 8;
export const MIN_SHARE = 0.75;
export const HELD_OUT = 0.2;

/** `from` / `to`: what the learner sees in the two languages; `key` / `value`: the case the rule speaks of. */
export type RuleCase = {
  id: string;
  from: string;
  to: string;
  char?: string;
  /** The word as the question shows it: as written, or for Korean with the asked syllable left out (□국). */
  shown?: string;
  /** Wrong readings that break the rule and are no other reading of the character. */
  wrong?: string[];
};
export type BridgeRule = {
  id: string;
  /** Which part of the syllable or word the rule speaks of. */
  part: "final" | "initial" | "tone" | "ending";
  from: string;
  to: string;
  hits: number;
  total: number;
  examples: RuleCase[];
  heldOut: RuleCase[];
  exceptions: RuleCase[];
};

type Feature = { part: BridgeRule["part"]; from: string; to: string; wrong?: string[] };
type Observation = { case: RuleCase; features: Feature[] };

/** Stable 0..1 of a string (FNV-1a): which cases are held out does not depend on the order of the files. */
function unit(text: string): number {
  let h = 0x811c9dc5;
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0)!, 0x01000193) >>> 0;
  return h / 0x100000000;
}

export function rulesFrom(observations: readonly Observation[]): BridgeRule[] {
  const groups = new Map<string, { part: BridgeRule["part"]; from: string; rows: { to: string; case: RuleCase }[] }>();
  for (const o of observations) {
    for (const f of o.features) {
      const key = `${f.part}:${f.from}`;
      const group = groups.get(key) ?? { part: f.part, from: f.from, rows: [] };
      group.rows.push({ to: f.to, case: { ...o.case, ...(f.wrong !== undefined && f.wrong.length > 0 ? { wrong: f.wrong } : {}) } });
      groups.set(key, group);
    }
  }
  const rules: BridgeRule[] = [];
  for (const [key, { part, from, rows }] of [...groups].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const counts = new Map<string, number>();
    for (const r of rows) counts.set(r.to, (counts.get(r.to) ?? 0) + 1);
    const [to, hits] = [...counts].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]!;
    if (to === "" || hits < MIN_EXAMPLES || hits / rows.length < MIN_SHARE) continue;
    const right = rows.filter((r) => r.to === to).map((r) => r.case);
    const held = right.filter((c) => unit(`${key} ${c.char ?? c.id}`) < HELD_OUT);
    const bare = ({ id, from: f, to: t, char }: RuleCase): RuleCase => ({ id, from: f, to: t, ...(char !== undefined ? { char } : {}) });
    rules.push({
      id: key,
      part,
      from,
      to,
      hits,
      total: rows.length,
      examples: right.filter((c) => !held.includes(c)),
      heldOut: held,
      exceptions: rows.filter((r) => r.to !== to).map((r) => bare(r.case)),
    });
  }
  return rules;
}

// ---------------------------------------------------------------------------
// Features
// ---------------------------------------------------------------------------

const VI_ONSETS = ["ngh", "ng", "nh", "ch", "gh", "gi", "kh", "ph", "qu", "th", "tr", "b", "c", "d", "đ", "g", "h", "k", "l", "m", "n", "p", "r", "s", "t", "v", "x"];
const VI_CODAS: readonly (readonly [string, string])[] = [["ch", "c"], ["c", "c"], ["t", "t"], ["p", "p"], ["ng", "ng"], ["nh", "ng"], ["n", "n"], ["m", "m"]];
const VI_TONES: Readonly<Record<string, string>> = { "̀": "huyền", "́": "sắc", "̉": "hỏi", "̃": "ngã", "̣": "nặng" };
const CODA_LABEL: Readonly<Record<string, string>> = { c: "-c, -ch", t: "-t", p: "-p", ng: "-ng, -nh", n: "-n", m: "-m" };

export function viParts(syllable: string): { onset: string; coda: string; tone: string } {
  let tone = "ngang";
  let letters = "";
  for (const ch of syllable.toLowerCase().normalize("NFD")) {
    if (VI_TONES[ch] !== undefined) tone = VI_TONES[ch];
    else letters += ch;
  }
  letters = letters.normalize("NFC");
  return { onset: VI_ONSETS.find((o) => letters.startsWith(o)) ?? "", coda: VI_CODAS.find(([c]) => letters.endsWith(c))?.[1] ?? "", tone };
}

/** Up to three wrong readings that differ from the right one only in the part the rule speaks of. */
function wrongReadings(part: BridgeRule["part"], to: string, right: ReadonlySet<string>): string[] {
  const out: string[] = [];
  const h = hangulParts(to);
  if (h !== null) {
    const make = (initial: string, final: string) => String.fromCodePoint((to.codePointAt(0)! - 0xac00) - HANGUL_INITIALS.indexOf(h.initial) * 588 - HANGUL_FINALS.indexOf(h.final) + 0xac00 + HANGUL_INITIALS.indexOf(initial) * 588 + HANGUL_FINALS.indexOf(final));
    if (part === "final") for (const f of ["ㄱ", "ㄴ", "ㄹ", "ㅁ", "ㅂ", "ㅇ"]) if (f !== h.final) out.push(make(h.initial, f));
    if (part === "initial") for (const i of ["ㄱ", "ㅇ", "ㅂ", "ㅎ", "ㅈ", "ㅁ", "ㄷ"]) if (i !== h.initial) out.push(make(i, h.final));
  } else if (part === "tone") {
    const plain = to.normalize("NFD").replace(/[\u0304\u0301\u030c\u0300]/gu, "");
    const at = [...to.normalize("NFD")].findIndex((c) => PINYIN_TONES[c] !== undefined);
    for (const mark of Object.keys(PINYIN_TONES)) out.push((plain.slice(0, at) + mark + plain.slice(at)).normalize("NFC"));
  } else if (/[ぁ-ん]$/u.test(to)) {
    const stem = to.slice(0, -1);
    for (const end of ["く", "つ", "ん", "う"]) out.push(stem + end);
  }
  return out.filter((w) => w !== to && !right.has(w)).slice(0, 3);
}

const HANGUL_INITIALS = [..."ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"];
const HANGUL_FINALS = ["", ..."ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ"];
function hangulParts(syllable: string): { initial: string; final: string } | null {
  const code = syllable.codePointAt(0)! - 0xac00;
  if ([...syllable].length !== 1 || code < 0 || code > 11171) return null;
  return { initial: HANGUL_INITIALS[Math.floor(code / 588)]!, final: HANGUL_FINALS[code % 28]! };
}

/** The ending of an on'yomi that answers a Hán-Việt final: く・き, つ・ち, ん, or a long vowel. */
function onEnding(on: string): string {
  if (/[くき]$/u.test(on)) return "く, き";
  if (/[つち]$/u.test(on)) return "つ, ち";
  if (/ん$/u.test(on)) return "ん";
  return /[うい]$/u.test(on) && [...on].length > 1 ? "う, い" : "";
}

/** The on'yomi each character of a kana chain is read with (undoing rendaku and the small っ), or null. */
export function onChain(chars: readonly string[], kana: string, unihan: UnihanReadings): string[] | null {
  const voiced = (s: string) => s.normalize("NFD").replace(/[゙゚]/gu, "").normalize("NFC");
  const walk = (i: number, at: number): string[] | null => {
    if (i === chars.length) return at === kana.length ? [] : null;
    for (const on of [...onReadings(chars[i]!, unihan)].sort((a, b) => b.length - a.length)) {
      const heard = kana.slice(at, at + on.length);
      const plain = heard === on || (i > 0 && heard.length > 0 && voiced(heard[0]!) + heard.slice(1) === voiced(on[0]!) + on.slice(1));
      const small = i < chars.length - 1 && /[くきちつ]$/u.test(on) && heard === `${on.slice(0, -1)}っ`;
      if (!plain && !small) continue;
      const rest = walk(i + 1, at + on.length);
      if (rest !== null) return [on, ...rest];
    }
    return null;
  };
  return walk(0, 0);
}

const PINYIN_TONES: Readonly<Record<string, string>> = { "̄": "1", "́": "2", "̌": "3", "̀": "4" };
function pinyinTone(syllable: string): string {
  for (const ch of syllable.normalize("NFD")) if (PINYIN_TONES[ch] !== undefined) return PINYIN_TONES[ch];
  return "";
}

function hanObservations(file: BridgeFile, lexemes: readonly BridgeLexeme[], unihan: UnihanReadings): Observation[] {
  const byId = new Map(lexemes.map((l) => [l.id, l]));
  const seen = new Set<string>();
  const out: Observation[] = [];
  for (const e of file.entries as HanEntry[]) {
    const lexeme = byId.get(e.id);
    if (e.chars === undefined || e.reading === undefined || lexeme === undefined) continue;
    const chars = [...e.chars];
    const hv = e.reading.split(" ");
    let target: (string | undefined)[] | null = null;
    if (file.language === "ko") target = [...lexeme.surface].slice(0, chars.length);
    else if (file.language === "zh") target = lexeme.reading?.pinyin?.split(/[\s'’]+/u) ?? null;
    else if (lexeme.surface === e.chars && lexeme.reading?.kana !== undefined) target = onChain(chars, lexeme.reading.kana, unihan);
    if (target === null || target.length !== chars.length || hv.length !== chars.length) continue;
    chars.forEach((char, i) => {
      const to = target[i]!;
      const key = `${char} ${hv[i]!.toLowerCase()} ${to}`;
      if (seen.has(key)) return;
      seen.add(key);
      const v = viParts(hv[i]!);
      const features: Feature[] = [];
      if (file.language === "ko") {
        const h = hangulParts(to);
        // Only a syllable that is the character's own Korean reading: 잘 of 잘 부탁합니다 is not 付.
        if (h === null || !hangulReadings(char, unihan).some((r) => r === to || (i === 0 && initialSoundLaw(r) === to))) return;
        if (v.coda !== "") features.push({ part: "final", from: CODA_LABEL[v.coda]!, to: h.final });
        if (v.onset !== "") features.push({ part: "initial", from: `${v.onset}-`, to: h.initial });
      } else if (file.language === "ja") {
        if (v.coda !== "") features.push({ part: "final", from: CODA_LABEL[v.coda]!, to: onEnding(to) });
      } else {
        // -c, -ch, -t, -p are gone in Mandarin and those syllables scattered over all four tones: no rule for them.
        const tone = pinyinTone(to);
        if (tone !== "" && !["c", "t", "p"].includes(v.coda)) features.push({ part: "tone", from: v.tone, to: tone });
      }
      const right = new Set(file.language === "ko" ? hangulReadings(char, unihan) : file.language === "ja" ? onReadings(char, unihan) : []);
      const shown = file.language === "ko" ? [...lexeme.surface].map((c, j) => (j === i ? "□" : c)).join("") : lexeme.surface;
      out.push({ case: { id: e.id, from: hv[i]!.toLowerCase(), to, char, shown }, features: features.map((f) => ({ ...f, wrong: wrongReadings(f.part, to, right) })) });
    });
  }
  return out;
}

/** English endings worth a rule, longest first; the other side is whatever ending the course words show. */
const ENGLISH_ENDINGS = ["tion", "sion", "ment", "ance", "ence", "able", "ible", "ture", "ical", "ity", "ous", "ory", "ary", "ist", "ism", "ant", "ent", "ive", "ic", "al", "or", "er", "ct", "y", "e"];
const TARGET_ENDINGS: Readonly<Record<string, readonly string[]>> = {
  de: ["tion", "sion", "ment", "anz", "enz", "abel", "ibel", "tur", "isch", "tät", "ös", "ar", "är", "ist", "ismus", "ant", "ent", "iv", "ik", "al", "or", "er", "kt", "ie", "e", "en"],
  es: ["ción", "sión", "mento", "ancia", "encia", "able", "ible", "tura", "ico", "ica", "dad", "oso", "orio", "ario", "ista", "ismo", "ante", "ente", "ivo", "al", "or", "ero", "cto", "ia", "ía", "o", "a", "e", "ar"],
  fr: ["tion", "sion", "ment", "ance", "ence", "able", "ible", "ture", "ique", "té", "eux", "oire", "aire", "iste", "isme", "ant", "ent", "if", "al", "eur", "ier", "er", "ie", "e"],
  it: ["zione", "sione", "mento", "anza", "enza", "abile", "ibile", "tura", "ico", "ica", "tà", "oso", "orio", "ario", "ista", "ismo", "ante", "ente", "ivo", "ale", "ore", "iere", "tto", "ia", "o", "a", "e", "are"],
  pt: ["ção", "são", "mento", "ância", "ência", "ável", "ível", "tura", "ico", "ica", "dade", "oso", "ório", "ário", "ista", "ismo", "ante", "ente", "ivo", "al", "or", "eiro", "to", "ia", "o", "a", "e", "ar"],
};

function englishObservations(file: BridgeFile, lexemes: readonly BridgeLexeme[], english: ReadonlyMap<string, string>): Observation[] {
  const byId = new Map(lexemes.map((l) => [l.id, l]));
  const endings = TARGET_ENDINGS[file.language] ?? [];
  const lastWord = (s: string) => s.toLowerCase().normalize("NFC").split(/[\s'’]+/u).pop()!;
  return (file.entries as EnglishEntry[]).flatMap((e) => {
    const from = english.get(e.enId);
    const to = byId.get(e.id)?.surface;
    if (from === undefined || to === undefined || e.match === "false") return [];
    const ending = ENGLISH_ENDINGS.find((x) => x.length > 1 && lastWord(from).endsWith(x) && lastWord(from).length > x.length + 1);
    if (ending === undefined) return [];
    const target = [...endings].sort((a, b) => b.length - a.length).find((x) => lastWord(to).endsWith(x)) ?? "";
    return [{ case: { id: e.id, from, to }, features: [{ part: "ending" as const, from: `-${ending}`, to: target === "" ? "" : `-${target}` }] }];
  });
}

export function bridgeRules(file: BridgeFile, lexemes: readonly BridgeLexeme[], english: ReadonlyMap<string, string>, unihan: UnihanReadings): BridgeRule[] {
  return rulesFrom(file.from === "vi" ? hanObservations(file, lexemes, unihan) : englishObservations(file, lexemes, english));
}
