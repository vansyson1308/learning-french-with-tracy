/**
 * P5c: the words of a text the learner brought. `createTextReader` splits a sentence into tokens that join back to the
 * sentence exactly, and says for each word which entries of the course lexicon it can be. A form of two entries
 * ("río": the river, or reír) carries both; choosing is the learner's. A word that is no entry stays "outside" with a
 * suggested dictionary form, never forced onto a similar entry.
 *
 * Latin and Korean text is split at spaces, elisions and hyphens; Japanese and Chinese by maximal match over the
 * lexicon (the story segmenter), with Intl.Segmenter only for the stretches no entry covers.
 */
import { keyDictionary, lookaheadMatch } from "../languages/cjk";
import { AFTER_NOUN, isKoreanAuxiliary, KOREAN_NOUN_OR_PREDICATE, koreanUnit } from "../languages/ko-reading";
import type { LanguageRules } from "../languages/types";
import type { LexemeMeta } from "../learning/lexicon-index";

import { UNREADABLE } from "./decode";
import type { LanguageForms } from "./forms";

export type TextToken = {
  text: string;
  /** word: in the lexicon · own: a word the learner added · outside: a word we have no entry for · function: a small
   * word the lexicon leaves out · text: spaces, punctuation, numbers. */
  kind: "word" | "own" | "outside" | "function" | "text";
  /** word, own: every entry this form can belong to. */
  ids?: readonly string[];
  /** word: the place in the sentence speaks for another word that we do not have; the ids stay possible. */
  unsure?: true;
  /** outside: the form as a dictionary would list it, as far as the spelling tells. */
  key?: string;
};

export type Segmenter = { segment(input: string): Iterable<{ segment: string }> };

export type TextReader = { tokenize(sentence: string): TextToken[]; nounsCapitalised: boolean };

export type OwnWordForms = { id: string; keys: readonly string[] };

export type Script = "latin" | "japanese" | "han" | "hangul";

export const tokenKey = (text: string) => text.normalize("NFC").toLowerCase().replace(/’/g, "'");

const LETTER = /\p{L}/u;
const HAN_ONLY = /^\p{Script=Han}+$/u;
/** A run of letters with its inner apostrophes and hyphens: l'homme, don't, allez-vous. */
const LATIN_UNIT = /[\p{L}\ufffd][\p{L}\p{M}\ufffd]*(?:['’‑-][\p{L}\p{M}\ufffd]+)*['’]?/gu;
const HANGUL_UNIT = /[\p{L}\p{M}\ufffd]+/gu;
const INFLECTING = new Set(["noun", "adjective", "determiner", "pronoun", "numeral"]);
/** Particles whose removal is safe on a word we do not know; 이 and 가 end too many nouns (고양이). */
const SAFE_PARTICLE = /^([가-힣]{2,}?)(?:에서는|에게서|에서|에게|한테|으로|까지|부터|하고|은|는|을|를|에|의)$/;
/** A shorter kana reading would match inside other words; it counts only for a whole stretch nothing else covers. */
const MIN_KANA_READING = 3;

type Index = {
  /** Dictionary forms → ids. */
  heads: Map<string, string[]>;
  /** Inflected forms → ids. */
  inflected: Map<string, string[]>;
  pos: Map<string, string>;
  functionWords: ReadonlySet<string>;
  /** Kana readings shorter than MIN_KANA_READING. */
  shortReadings: Map<string, string[]>;
  own: ReadonlyMap<string, string>;
};

function push(map: Map<string, string[]>, key: string, id: string): void {
  if (key.length === 0) return;
  const list = map.get(key);
  if (list === undefined) map.set(key, [id]);
  else if (!list.includes(id)) list.push(id);
}

function buildIndex(lexemes: readonly LexemeMeta[], forms: LanguageForms, script: Script, ownWords: readonly OwnWordForms[]): Index {
  const heads = new Map<string, string[]>();
  const inflected = new Map<string, string[]>();
  const shortReadings = new Map<string, string[]>();
  const pos = new Map<string, string>();
  const unspaced = script === "japanese" || script === "han";
  const norm = (form: string) => (unspaced ? tokenKey(form).replace(/\s+/g, "") : tokenKey(form).replace(/\s+/g, " ").trim());
  for (const l of lexemes) {
    pos.set(l.id, l.pos);
    for (const form of [l.lookupForm, l.lemma, l.traditional, ...(l.regionalVariants ?? []).map((v) => v.surface)]) if (form !== undefined) push(heads, norm(form), l.id);
    const kana = l.reading?.kana;
    // One syllable alone says nothing.
    if (kana !== undefined && [...kana].length > 1) push([...kana].length >= MIN_KANA_READING ? inflected : shortReadings, norm(kana), l.id);
    for (const form of forms.forms[l.id]?.split(" ") ?? []) push(inflected, form, l.id);
  }
  const own = new Map<string, string>();
  for (const w of ownWords) for (const key of w.keys) own.set(norm(key), w.id);
  return { heads, inflected, pos, functionWords: new Set(forms.functionWords), shortReadings, own };
}

/**
 * What one written form is: a dictionary form and an inflected form of another entry both count. A word the learner
 * added comes after the course's own, so that it never hides one of them.
 */
function lookUp(key: string, index: Index): Omit<TextToken, "text"> | null {
  const head = index.heads.get(key);
  // An article or clitic that is also an inflected form of some entry is still the article ("la", "des").
  if (head === undefined && index.functionWords.has(key)) return { kind: "function" };
  const ids = [...new Set([...(head ?? []), ...(index.inflected.get(key) ?? [])])];
  if (ids.length > 0) return { kind: "word", ids };
  const own = index.own.get(key);
  return own === undefined ? null : { kind: "own", ids: [own] };
}

const SPACE = /^\s+$/;

/** A sentence cut by `unit`, with everything between the units as text. */
function cut(sentence: string, unit: RegExp): { text: string; unit: boolean }[] {
  const out: { text: string; unit: boolean }[] = [];
  let at = 0;
  for (const m of sentence.matchAll(unit)) {
    if (m.index > at) out.push({ text: sentence.slice(at, m.index), unit: false });
    out.push({ text: m[0], unit: true });
    at = m.index + m[0].length;
  }
  if (at < sentence.length) out.push({ text: sentence.slice(at), unit: false });
  return out;
}

/** Lexicon entries of several words ("buenos días"), by their first word, longest first. */
function phrasesOf(index: Index): Map<string, { units: string[]; ids: string[] }[]> {
  const out = new Map<string, { units: string[]; ids: string[] }[]>();
  for (const [form, ids] of index.heads) {
    const units = form.split(" ");
    if (units.length < 2 || units.some((u) => !LETTER.test(u))) continue;
    out.set(units[0]!, [...(out.get(units[0]!) ?? []), { units: units.map((u) => u.replace(/[^\p{L}\p{M}'-]+$/u, "")), ids }]);
  }
  for (const list of out.values()) list.sort((a, b) => b.units.length - a.units.length);
  return out;
}

function spacedReader(index: Index, unitPattern: RegExp, resolve: (unit: string, sentenceStart: boolean) => TextToken[]): (sentence: string) => TextToken[] {
  const phrases = phrasesOf(index);
  return (sentence) => {
    const parts = cut(sentence, unitPattern);
    const out: TextToken[] = [];
    let start = true;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i]!;
      // A word with an unreadable character is no word we could name.
      if (!part.unit || part.text.includes(UNREADABLE)) {
        out.push({ text: part.text, kind: "text" });
        continue;
      }
      const phrase = phrases.get(tokenKey(part.text))?.find(({ units }) =>
        units.every((u, k) => {
          const p = parts[i + 2 * k];
          return p !== undefined && p.unit && tokenKey(p.text) === u && (k === 0 || SPACE.test(parts[i + 2 * k - 1]!.text));
        })
      );
      if (phrase !== undefined) {
        const last = i + 2 * (phrase.units.length - 1);
        out.push({ text: parts.slice(i, last + 1).map((p) => p.text).join(""), kind: "word", ids: phrase.ids });
        i = last;
      } else out.push(...resolve(part.text, start));
      start = false;
    }
    return out;
  };
}

/**
 * "un bus" is no form of boire: a verb form right after a word that stands before nouns is a noun we do not have.
 * Where the verb is still possible ("il la mange") it stays, marked as unsure. The infinitive can be a noun itself.
 */
function besideDeterminer(tokens: TextToken[], index: Index, before: NonNullable<LanguageRules["beforeNoun"]>): TextToken[] {
  let previous: TextToken | null = null;
  let earlier: TextToken | null = null;
  const onlyVerb = (t: TextToken | null) => t?.kind === "word" && t.ids!.every((id) => index.pos.get(id) === "verb");
  return tokens.map((t) => {
    if (t.kind === "text") {
      if (!SPACE.test(t.text)) previous = earlier = null;
      return t;
    }
    const word = previous === null ? "" : tokenKey(previous.text);
    let out = t;
    const key = tokenKey(t.text);
    if (onlyVerb(t) && !index.heads.has(key)) {
      // An object pronoun stands before its verb, never between two of them: "cierra la compra".
      const clear = before.clear.includes(word) || (before.unclear.includes(word) && before.clear.length > 0 && onlyVerb(earlier));
      const own = clear || before.unclear.includes(word) ? index.own.get(key) : undefined;
      if (own !== undefined) out = { text: t.text, kind: "own", ids: [own] };
      else if (clear) out = { text: t.text, kind: "outside", key };
      // "l'a", "les ai": two letters are the auxiliary.
      else if (before.unclear.includes(word) && key.length > 2) out = { ...t, unsure: true };
    } else if (t.kind === "word" && t.ids!.length > 1 && before.clear.includes(word)) {
      // "al río" is the river, not a form of reír.
      const nominal = t.ids!.filter((id) => index.pos.get(id) !== "verb");
      if (nominal.length > 0) out = { ...t, ids: nominal };
    }
    earlier = previous;
    previous = out;
    return out;
  });
}

const isCapital = (text: string) => /^\p{Lu}/u.test(text);

function latinResolver(index: Index, rules: LanguageRules, endings: readonly (readonly [RegExp, string])[]) {
  const byEnding = (key: string, fits: (id: string, head: string) => boolean): Omit<TextToken, "text"> | null => {
    // The longest word wins: "Reisen" is Reise + n, not Reis + en.
    let best: { head: string; ids: string[] } | null = null;
    for (const [re, to] of endings) {
      if (!re.test(key)) continue;
      const head = key.replace(re, to);
      if (best !== null && head.length <= best.head.length) continue;
      const ids = (index.heads.get(head) ?? []).filter((id) => INFLECTING.has(index.pos.get(id) ?? "") && fits(id, head));
      if (ids.length > 0) best = { head, ids };
    }
    return best === null ? null : { kind: "word", ids: best.ids };
  };
  const whole = (key: string): Omit<TextToken, "text"> | null => {
    const direct = lookUp(key, index);
    if (direct === null) return byEnding(key, () => true);
    // A verb form can hide a noun or adjective that only adds an ending: "Reisen" (reisen, die Reise), "meine".
    if (direct.kind !== "word" || direct.ids!.some((id) => index.pos.get(id) !== "verb")) return direct;
    const more = byEnding(key, (id, head) => key.startsWith(head) || index.pos.get(id) !== "noun");
    return more === null ? direct : { kind: "word", ids: [...new Set([...direct.ids!, ...more.ids!])] };
  };
  /** German writes nouns with a capital, so inside a sentence the case tells "Essen" from "essen". */
  const byCase = (found: Omit<TextToken, "text">, text: string, start: boolean): Omit<TextToken, "text"> => {
    if (rules.nounsCapitalised !== true || start || found.ids === undefined || found.ids.length < 2) return found;
    const fitting = found.ids.filter((id) => (index.pos.get(id) === "noun") === isCapital(text));
    return fitting.length > 0 ? { ...found, ids: fitting } : found;
  };
  /** A verb form with a capital inside a sentence is a noun we do not have ("die Suche"), or opens a quotation. */
  const nominal = (found: Omit<TextToken, "text">, text: string, start: boolean): Omit<TextToken, "text"> =>
    rules.nounsCapitalised === true && !start && /^\p{Lu}(?!\p{Lu})/u.test(text) && found.kind === "word" && !index.heads.has(tokenKey(text)) && found.ids!.every((id) => index.pos.get(id) === "verb")
      ? { ...found, unsure: true }
      : found;
  const resolve = (text: string, start: boolean): TextToken[] => {
    const key = tokenKey(text);
    const found = whole(key);
    if (found !== null) return [{ text, ...nominal(byCase(found, text, start), text, start) }];
    const base = rules.contractionBase?.(key);
    if (base !== undefined) return [{ text, ...(whole(base) ?? { kind: "outside" as const, key: base }) }];
    const quote = key.indexOf("'");
    if (quote === key.length - 1) {
      // "dogs'" or a closing quotation mark; an elided word alone ("l'") is a function word.
      const inner = whole(key.slice(0, -1));
      if (inner !== null || key.length > 4) return [...resolve(text.slice(0, -1), start), { text: text.slice(-1), kind: "text" }];
      return [{ text, kind: "function" }];
    }
    if (quote > 0) {
      const left = text.slice(0, quote + 1);
      const clitic = whole(tokenKey(left)) ?? { kind: "function" as const };
      return [{ text: left, ...clitic }, ...resolve(text.slice(quote + 1), false)];
    }
    const pieces = text.split(/([‑-])/);
    if (pieces.length > 1) {
      const resolved = pieces.map((p) => (/^[‑-]$/.test(p) || p === "" ? null : whole(tokenKey(p))));
      if (resolved.some((r) => r !== null)) {
        return pieces.flatMap((p, i): TextToken[] => (p === "" ? [] : i % 2 === 1 ? [{ text: p, kind: "text" }] : [{ text: p, ...(resolved[i] ?? { kind: "outside" as const, key: tokenKey(p) }) }]));
      }
    }
    return [{ text, kind: "outside", key }];
  };
  return resolve;
}

function koreanResolver(index: Index, stems: Record<string, string>) {
  const nouns = new Map<string, string[]>();
  const pronouns = new Set<string>();
  /** Particles have entries of their own, but written alone 하고 is a form of 하다. */
  const particles = new Set<string>();
  for (const [form, ids] of index.heads) {
    const nominal = ids.filter((id) => !["verb", "adjective", "expression", "interjection", "other", "conjunction"].includes(index.pos.get(id) ?? ""));
    // Counters (시, 층, 살) take particles too; the particles themselves are no nouns.
    if (!AFTER_NOUN.test(form)) nominal.push(...ids.filter((id) => index.pos.get(id) === "other"));
    else if (ids.every((id) => index.pos.get(id) === "other")) particles.add(form);
    if (nominal.length > 0 && !form.includes(" ")) nouns.set(form, nominal);
    if (ids.some((id) => index.pos.get(id) === "pronoun")) pronouns.add(form);
  }
  const words = { nouns, pronouns, predicates: Object.entries(stems).filter(([id]) => index.pos.has(id)) };
  const cache = new Map<string, Omit<TextToken, "text">>();
  return (text: string): TextToken[] => {
    const key = tokenKey(text);
    let found = cache.get(key);
    if (found === undefined) {
      const direct = lookUp(key, index);
      const either = direct?.kind === "word" && KOREAN_NOUN_OR_PREDICATE.has(key);
      const ids = direct === null || either || particles.has(key) ? koreanUnit(key, words) : [];
      const bare = SAFE_PARTICLE.exec(key)?.[1] ?? key;
      const own = index.own.get(bare);
      if (direct !== null && (ids.length === 0 || direct.kind !== "word")) found = direct;
      else if (ids.length > 0) found = { kind: "word", ids: either ? [...new Set([...direct.ids!, ...ids])] : ids };
      else if (own !== undefined) found = { kind: "own", ids: [own] };
      else if (isKoreanAuxiliary(key)) found = { kind: "function" };
      else found = { kind: "outside", key: bare };
      cache.set(key, found);
    }
    return [{ text, ...found }];
  };
}

const CONTENT = new Set(["noun", "verb", "adjective"]);

function unspacedReader(index: Index, segmenter: Segmenter | null, unlisted: ReadonlySet<string>): (sentence: string) => TextToken[] {
  const dict = keyDictionary([...index.heads.keys(), ...index.inflected.keys(), ...index.functionWords, ...index.own.keys(), ...unlisted]);
  const outside = (text: string): TextToken => ({ text, kind: "outside", key: tokenKey(text) });
  const words = (text: string): string[] => (segmenter === null ? [text] : [...segmenter.segment(text)].map((s) => s.segment));

  /** Stretches no entry covers: one word per script run, cut further where the device knows the words. */
  const uncovered = (text: string): TextToken[] =>
    (text.match(/\p{Script=Han}+|\p{Script=Katakana}[\p{Script=Katakana}ー]*|\p{Script=Hiragana}[\p{Script=Hiragana}ー]*|[^\p{Script=Han}\p{Script=Katakana}\p{Script=Hiragana}]+/gu) ?? [text])
      .flatMap((run) => (run.length > 2 ? words(run) : [run]))
      .map((w) => (index.shortReadings.has(w) ? { text: w, kind: "word" as const, ids: index.shortReadings.get(w)! } : LETTER.test(w) ? outside(w) : { text: w, kind: "text" as const }));

  /**
   * 花生 is a peanut, not a flower and a birth: a word the device knows, of single Han characters that each are a
   * content word of the lexicon or none at all, is one word outside the lexicon.
   */
  const compounds = (tokens: TextToken[]): TextToken[] => {
    if (segmenter === null) return tokens;
    const single = (t: TextToken) =>
      HAN_ONLY.test(t.text) && (t.kind === "outside" || (t.kind === "word" && [...t.text].length === 1 && t.ids!.every((id) => CONTENT.has(index.pos.get(id) ?? ""))));
    const out: TextToken[] = [];
    let i = 0;
    while (i < tokens.length) {
      let j = i;
      while (j < tokens.length && single(tokens[j]!)) j++;
      if (j - i < 2) {
        out.push(tokens[i]!);
        i += 1;
        continue;
      }
      let k = i;
      for (const w of words(tokens.slice(i, j).map((t) => t.text).join(""))) {
        const from = k;
        let covered = 0;
        while (k < j && covered < w.length) covered += tokens[k++]!.text.length;
        // The device cuts inside one of our tokens: keep ours.
        if (covered !== w.length) return tokens;
        // 看书 is a verb and its object, two words of the lexicon; 花生 is neither of its characters.
        const verbFirst = tokens[from]!.ids !== undefined && tokens[from]!.ids!.every((id) => index.pos.get(id) === "verb") && tokens.slice(from, k).every((t) => t.kind === "word");
        if (k - from === 1 || verbFirst) out.push(...tokens.slice(from, k));
        else out.push(outside(w));
      }
      i = j;
    }
    return out;
  };

  return (sentence) => {
    const out: TextToken[] = [];
    let open = "";
    const flush = () => {
      if (open !== "") out.push(...uncovered(open));
      open = "";
    };
    for (const chunk of sentence.split(/(\s+)/u)) {
      if (chunk === "") continue;
      if (SPACE.test(chunk)) {
        flush();
        out.push({ text: chunk, kind: "text" });
        continue;
      }
      // Keys are lower case; a letter whose lower case has another length would shift the cut, so such text stays as it is.
      const lower = chunk.toLowerCase();
      const pieces = lookaheadMatch(lower.length === chunk.length ? lower : chunk, dict);
      let at = 0;
      for (const piece of pieces) {
        const text = chunk.slice(at, (at += piece.length));
        const found = LETTER.test(text) ? lookUp(tokenKey(text), index) : null;
        if (found !== null) {
          flush();
          out.push({ text, ...found });
        } else if (unlisted.has(text)) {
          flush();
          out.push(outside(text));
        } else if (LETTER.test(text) || (open !== "" && text === "ー")) open += text;
        else {
          flush();
          out.push({ text, kind: "text" });
        }
      }
    }
    flush();
    return compounds(out);
  };
}

/** The device's word splitter, where it has one. */
export function deviceSegmenter(locale: string): Segmenter | null {
  const Ctor = (Intl as unknown as { Segmenter?: new (locale: string, options: { granularity: "word" }) => Segmenter }).Segmenter;
  if (typeof Ctor !== "function") return null;
  try {
    return new Ctor(locale, { granularity: "word" });
  } catch {
    return null;
  }
}

/** Neighbouring text tokens as one, so a sentence stays a short list. */
function merged(tokens: TextToken[]): TextToken[] {
  const out: TextToken[] = [];
  for (const t of tokens) {
    const last = out[out.length - 1];
    if (t.kind === "text" && last?.kind === "text") out[out.length - 1] = { text: last.text + t.text, kind: "text" };
    else out.push(t);
  }
  return out;
}

export function createTextReader(args: {
  script: Script;
  rules: LanguageRules;
  lexemes: readonly LexemeMeta[];
  forms: LanguageForms;
  ownWords?: readonly OwnWordForms[];
  segmenter?: Segmenter | null;
}): TextReader {
  const { script, rules, forms } = args;
  const index = buildIndex(args.lexemes, forms, script, args.ownWords ?? []);
  let tokenize: (sentence: string) => TextToken[];
  if (script === "latin") {
    const endings = (forms.endings ?? []).map(([re, to]) => [new RegExp(re, "u"), to] as const);
    const read = spacedReader(index, LATIN_UNIT, latinResolver(index, rules, endings));
    const before = rules.beforeNoun;
    tokenize = before === undefined ? read : (sentence) => besideDeterminer(read(sentence), index, before);
  } else if (script === "hangul") {
    tokenize = spacedReader(index, HANGUL_UNIT, koreanResolver(index, forms.stems ?? {}));
  } else {
    tokenize = unspacedReader(index, args.segmenter ?? null, new Set(rules.unlistedWords));
  }
  return { tokenize: (sentence) => merged(tokenize(sentence)), nounsCapitalised: rules.nounsCapitalised === true };
}

/** A course without compiled forms (none ships, but a new language may start so): dictionary forms only. */
export const NO_FORMS: LanguageForms = { version: 1, language: "", functionWords: [], forms: {} };
