/**
 * P5e: the grammar rules a Vietnamese beginner breaks, one authored file per target language
 * (content/<lang>/grammar/taxonomy.json → src/content/grammar/<lang | course>.json). Each rule belongs to a concept card
 * and carries its own detector (src/lib/grammar/detect.ts), so another language needs a file and no code.
 *
 * What makes a file valid is what makes a detector safe:
 *  - no right sentence of the course may break a rule beside any other right sentence of the course (0 tags over every
 *    accepted answer, model answer, story, clip and example, compared with each other);
 *  - every example's wrong sentence breaks exactly its own rule, and every detector is reached by an example.
 * A wrong "you broke rule X" is the worst error this feature can make, so a rule that fails either check does not ship.
 */
import { existsSync, readFileSync, readdirSync } from "fs";

import { z } from "zod";

import { acceptedSentences, sentencesOf } from "../../src/lib/grammar/answers";
import { accentedWords, compileRuleSet, detectRules, fixedPart, grammarUnits, tagsAgainst, type RuleSet } from "../../src/lib/grammar/detect";
import { languageRules } from "../../src/lib/languages";
import type { LanguageRules } from "../../src/lib/languages/types";
import type { Exercise } from "../../src/lib/types";
import { canonicalJson, readJson, safeResolve, type CompiledFile } from "./pipeline";

export const GRAMMAR_ARTIFACT_ROOT = "src/content/grammar";
export const MIN_EXAMPLES = 3;
const TITLE_MAX = 60;
const EXPLAIN_MAX = 260;
const MAX_LENGTH_GAP = 7;

const native = (max: number) => z.strictObject({ vi: z.string().min(1).max(max), en: z.string().min(1).max(max) });
const Detector = z.strictObject({ pair: z.string().includes(">"), before: z.string().min(1).optional(), after: z.string().min(1).optional(), silentOn: z.string().min(1).optional() });
const Example = z.strictObject({
  wrong: z.string().min(1),
  right: z.string().min(1),
  /** Other right sentences for the same native sentence. */
  accept: z.array(z.string().min(1)).min(1).optional(),
  /** `char` languages: the right sentence cut into tiles (Korean: its own spaces when absent). The learner builds it. */
  tiles: z.array(z.string().min(1)).min(2).optional(),
  native: native(120),
});
const Rule = z.strictObject({
  id: z.string(),
  concept: z.string(),
  title: native(TITLE_MAX),
  explain: native(EXPLAIN_MAX),
  /** Only when the mistake comes from Vietnamese: the Vietnamese sentence beside the target one. */
  contrast: z.strictObject({ vi: z.string().min(1).max(80), target: z.string().min(1).max(80), note: z.strictObject({ vi: z.string().min(1).max(160) }) }).optional(),
  examples: z.array(Example).min(MIN_EXAMPLES).max(8),
  detect: z.array(Detector).min(1),
});
const Taxonomy = z.strictObject({
  version: z.literal(1),
  language: z.string(),
  unit: z.enum(["word", "char"]),
  classes: z.record(z.string().regex(/^[a-z][a-z0-9-]*$/), z.array(z.string().min(1)).min(1)),
  rules: z.array(Rule).min(6).max(10),
});
export type TaxonomyFile = z.infer<typeof Taxonomy>;

const rel = (lang: string) => `content/${lang}/grammar/taxonomy.json`;
export const hasTaxonomy = (lang: string): boolean => existsSync(safeResolve(rel(lang)));
export const loadTaxonomy = (lang: string): TaxonomyFile => Taxonomy.parse(readJson(rel(lang)));
export const renderTaxonomy = (file: TaxonomyFile): string => `${canonicalJson(file)}\n`;

/** Groups of right sentences: each group holds the interchangeable answers of one item. */
export type RightAnswers = { groups: string[][]; sentences: string[]; items: Exercise[] };

/** A sentence shown with a gap is no answer. */
const GAP = /_{2,}|[（(][\s\u3000]*[)）]/u;
const SOURCES = ["assessment/checkpoints", "assessment/placement", "interaction/scenarios", "lexicon/lexemes", "pedagogy/concepts", "reception/listening", "reception/reading", "speech/items", "stories/stories", "writing/tasks"];

/** Every right target-language sentence authored for a language, in all its courses. */
export function rightAnswers(lang: string, courseIds: readonly string[]): RightAnswers {
  const groups: string[][] = [];
  const items: Exercise[] = [];
  const add = (sentences: readonly unknown[]) => {
    const group = [...new Set(sentences.filter((s): s is string => typeof s === "string" && s.trim() !== "" && !GAP.test(s)))];
    if (group.length > 0) groups.push(group);
  };
  const walk = (x: unknown): void => {
    if (Array.isArray(x)) return x.forEach(walk);
    if (x === null || typeof x !== "object") return;
    const o = x as Record<string, unknown>;
    if (typeof o.type === "string" && typeof o.id === "string") {
      items.push(o as unknown as Exercise);
      const accepted = o.type === "guidedWriting" && !Array.isArray(o.modelAnswers) ? [] : acceptedSentences(o as unknown as Exercise);
      if (accepted.length > 0) add(accepted);
      else if (typeof o.audioTarget === "string") add([o.audioTarget]);
    }
    if (typeof o.target === "string") add([o.target, ...(Array.isArray(o.acceptedVariants) ? o.acceptedVariants : [])]);
    else if (Array.isArray(o.acceptedVariants)) add(o.acceptedVariants);
    if (Array.isArray(o.modelAnswers)) o.modelAnswers.forEach((m) => typeof m === "string" && sentencesOf(m).forEach((s) => add([s])));
    // A partner's line, a story sentence, a clip segment or a reading text.
    for (const key of ["text", "rephraseText", "passage"]) if (typeof o[key] === "string") sentencesOf(o[key] as string).forEach((s) => add([s]));
    // Options are mostly wrong on purpose; the right one is already in (acceptedSentences).
    for (const [key, value] of Object.entries(o)) if (key !== "options") walk(value);
  };
  for (const id of courseIds) walk(readJson(`content/courses/${id}.json`));
  const exams = safeResolve(`content/${lang}/exam`);
  const papers = existsSync(exams) ? readdirSync(exams).filter((f) => f.endsWith(".json")).sort().map((f) => `exam/${f.slice(0, -5)}`) : [];
  for (const source of [...SOURCES, ...papers]) {
    const path = `content/${lang}/${source}.json`;
    if (existsSync(safeResolve(path))) walk(readJson(path));
  }
  return { groups, sentences: [...new Set(groups.flat())], items };
}

/** Sentences that share fewer than half of their words are further apart than any correction. */
const FAR = (shared: number, size: number) => shared * 2 < size - 1;

/** Right sentences that a detector would call wrong beside another right one. Every ordered pair is compared, `far` ones apart. */
export function falseTags(set: RuleSet, sentences: readonly string[], rules: LanguageRules, far = FAR): { rule: string; said: string; key: string }[] {
  const seen = new Set<string>();
  const folded = sentences.flatMap((text) => {
    const units = grammarUnits(text, set.unit, rules);
    // With its accents: "Me gustó el café" and "Me gusto el café" are the same units and two sentences.
    const id = `${units.join(" ")}|${accentedWords(text).join(" ")}`;
    if (units.length === 0 || seen.has(id)) return [];
    seen.add(id);
    return [{ text, units, bag: new Set(units), fixed: fixedPart(set, units) }];
  });
  const having = new Map<string, number[]>();
  const at = (f: { fixed: string }, unit: string) => `${f.fixed}|${unit}`;
  folded.forEach((f, i) => f.bag.forEach((u) => (having.get(at(f, u)) ?? having.set(at(f, u), []).get(at(f, u))!).push(i)));
  const out: { rule: string; said: string; key: string }[] = [];
  for (const a of folded) {
    const shared = new Map<number, number>();
    for (const u of a.bag) for (const i of having.get(at(a, u))!) shared.set(i, (shared.get(i) ?? 0) + 1);
    for (const [i, n] of shared) {
      const k = folded[i]!;
      if (a === k || Math.abs(a.units.length - k.units.length) > MAX_LENGTH_GAP || far(n, Math.max(a.bag.size, k.bag.size))) continue;
      // The quick reading knows no accents; what the app would say decides.
      if (tagsAgainst(set, a.units, k.units).length === 0) continue;
      for (const tag of detectRules(set, a.text, [k.text], rules)) out.push({ rule: tag.ruleId, said: a.text, key: k.text });
    }
  }
  return out;
}

export type Tiles = { tokens: string[]; answer: string[]; alternatives?: string[][] };

/**
 * An example of a `char` language as tiles: those of the right sentence, one with the mistake in it where the mistake is
 * inside a word or a particle, and every other accepted sentence the same tiles build. Null = no tiles, or tiles that are
 * not the sentence.
 */
export function tilesOf(set: RuleSet, example: TaxonomyFile["rules"][number]["examples"][number], rules: LanguageRules): Tiles | null {
  const spell = (text: string) => grammarUnits(text, "char", rules).join("");
  const answer = example.tiles ?? example.right.split(" ").map((t) => t.replace(/[\p{P}]/gu, ""));
  const right = spell(example.right);
  if (answer.length < 2 || answer.map(spell).join("") !== right) return null;
  const extra: string[] = [];
  const tag = detectRules(set, example.wrong, [example.right], rules)[0];
  if (tag && tag.wrong !== "" && [...tag.wrong].sort().join("") !== [...tag.right].sort().join("")) {
    const wrong = spell(example.wrong);
    let at = 0;
    while (at < right.length && wrong[at] === right[at] && right.slice(at, at + tag.right.length) !== tag.right) at++;
    while (at <= right.length && `${right.slice(0, at)}${tag.wrong}${right.slice(at + tag.right.length)}` !== wrong) at++;
    let start = 0;
    const inside = answer.find((t) => {
      const from = start;
      start += spell(t).length;
      return tag.right !== "" && from <= at && at + tag.right.length <= start;
    });
    if (inside === undefined) extra.push(tag.wrong);
    else {
      const from = at - answer.slice(0, answer.indexOf(inside)).map(spell).join("").length;
      extra.push(`${inside.slice(0, from)}${tag.wrong}${inside.slice(from + tag.right.length)}`);
    }
  }
  const tokens = [...answer, ...extra.filter((t) => !answer.includes(t))];
  const builds = (text: string): string[] | null => {
    const go = (rest: string, used: number[]): number[] | null => {
      if (rest === "") return used;
      for (const [i, t] of tokens.entries()) {
        if (used.includes(i) || !rest.startsWith(spell(t))) continue;
        const found = go(rest.slice(spell(t).length), [...used, i]);
        if (found) return found;
      }
      return null;
    };
    return go(spell(text), [])?.map((i) => tokens[i]!) ?? null;
  };
  const alternatives = (example.accept ?? []).map(builds).filter((t): t is string[] => t !== null);
  return { tokens, answer, ...(alternatives.length > 0 ? { alternatives } : {}) };
}

/** Every rule of one file (pure apart from the right answers it is given). */
export function taxonomyErrors(file: TaxonomyFile, concepts: ReadonlySet<string>, right: RightAnswers, rules: LanguageRules): string[] {
  const where = `grammar (${file.language})`;
  const errors: string[] = [];
  let set: RuleSet;
  try {
    set = compileRuleSet(file);
  } catch (e) {
    return [`${where}: ${(e as Error).message}`];
  }
  const ids = new Set<string>();
  const vocabulary = new Set(right.sentences.flatMap((s) => grammarUnits(s, file.unit, rules)));
  for (const rule of file.rules) {
    if (!new RegExp(`^${file.language}:rule:[a-z0-9-]+$`).test(rule.id)) errors.push(`${where}: ${rule.id} is no ${file.language}:rule:<name> id`);
    if (ids.has(rule.id)) errors.push(`${where}: ${rule.id} appears twice`);
    ids.add(rule.id);
    if (!concepts.has(rule.concept)) errors.push(`${where}: ${rule.id}: ${rule.concept} is no concept`);
    const alone = rule.detect.map((d) => compileRuleSet({ ...file, rules: [{ id: rule.id, detect: [d] }] }));
    const reached = new Set<number>();
    for (const e of rule.examples) {
      const keys = [e.right, ...(e.accept ?? [])];
      const tags = detectRules(set, e.wrong, keys, rules).map((t) => t.ruleId);
      if (tags.length !== 1 || tags[0] !== rule.id) errors.push(`${where}: ${rule.id}: "${e.wrong}" breaks ${tags.join(", ") || "no rule"}`);
      if (file.unit === "char" && tilesOf(set, e, rules) === null) errors.push(`${where}: ${rule.id}: "${e.right}" has no tiles that spell it`);
      if (file.unit === "word" && e.tiles) errors.push(`${where}: ${rule.id}: tiles are for languages without typed answers`);
      alone.forEach((one, i) => detectRules(one, e.wrong, keys, rules).length > 0 && reached.add(i));
      const strange = keys.flatMap((k) => grammarUnits(k, file.unit, rules)).filter((u) => !vocabulary.has(u));
      if (strange.length > 0) errors.push(`${where}: ${rule.id}: "${e.right}" uses ${[...new Set(strange)].join(", ")}, which the course never does`);
    }
    if (reached.size === 0) errors.push(`${where}: ${rule.id}: no detector reads its examples`);
  }
  const all = [...right.sentences, ...file.rules.flatMap((r) => [...r.examples.flatMap((e) => [e.right, ...(e.accept ?? [])]), ...(r.contrast ? [r.contrast.target] : [])])];
  for (const f of falseTags(set, all, rules)) errors.push(`${where}: ${f.rule} calls a right sentence wrong: "${f.said}" beside "${f.key}"`);
  return errors;
}

export type GrammarCourses = readonly { lang: string; courseIds: readonly string[] }[];

export function validateGrammar(targets: GrammarCourses): string[] {
  const errors: string[] = [];
  for (const { lang, courseIds } of targets) {
    if (!hasTaxonomy(lang)) continue;
    const raw = readFileSync(safeResolve(rel(lang)), "utf8").replace(/\r\n/g, "\n");
    const parsed = Taxonomy.safeParse(JSON.parse(raw));
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      errors.push(`grammar (${lang}): ${issue?.path.join(".")} — ${issue?.message}`);
      continue;
    }
    if (parsed.data.language !== lang) errors.push(`grammar (${lang}): the file says language ${parsed.data.language}`);
    if (renderTaxonomy(parsed.data) !== raw) errors.push(`grammar (${lang}): ${rel(lang)} is not canonical JSON`);
    const concepts = new Set((readJson(`content/${lang}/pedagogy/concepts.json`) as { concepts: { id: string }[] }).concepts.map((c) => c.id));
    errors.push(...taxonomyErrors(parsed.data, concepts, rightAnswers(lang, courseIds), languageRules(lang)));
  }
  return errors;
}

/** One course's rules with the learner's language resolved. The Vietnamese comparison is for Vietnamese courses only. */
export function compileGrammarFile(file: TaxonomyFile, prefix: string, nativeCode: string): CompiledFile {
  const text = (t: { vi: string; en: string }) => (nativeCode === "vi" ? t.vi : t.en);
  const set = compileRuleSet(file);
  const tiles = (e: TaxonomyFile["rules"][number]["examples"][number]) => (file.unit === "char" ? { tiles: tilesOf(set, e, languageRules(file.language)) } : {});
  return {
    relPath: `${GRAMMAR_ARTIFACT_ROOT}/${prefix}.json`,
    contents: `${canonicalJson({
      version: 1,
      language: file.language,
      nativeCode,
      unit: file.unit,
      classes: file.classes,
      rules: file.rules.map((r) => ({
        id: r.id,
        conceptId: r.concept,
        title: text(r.title),
        explain: text(r.explain),
        ...(nativeCode === "vi" && r.contrast ? { contrast: { native: r.contrast.vi, target: r.contrast.target, note: r.contrast.note.vi } } : {}),
        examples: r.examples.map((e) => ({ wrong: e.wrong, right: e.right, ...(e.accept ? { accept: e.accept } : {}), native: text(e.native), ...tiles(e) })),
        detect: r.detect,
      })),
    })}\n`,
  };
}
