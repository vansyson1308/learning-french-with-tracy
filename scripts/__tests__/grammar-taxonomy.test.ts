/**
 * P5e: the grammar rule files. What `content:validate` enforces is repeated here per language with its numbers, plus the
 * other half: that the detectors do find the mistakes a beginner makes (wrong options, swapped, missing and extra
 * tiles, reviewed wrong answers), and that none of them speaks about an answer the course accepts.
 */
import { describe, expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "fs";

import { answerForms } from "../../src/lib/grammar/answers";
import { compileRuleSet, detectRules, type RuleTag } from "../../src/lib/grammar/detect";
import { checkAnswer, type Answer } from "../../src/lib/grading";
import { languageRules } from "../../src/lib/languages";
import type { Exercise } from "../../src/lib/types";
import { falseTags, loadTaxonomy, renderTaxonomy, rightAnswers, taxonomyErrors, tilesOf, validateGrammar, type TaxonomyFile } from "../lib/grammar";
import { readJson } from "../lib/pipeline";

/** Language → its courses, and floors just under what was measured on 2026-12-22 (right sentences; tagged wrong answers), so lost coverage shows. */
const COURSES: Record<string, { courseIds: string[]; right: number; tagged: number }> = {
  de: { courseIds: ["de-vi"], right: 4900, tagged: 200 },
  en: { courseIds: ["en-vi"], right: 4200, tagged: 140 },
  es: { courseIds: ["es-vi"], right: 4300, tagged: 65 },
  fr: { courseIds: ["fr-en", "fr-vi"], right: 1180, tagged: 85 },
  it: { courseIds: ["it-vi"], right: 3100, tagged: 240 },
  ja: { courseIds: ["ja-vi"], right: 4000, tagged: 130 },
  ko: { courseIds: ["ko-vi"], right: 13000, tagged: 210 },
  zh: { courseIds: ["zh-vi"], right: 4300, tagged: 100 },
};

const conceptsOf = (lang: string) => new Set((readJson(`content/${lang}/pedagogy/concepts.json`) as { concepts: { id: string }[] }).concepts.map((c) => c.id));

/** Wrong answers a learner can really give: every wrong option, one tile wrong, missing or out of place. */
function wrongAnswers(e: Exercise): Answer[] {
  const others = (n: number, correct: number) => Array.from({ length: n }, (_, i) => i).filter((i) => i !== correct);
  if (e.type === "fillBlank") return others(e.options.length, e.correct);
  if (e.type === "select") return others(e.options.length, e.correct);
  if (e.type === "articleSelect") return others(e.articles.length, e.correct);
  if (e.type !== "wordBank") return [];
  const right = e.answer.map((t) => e.tokens.indexOf(t));
  const spare = e.tokens.map((_, i) => i).filter((i) => !right.includes(i));
  const out: number[][] = [];
  right.forEach((_, p) => {
    for (const x of spare) out.push(right.map((r, i) => (i === p ? x : r)));
    out.push(right.filter((_r, i) => i !== p));
    if (p + 1 < right.length) out.push(right.map((r, i) => (i === p ? right[p + 1]! : i === p + 1 ? right[p]! : r)));
  });
  return out;
}

for (const [lang, { courseIds, right: least, tagged }] of Object.entries(COURSES)) {
  describe(`grammar rules: ${lang}`, () => {
    const file = loadTaxonomy(lang);
    const right = rightAnswers(lang, courseIds);
    const rules = languageRules(lang);
    const set = compileRuleSet(file);

    test("6 to 10 rules on concepts of the course; no right sentence beside another gives a tag; every example does", () => {
      expect(file.rules.length).toBeGreaterThanOrEqual(6);
      expect(file.rules.length).toBeLessThanOrEqual(10);
      expect(right.sentences.length).toBeGreaterThanOrEqual(least);
      expect(taxonomyErrors(file, conceptsOf(lang), right, rules)).toEqual([]);
    }, 60_000);

    test("finds mistakes made of the course's own options and tiles, and stays silent where the grader accepts", () => {
      const seen: RuleTag[] = [];
      for (const e of right.items) {
        for (const answer of wrongAnswers(e)) {
          const tags = answerForms(e, answer).flatMap((f) => detectRules(set, f.answer, f.keys, rules));
          if (tags.length === 0) continue;
          if (checkAnswer(e, answer, courseIds[0]!)) throw new Error(`${e.id}: an accepted answer is tagged ${tags[0]!.ruleId}`);
          seen.push(...tags);
        }
      }
      expect(seen.length).toBeGreaterThanOrEqual(tagged);
    }, 60_000);

    // Every pair is already compared above; this goes the way an answer goes in the app (closest keys first).
    test("an accepted answer has no tag beside the other accepted answers of its item", () => {
      for (const group of right.groups) for (const said of group.slice(0, 40)) expect(detectRules(set, said, group.filter((k) => k !== said), rules)).toEqual([]);
    }, 60_000);
  });
}

describe("the check itself", () => {
  const base = () => structuredClone(loadTaxonomy("en")) as TaxonomyFile;
  // A few sentences are enough to see the check refuse; the whole course is checked above.
  const sentences = ["I have a cat.", "I have the cat.", "She is a nurse."];
  const right = { groups: sentences.map((x) => [x]), sentences, items: [] };
  const rules = languageRules("en");
  const errorsOf = (file: TaxonomyFile) => taxonomyErrors(file, conceptsOf("en"), right, rules);

  test("a detector that calls a right sentence wrong is refused", () => {
    const file = base();
    file.rules[0]!.detect.push({ pair: "a>the|the>a" });
    expect(errorsOf(file).some((e) => e.includes("calls a right sentence wrong"))).toBe(true);
    expect(falseTags(compileRuleSet(file), ["I have a cat.", "I have the cat."], rules).length).toBe(2);
  });

  test("an unknown concept, a repeated id and an example that breaks no rule are refused", () => {
    const file = base();
    file.rules[1]!.concept = "en:concept:none";
    file.rules[2]!.id = file.rules[3]!.id;
    file.rules[4]!.examples[0]!.wrong = file.rules[4]!.examples[0]!.right;
    const errors = errorsOf(file).join("\n");
    expect(errors).toContain("is no concept");
    expect(errors).toContain("appears twice");
    expect(errors).toContain("breaks no rule");
  });

  test("the authored files are canonical, and the compiler's own entry point reads them", () => {
    for (const lang of Object.keys(COURSES)) expect(readFileSync(`content/${lang}/grammar/taxonomy.json`, "utf8")).toBe(renderTaxonomy(loadTaxonomy(lang)));
    expect(validateGrammar([{ lang: "fr", courseIds: COURSES.fr!.courseIds }, { lang: "pt", courseIds: ["pt-vi"] }])).toEqual([]);
  }, 60_000);
});

test("reviewed Korean answers: what a reviewer accepted has no tag beside the course's own keys", () => {
  const dir = "content/ko/_drafts/review/answers";
  const items = new Map(rightAnswers("ko", ["ko-vi"]).items.map((e) => [e.id, e]));
  const set = compileRuleSet(loadTaxonomy("ko"));
  const rules = languageRules("ko");
  let accepted = 0;
  const tagged: string[] = [];
  for (const name of existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".jsonl")) : []) {
    for (const line of readFileSync(`${dir}/${name}`, "utf8").split("\n").filter(Boolean)) {
      const a = JSON.parse(line) as { id: string; say?: string; expect: unknown };
      const e = items.get(a.id);
      if (e === undefined || a.expect !== true || typeof a.say !== "string") continue;
      const keys = e.type === "typeAnswer" && e.mode === "produceTarget" ? [e.answer, ...(e.alternatives ?? [])] : e.type === "wordBank" && e.direction === "nativeToTarget" ? [e.answer, ...(e.alternatives ?? [])].map((t) => t.join(" ")) : [];
      if (keys.length === 0) continue;
      accepted++;
      if (detectRules(set, a.say, keys, rules).length > 0) tagged.push(`${a.id}: ${a.say}`);
    }
  }
  expect(accepted).toBeGreaterThan(100);
  expect(tagged).toEqual([]);
});

describe("examples as tiles", () => {
  for (const lang of ["ja", "ko", "zh"]) {
    test(`${lang}: the tiles build the right sentence, the grader accepts it, and what they build wrong is the shown mistake`, () => {
      const file = loadTaxonomy(lang);
      const rules = languageRules(lang);
      const set = compileRuleSet(file);
      for (const example of file.rules.flatMap((r) => r.examples)) {
        const made = tilesOf(set, example, rules)!;
        const exercise: Exercise = { type: "wordBank", id: "x", direction: "nativeToTarget", prompt: example.native.vi, ...made };
        const pick = (tokens: string[]) => tokens.map((t) => made.tokens.indexOf(t));
        for (const sequence of [made.answer, ...(made.alternatives ?? [])]) expect(checkAnswer(exercise, pick(sequence), `${lang}-vi`)).toBe(true);
        expect(new Set(made.tokens).size).toBe(made.tokens.length);
        expect(made.tokens.length - made.answer.length).toBeLessThanOrEqual(1);
      }
    });
  }

  test("a sentence without a cut, or with one that spells something else, has none", () => {
    const file = loadTaxonomy("ja");
    const set = compileRuleSet(file);
    const example = file.rules[0]!.examples[0]!;
    expect(tilesOf(set, { ...example, tiles: undefined }, languageRules("ja"))).toBeNull();
    expect(tilesOf(set, { ...example, tiles: ["パン", "食べます"] }, languageRules("ja"))).toBeNull();
  });
});
