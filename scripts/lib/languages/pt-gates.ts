/**
 * Portuguese course gates (P3d pt), run by content:validate and course-draft validate on every Portuguese course
 * except the inherited basic pack (pt-en stays as it was):
 *
 *  - noun-article: a taught noun comes with the article of its gender (o/a, os/as for a plural-only noun). Months and
 *    Portugal are said without one.
 *  - noun-plural: every taught noun has its plural with article in content/pt/lexicon/noun-plurals.json ("os aviões",
 *    "—" = no plural).
 *  - contraction: de, em, a, por join the article after them, de and em also ele/este/esse/aquele (do, na, ao, pelo,
 *    dele, neste). "em um" stays two words in Brazil.
 *  - article-gender: article (or do/na/um…) + noun agrees with the lexicon's gender; a noun with two genders and "a pé"
 *    decide nothing.
 *  - country-article: no Brasil, do Vietnã, but em Portugal.
 *  - gostar-de: gostar takes de before what one likes.
 *  - nasal-vowels: the nasal-vowel card is followed by ≥ 6 exercises holding at least four pairs (mão/mau, lã/lá).
 *  - scenario-register: each interaction scenario keeps one form of address (você, tu, or o senhor / a senhora).
 */
import { existsSync } from "fs";

import type { PackSource } from "../../../content/schema";
import { readJson, safeResolve } from "../pipeline";

export const PLURALS_PATH = "content/pt/lexicon/noun-plurals.json";
export const NASAL_CONCEPT = "pt:concept:nasal-vowels";
const MIN_CONCEPT_PRACTICE = 6;
const MIN_NASAL_PAIRS = 4;

type Gender = "masculine" | "feminine";
type Lexeme = { id: string; surface: string; legacySurfaces?: string[]; partOfSpeech: string; gender?: string | null };
type Exercise = PackSource["sections"][number]["units"][number]["lessons"][number]["exercises"][number];
export type PortugueseGateData = { lexicon: Lexeme[]; plurals: Record<string, string> | null };

/** Every target-language string of an exercise (prompts, sentences, answers, options, pairs). */
function targetStrings(e: Exercise): string[] {
  const x = e as Record<string, unknown>;
  const out: string[] = [];
  const add = (v: unknown) => {
    if (typeof v === "string") out.push(v);
    else if (Array.isArray(v)) v.forEach(add);
    else if (v && typeof v === "object" && "text" in (v as object)) add((v as { text: unknown }).text);
    else if (v && typeof v === "object" && "target" in (v as object)) add((v as { target: unknown }).target);
  };
  // A word-bank answer is one sentence; a cloze is checked with its answer filled in (audioTarget).
  if (Array.isArray(x.answer)) out.push((x.answer as string[]).join(" "));
  else add(x.answer);
  if (e.type === "wordBank") for (const alt of (x.alternatives as string[][] | undefined) ?? []) out.push(alt.join(" "));
  else add(x.alternatives);
  for (const k of ["audioTarget", "pairs"]) add(x[k]);
  if (e.type !== "fillBlank") add(x.sentence);
  // Options and prompts are Portuguese only in target-facing modes.
  if (x.mode === "nativeToTarget" || x.mode === "listen") add(x.options);
  if (x.mode === "targetToNative" || (e.type === "wordBank" && x.direction === "targetToNative")) add(x.prompt);
  return out;
}

/** Portuguese determiners that show the gender of the noun after them. */
const DETERMINER: Readonly<Record<string, Gender>> = {
  ...Object.fromEntries("o os um uns do dos no nos num ao aos pelo pelos".split(" ").map((w) => [w, "masculine" as const])),
  ...Object.fromEntries("a as uma umas da das na nas numa à às pela pelas".split(" ").map((w) => [w, "feminine" as const])),
};
/** Nouns of two genders (person nouns, o caixa / a caixa) and nouns after the preposition a (a pé, de segunda a sábado). */
const NO_GENDER_EVIDENCE = new Set(["caixa", "guia", "chefe", "colega", "piloto", "estudante", "turista", "bebê", "sanduíche", "rosa", "laranja", "pé", "cavalo", "sábado", "domingo"]);
/** "os avós" are the grandparents, "as avós" the grandmothers: the plural of a avó proves no gender. */
const PLURAL_OF_BOTH = new Set(["avós"]);
const COMMON_GENDER = /(?:ante|ente|ista)$/;

/** Single-word nouns of the lexicon with the one gender they prove. */
function nounGenders(lexicon: Lexeme[]): Map<string, Gender> {
  const seen = new Map<string, Set<Gender>>();
  for (const l of lexicon) {
    if (l.partOfSpeech !== "noun" || (l.gender !== "masculine" && l.gender !== "feminine")) continue;
    const bare = l.surface.replace(/^(?:os|as|o|a) /, "").toLowerCase();
    if (bare === l.surface.toLowerCase() || bare.includes(" ") || NO_GENDER_EVIDENCE.has(bare) || COMMON_GENDER.test(bare)) continue;
    seen.set(bare, new Set<Gender>([...(seen.get(bare) ?? []), l.gender]));
  }
  return new Map([...seen].flatMap(([w, g]) => (g.size === 1 ? [[w, [...g][0]] as const] : [])));
}

const JOINED: Readonly<Record<string, RegExp>> = {
  de: /^(?:[oa]s?|el[ea]s?|est[ea]s?|ess[ea]s?|aquel[ea]s?|isto|isso|aquilo|aqui|ali)$/,
  em: /^(?:[oa]s?|el[ea]s?|est[ea]s?|ess[ea]s?|aquel[ea]s?|isto|isso|aquilo)$/,
  a: /^(?:os?)$/,
  por: /^(?:[oa]s?)$/,
};
const AFTER_GOSTAR = /^(?:de|d[oa]s?|del[ea]s?|dest[ea]s?|dess[ea]s?|daquel[ea]s?|disto|disso|daquilo|daqui|dali|e|ou|mas|porque|quando|sim|não)$/;
const GOSTAR_ADVERB = /^(?:muito|mais|menos|tanto|também|só|bastante|demais|não)$/;
const GOSTAR = /^(?:gosto|gosta|gostamos|gostam|gostas|gostei|gostou)$/;

/** Clauses of a text as lower-case words (hyphenated words stay whole). */
function clauses(text: string): string[][] {
  return text
    .toLowerCase()
    .split(/[.,!?;:…"“”()]+/u)
    .map((c) => c.match(/[\p{L}\d]+(?:-[\p{L}]+)*/gu) ?? [])
    .filter((c) => c.length > 0);
}

type Problem = { rule: string; detail: string };

function textProblems(text: string, genders: Map<string, Gender>): Problem[] {
  const out: Problem[] = [];
  const said = (rule: string, words: string) => out.push({ rule, detail: `"${words}" in "${text}"` });
  for (const words of clauses(text)) {
    words.forEach((word, i) => {
      const next = words[i + 1];
      if (next !== undefined) {
        if (JOINED[word]?.test(next)) said("contraction", `${word} ${next}`);
        const shown = DETERMINER[word];
        const own = genders.get(next) ?? (next.endsWith("s") && !PLURAL_OF_BOTH.has(next) ? genders.get(next.slice(0, -1)) : undefined);
        if (shown !== undefined && own !== undefined && shown !== own) said("article-gender", `${word} ${next}`);
        if ((word === "em" || word === "de") && (next === "brasil" || next === "vietnã")) said("country-article", `${word} ${next}`);
        if (/^(?:o|no|do|ao|pelo)$/.test(word) && next === "portugal") said("country-article", `${word} ${next}`);
      }
      if (GOSTAR.test(word)) {
        let at = i + 1;
        while (words[at] !== undefined && GOSTAR_ADVERB.test(words[at])) at += 1;
        if (words[at] !== undefined && !AFTER_GOSTAR.test(words[at])) said("gostar-de", `${word} ${words.slice(i + 1, at + 1).join(" ")}`);
      }
    });
  }
  return out;
}

/** One free target-language string (a story sentence, a reading): the sentence rules. */
export function targetTextErrors(text: string, input: Pick<PortugueseGateData, "lexicon">): string[] {
  return textProblems(text, nounGenders(input.lexicon)).map((p) => `${p.rule}: ${p.detail}`);
}

/** Files holding free Portuguese text the sentence rules also read. */
export const FREE_TEXT_FILES = ["content/pt/reception/reading.json", "content/pt/reception/listening.json", "content/pt/stories/stories.json"];

const plainVowels = (w: string) => w.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
/** The word with its nasal vowels made oral, marks folded: mão → mau, lã → la, mundo → mudo, sim → si. */
const oralForm = (w: string) =>
  plainVowels(
    w
      .replace(/ão/g, "au")
      .replace(/ã/g, "a")
      .replace(/õ/g, "o")
      .replace(/([aeiouáéíóúâêô])[mn](?=[^aeiouáéíóúâêôãõhmn]|$)/g, "$1")
  );

/** Pairs the drill holds: a nasal word and the same word with an oral vowel. */
function nasalPairsIn(words: Set<string>): number {
  const isNasal = (w: string) => /[ãõ]/.test(w) || oralForm(w) !== plainVowels(w);
  const oral = new Set([...words].filter((w) => !isNasal(w)).map(plainVowels));
  return [...words].filter((w) => isNasal(w) && oral.has(oralForm(w))).length;
}

export function portugueseCourseErrors(pack: PackSource, input: PortugueseGateData): string[] {
  const errors: string[] = [];
  const err = (m: string) => errors.push(`${pack.id}: ${m}`);
  const bySurface = new Map<string, Lexeme>();
  for (const l of input.lexicon) for (const s of [l.surface, ...(l.legacySurfaces ?? [])]) bySurface.set(s, l);
  const lessons = pack.sections.flatMap((s) => s.units.flatMap((u) => u.lessons));

  for (const s of pack.sections)
    for (const u of s.units)
      for (const w of u.words) {
        const lex = bySurface.get(w.target);
        if (!lex || lex.partOfSpeech !== "noun" || (lex.gender !== "masculine" && lex.gender !== "feminine")) continue;
        const [singular, plural] = lex.gender === "masculine" ? ["o", "os"] : ["a", "as"];
        const article = /^(os|as|o|a) /.exec(w.target)?.[1];
        const bareByRule = w.target === "Portugal" || /^(?:janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)$/.test(w.target);
        if (bareByRule ? article !== undefined : article !== singular && article !== plural) {
          err(`noun-article: "${w.target}" (${u.id}) ${bareByRule ? "is said without an article" : `must take "${singular}"`}`);
          continue;
        }
        if (input.plurals === null) {
          err(`noun-plural: ${PLURALS_PATH} is missing`);
          return errors;
        }
        const pl = input.plurals[lex.id];
        if (pl === undefined) err(`noun-plural: "${w.target}" (${lex.id}, ${u.id}) has no plural in ${PLURALS_PATH}`);
        else if (pl !== "—" && !pl.startsWith(`${plural} `)) err(`noun-plural: ${lex.id} plural "${pl}" must take "${plural}"`);
      }

  const genders = nounGenders(input.lexicon);
  for (const l of lessons) for (const e of l.exercises) for (const text of targetStrings(e)) for (const p of textProblems(text, genders)) err(`${p.rule}: ${e.id} ${p.detail}`);

  // Nasal vowels: the card, its practice, and the pairs inside that practice.
  let shown = false;
  let practice = 0;
  const drilled = new Set<string>();
  const byId = new Map(lessons.flatMap((l) => l.exercises.map((e) => [e.id, e] as const)));
  for (const l of lessons) {
    const flow = (l as { flow?: { concept?: string; exercise?: string }[] }).flow ?? [];
    const at = flow.findIndex((f) => f.concept === NASAL_CONCEPT);
    if (at < 0) continue;
    shown = true;
    const after = flow.slice(at + 1);
    const next = after.findIndex((f) => f.concept !== undefined);
    for (const f of next < 0 ? after : after.slice(0, next)) {
      if (f.exercise === undefined) continue;
      practice += 1;
      const e = byId.get(f.exercise);
      if (e) for (const t of targetStrings(e)) for (const w of t.toLowerCase().normalize("NFC").match(/\p{L}+/gu) ?? []) drilled.add(w);
    }
  }
  if (!shown) err(`nasal-vowels: no lesson flow shows ${NASAL_CONCEPT}`);
  else if (practice < MIN_CONCEPT_PRACTICE) err(`nasal-vowels: ${NASAL_CONCEPT} is followed by ${practice} exercise(s) (< ${MIN_CONCEPT_PRACTICE})`);
  else if (nasalPairsIn(drilled) < MIN_NASAL_PAIRS) err(`nasal-vowels: the drill holds ${nasalPairsIn(drilled)} pair(s) (< ${MIN_NASAL_PAIRS})`);
  return errors;
}

const ADDRESS: readonly (readonly [name: string, marker: RegExp])[] = [
  ["você", /(?<!\p{L})vocês?(?!\p{L})/iu],
  ["tu", /(?<!\p{L})(?:tu|teus?|tuas?|contigo)(?!\p{L})/iu],
  ["o senhor / a senhora", /(?<!\p{L})(?:[oa]|ao|à|d[oa]|para [oa]) senhora?(?!\p{L})/iu],
];

type ScenarioNode = { kind: string; text?: string; rephraseText?: string; expected?: { acceptedVariants?: string[] }[] };

/** scenario-register: the partner's lines, rephrasings and the accepted answers keep one form of address. */
export function scenarioRegisterErrors(scenarios: { id: string; nodes: Record<string, ScenarioNode> }[]): string[] {
  return scenarios.flatMap((s) => {
    const lines = Object.values(s.nodes).flatMap((n) => [...(n.text !== undefined ? [n.text] : []), ...(n.rephraseText !== undefined ? [n.rephraseText] : []), ...(n.expected ?? []).flatMap((x) => x.acceptedVariants ?? [])]);
    const used = ADDRESS.flatMap(([name, marker]) => {
      const line = lines.find((l) => marker.test(l));
      return line === undefined ? [] : [`${name} ("${line}")`];
    });
    return used.length > 1 ? [`scenario-register: ${s.id} mixes ${used.join(" and ")}`] : [];
  });
}

/** Load the data file the gates read (absent = empty: the course has not reached that step). */
export function loadPortuguesePlurals(): PortugueseGateData["plurals"] {
  return existsSync(safeResolve(PLURALS_PATH)) ? (readJson(PLURALS_PATH) as { plurals: Record<string, string> }).plurals : null;
}
