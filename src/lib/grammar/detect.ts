/**
 * P5e: which grammar rule a WRONG answer breaks. Deterministic and pure: no model, no network, no similarity score.
 *
 * A detector is one authored correction, `pair: "<wrong>><right>"` with an optional context before and after. A rule is
 * named only when undoing exactly that correction turns the learner's answer into an accepted key: everything outside the
 * corrected words must already be equal. An answer with two mistakes has tags only when both are named; an answer further
 * from every key has none. So a missing tag is common and a wrong one is rare, which is the order we want: the
 * worst error here is to tell a learner that a right form breaks a rule.
 *
 * Verdicts are given before this runs and never read it (src/lib/__tests__/grammar-imports.test.ts).
 *
 * Text is compared in a folded form. `word` (scripts with spaces): the course's lenient form, so accents and capitals never
 * decide. `char` (ja, zh, ko): the strict form without spaces, so patterns are written as the words are written.
 */
import type { LanguageRules } from "../languages/types";

export type RuleDetector = {
  /** Regular expression over "wrong>right" (either side may be empty; \1 may link the two sides). */
  pair: string;
  /** What must stand directly before / after, in the folded answer. "^" and "$" are the sentence edges. */
  before?: string;
  after?: string;
  /**
   * `word` only: the detector is silent when a word that just one of the two texts has matches this, read with its accents
   * ("hablé" beside "hablo" is another tense, not another person).
   */
  silentOn?: string;
};

export type RuleSetSource = {
  unit: "word" | "char";
  /** `{name}` in a detector stands for one of these words. */
  classes: Record<string, readonly string[]>;
  rules: readonly { id: string; detect: readonly RuleDetector[] }[];
};

/** `reach`: the most units the two sides can have together (a pattern of words has one more than its spaces per side). */
type CompiledDetector = { ruleId: string; pair: RegExp; reach: number; before?: RegExp; after?: RegExp; silentOn?: RegExp };
/** `known` remembers which detectors read a "wrong>right" text (the same few recur when a whole course is checked). */
export type RuleSet = {
  unit: "word" | "char";
  detectors: readonly CompiledDetector[];
  known: Map<string, readonly CompiledDetector[]>;
  /** `char` only: every character a detector can add or take away. Null when a pattern has an open end. */
  alphabet: ReadonlySet<string> | null;
};

export type RuleTag = { ruleId: string; wrong: string; right: string };
/** `key`: the accepted answer the tag was read from. */
export type AnswerTag = RuleTag & { key: string };

/** Longest corrected stretch (order rules move several words). */
const MAX_SPAN = { word: 7, char: 14 } as const;
const MAX_KEYS = 12;
const HANGUL_BASE = 0xac00;
const HANGUL_LAST = 0xd7a3;

/** Hangul syllables without / with a final consonant: the shape of 은/는, 이/가, 을/를 depends on it. */
function hangulClass(closed: boolean): string {
  let out = "";
  for (let c = HANGUL_BASE; c <= HANGUL_LAST; c += 28) out += closed ? `${String.fromCharCode(c + 1)}-${String.fromCharCode(c + 27)}` : String.fromCharCode(c);
  return `[${out}]`;
}
const BUILTIN: Record<string, () => string> = {
  "hangul-open": () => hangulClass(false),
  "hangul-closed": () => hangulClass(true),
};

const escape = (word: string) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function compileRuleSet(source: RuleSetSource): RuleSet {
  const expanded = new Map<string, string>();
  const classOf = (name: string): string => {
    const known = expanded.get(name);
    if (known !== undefined) return known;
    const words = source.classes[name];
    const text = words !== undefined ? `(?:${[...words].sort((a, b) => b.length - a.length).map(escape).join("|")})` : BUILTIN[name]?.();
    if (text === undefined) throw new Error(`grammar: unknown word class {${name}}`);
    expanded.set(name, text);
    return text;
  };
  const expand = (pattern: string) => pattern.replace(/\{([a-z][a-z0-9-]*)\}/g, (_m, name: string) => classOf(name));
  const word = source.unit === "word";
  const detectors = source.rules.flatMap((rule) =>
    rule.detect.map((d): CompiledDetector => ({
      ruleId: rule.id,
      pair: new RegExp(`^(?:${expand(d.pair)})$`, "u"),
      reach: word && !/\.|\\s|\\S/.test(d.pair) ? (d.pair.match(/ /g)?.length ?? 0) + 2 : Infinity,
      ...(d.before === undefined ? {} : { before: new RegExp(`${word ? "(?:^|\\s)" : ""}(?:${expand(d.before)})$`, "u") }),
      ...(d.after === undefined ? {} : { after: new RegExp(`^(?:${expand(d.after)})${word ? "(?:\\s|$)" : ""}`, "u") }),
      ...(d.silentOn === undefined ? {} : { silentOn: new RegExp(d.silentOn, "u") }),
    }))
  );
  const alphabet = word ? null : alphabetOf(source.rules.flatMap((r) => r.detect.map((d) => expand(d.pair))));
  return { unit: source.unit, detectors, known: new Map(), alphabet };
}

const WILDCARD = /\\[SwWDpP]|\.|\[\^/;
/** The characters written in the pair patterns. A wildcard adds none: with a backreference it stands on both sides. */
function alphabetOf(pairs: readonly string[]): ReadonlySet<string> | null {
  const out = new Set<string>();
  for (const pair of pairs) {
    if (WILDCARD.test(pair) && !/\\[1-9]/.test(pair)) return null;
    if (/\\d/.test(pair)) for (const digit of "0123456789") out.add(digit);
    for (const c of pair.replace(/\\./g, "")) if (/[\p{L}\p{N}]/u.test(c)) out.add(c);
  }
  return out;
}

/** False when the two texts differ by a character no detector can explain: a quick no for most pairs of sentences. */
function withinReach(set: RuleSet, answer: readonly string[], key: readonly string[]): boolean {
  if (set.alphabet === null) return true;
  const left = [...key];
  for (const c of answer) {
    const at = left.indexOf(c);
    if (at >= 0) left.splice(at, 1);
    else if (!set.alphabet.has(c)) return false;
  }
  return left.every((c) => set.alphabet!.has(c));
}

/** What no detector can change in a text: two texts with a different remainder never give a tag. */
export const fixedPart = (set: RuleSet, units: readonly string[]): string => (set.alphabet === null ? "" : units.filter((u) => !set.alphabet!.has(u)).sort().join(""));

/** The folded units a detector sees. */
export function grammarUnits(text: string, unit: "word" | "char", rules: LanguageRules): string[] {
  if (unit === "char") return [...rules.normalizeStrict(text).replace(/[\s\p{P}]/gu, "")];
  const folded = rules.normalizeLenient(text.replace(/[-\u2010\u2011]/g, " "));
  return folded === "" ? [] : folded.split(" ");
}

/** Commas and stops inside a text, as the number of units before each. The units themselves carry no punctuation. */
export function innerBreaks(text: string, rules: LanguageRules): number[] {
  const all = grammarUnits(text, "word", rules).length;
  const marks = [...text.matchAll(/[,;:.!?\u2026](?=\s)|[\u2013\u2014]/gu)];
  return [...new Set(marks.map((m) => grammarUnits(text.slice(0, m.index), "word", rules).length))].filter((n) => n > 0 && n < all);
}

/** A pause before one of these joins two halves of one sentence ("two cat, and a dog"); folded as the units are. */
const JOINING = new Set("and but or y e o u pero und aber oder denn et ou mais ma mas porem because porque weil car".split(" "));

/**
 * A comma or stop of the learner's own in or beside the words that differ makes another sentence: "Posso, trabalho em
 * casa." is not "Posso trabalhar em casa." with a wrong verb. No rule is named then. A comma changes nothing where the key
 * has one beside the same word, before a joining word, or where only the order differs ("Heute, ich gehe" is wrong with
 * it and without). Scripts without spaces are left out: their rules were read and tried with such sentences before.
 */
function brokenHere(answer: readonly string[], key: readonly string[], own: readonly number[], keyBreaks: readonly number[]): boolean {
  if (own.length === 0) return false;
  const from = commonPrefix(answer, key);
  const to = answer.length - Math.min(commonSuffix(answer, key), Math.min(answer.length, key.length) - from);
  const near = own.filter((b) => b >= from && b <= to && !JOINING.has(answer[b]!) && !keyBreaks.some((k) => key[k - 1] === answer[b - 1] || key[k] === answer[b]));
  return near.length > 0 && [...answer].sort().join(" ") !== [...key].sort().join(" ");
}

function commonPrefix(a: readonly string[], b: readonly string[]): number {
  let n = 0;
  while (n < a.length && n < b.length && a[n] === b[n]) n++;
  return n;
}
function commonSuffix(a: readonly string[], b: readonly string[]): number {
  let n = 0;
  while (n < a.length && n < b.length && a[a.length - 1 - n] === b[b.length - 1 - n]) n++;
  return n;
}

/** The first detector whose correction alone turns `answer` into `key`. */
function oneCorrection(set: RuleSet, answer: readonly string[], key: readonly string[]): RuleTag | null {
  const glue = set.unit === "word" ? " " : "";
  const max = MAX_SPAN[set.unit];
  const prefix = commonPrefix(answer, key);
  const suffix = commonSuffix(answer, key);
  const shorter = Math.min(answer.length, key.length);
  if (Math.max(answer.length, key.length) - prefix - Math.min(suffix, shorter - prefix) > max) return null;
  const hits: { d: CompiledDetector; wrong: string; right: string; size: number }[] = [];
  for (let i = prefix; i >= 0; i--) {
    for (let e = Math.min(suffix, shorter - i); e >= 0; e--) {
      const size = Math.max(answer.length, key.length) - i - e;
      if (size > max) break;
      const wrong = answer.slice(i, answer.length - e).join(glue);
      const right = key.slice(i, key.length - e).join(glue);
      if (wrong === right) continue;
      for (const d of detectorsFor(set, `${wrong}>${right}`, answer.length + key.length - 2 * (i + e))) {
        if (d.before !== undefined && !d.before.test(answer.slice(0, i).join(glue))) continue;
        if (d.after !== undefined && !d.after.test(answer.slice(answer.length - e).join(glue))) continue;
        hits.push({ d, wrong, right, size });
      }
    }
  }
  // Authoring order decides between two rules, then the shortest stretch.
  hits.sort((a, b) => set.detectors.indexOf(a.d) - set.detectors.indexOf(b.d) || a.size - b.size);
  const best = hits[0];
  return best ? { ruleId: best.d.ruleId, wrong: best.wrong, right: best.right } : null;
}

const KNOWN_MAX = 20000;
function detectorsFor(set: RuleSet, pair: string, units: number): readonly CompiledDetector[] {
  const known = set.known.get(pair);
  if (known !== undefined) return known;
  const found = set.detectors.filter((d) => units <= d.reach && d.pair.test(pair));
  if (set.known.size >= KNOWN_MAX) set.known.clear();
  set.known.set(pair, found);
  return found;
}

type Gap = { from: number; to: number; answer: string[] };

/** The stretches in which the answer differs from the key (longest common subsequence), as ranges of the key. */
function gaps(answer: readonly string[], key: readonly string[]): { list: Gap[]; kept: number } {
  const n = answer.length;
  const m = key.length;
  const table = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) table[i]![j] = answer[i] === key[j] ? table[i + 1]![j + 1]! + 1 : Math.max(table[i + 1]![j]!, table[i]![j + 1]!);
  const list: Gap[] = [];
  let open: Gap | null = null;
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && answer[i] === key[j]) {
      open = null;
      i++;
      j++;
      continue;
    }
    if (open === null) {
      open = { from: j, to: j, answer: [] };
      list.push(open);
    }
    if (j >= m || (i < n && table[i + 1]![j]! >= table[i]![j + 1]!)) open.answer.push(answer[i++]!);
    else open.to = ++j;
  }
  return { list, kept: table[0]![0]! };
}

/** The key with one gap filled as the learner filled it. */
const withGap = (key: readonly string[], g: Gap) => [...key.slice(0, g.from), ...g.answer, ...key.slice(g.to)];

/** Two mistakes side by side ("have cat" for "has a cat"): named only when a split explains both halves. */
function neighbours(set: RuleSet, key: readonly string[], gap: Gap): RuleTag[] {
  const right = key.slice(gap.from, gap.to);
  if (gap.answer.length + right.length > MAX_SPAN[set.unit]) return [];
  const head = key.slice(0, gap.from);
  const tail = key.slice(gap.to);
  for (let i = 0; i <= gap.answer.length; i++) {
    for (let j = 0; j <= right.length; j++) {
      if (i + j === 0 || i + j === gap.answer.length + right.length) continue;
      // "I" for "is" is one swap, not a missing word beside an extra one.
      if ((i === 0 && j === right.length) || (i === gap.answer.length && j === 0)) continue;
      const first = oneCorrection(set, [...head, ...gap.answer.slice(0, i), ...right.slice(j), ...tail], key);
      const second = first && oneCorrection(set, [...head, ...right.slice(0, j), ...gap.answer.slice(i), ...tail], key);
      if (first && second && first.ruleId !== second.ruleId) return [first, second];
    }
  }
  return [];
}

/** The rules that explain the way from one folded answer to one folded key (also the compiler's check on right answers). */
export function tagsAgainst(set: RuleSet, answer: readonly string[], key: readonly string[]): RuleTag[] {
  if (!withinReach(set, answer, key)) return [];
  const single = oneCorrection(set, answer, key);
  if (single !== null) return [single];
  const { list, kept } = gaps(answer, key);
  if (list.length === 1 && kept > 0) return neighbours(set, key, list[0]!);
  if (list.length !== 2 || kept * 2 < Math.max(answer.length, key.length)) return [];
  // The same unit gone in one place and extra in the other is a move, not two mistakes.
  const removed = new Set(list.flatMap((g) => key.slice(g.from, g.to)));
  if (list.some((g) => g.answer.some((u) => removed.has(u)))) return [];
  // Both must be explained: a second difference nobody can name may be what makes the first one right.
  const first = oneCorrection(set, withGap(key, list[0]!), key);
  const second = first && oneCorrection(set, withGap(key, list[1]!), key);
  return first && second ? [first, second] : [];
}

export const accentedWords = (text: string): string[] => text.toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? [];

/** The rule set for one pair of texts: without the detectors that an accent in only one of them silences. */
function audible(set: RuleSet, answer: string, key: string): RuleSet {
  if (!set.detectors.some((d) => d.silentOn)) return set;
  const [a, k] = [new Set(accentedWords(answer)), new Set(accentedWords(key))];
  const only = [...[...a].filter((w) => !k.has(w)), ...[...k].filter((w) => !a.has(w))];
  const detectors = set.detectors.filter((d) => !d.silentOn || !only.some((w) => d.silentOn!.test(w)));
  return detectors.length === set.detectors.length ? set : { ...set, detectors, known: new Map() };
}

/**
 * The rules a wrong answer breaks, at most two: read from the first key, the one on screen, when it explains the answer,
 * else from the closest accepted key that does. An answer equal to a key under the folded form has none, whatever the
 * caller says about it.
 */
export function detectRules(set: RuleSet, answer: string, keys: readonly string[], rules: LanguageRules): AnswerTag[] {
  const a = grammarUnits(answer, set.unit, rules);
  if (a.length === 0) return [];
  const folded = keys.map((text) => ({ text, k: grammarUnits(text, set.unit, rules) })).filter(({ k }) => k.length > 0);
  const same = a.join(" ");
  if (folded.some(({ k }) => k.join(" ") === same)) return [];
  const distance = (k: readonly string[]) => {
    const p = commonPrefix(a, k);
    return Math.max(a.length, k.length) - p - Math.min(commonSuffix(a, k), Math.min(a.length, k.length) - p);
  };
  const [shown, ...others] = folded.map((f, i) => ({ ...f, i, d: distance(f.k) }));
  const closest = others.sort((x, y) => x.d - y.d || x.i - y.i).slice(0, MAX_KEYS - 1);
  const own = set.unit === "word" ? innerBreaks(answer, rules) : [];
  for (const { k, text } of shown ? [shown, ...closest] : []) {
    if (own.length > 0 && brokenHere(a, k, own, innerBreaks(text, rules))) continue;
    const tags = tagsAgainst(audible(set, answer, text), a, k);
    if (tags.length > 0) return tags.filter((t, i) => tags.findIndex((o) => o.ruleId === t.ruleId) === i).map((t) => ({ ...t, key: text }));
  }
  return [];
}
