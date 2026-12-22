import { describe, expect, test } from "bun:test";

import { compileRuleSet, detectRules, type RuleSetSource } from "../grammar/detect";
import { languageRules } from "../languages";

const EN: RuleSetSource = {
  unit: "word",
  classes: { third: ["he", "she", "it"], count: ["cat", "dog", "nurse"], adj: ["red", "big"] },
  rules: [
    { id: "en:rule:third-person-s", detect: [{ pair: "have>has|(\\w+)>\\1e?s", before: "{third}" }] },
    { id: "en:rule:article", detect: [{ pair: ">an?", after: "(?:{adj} )?{count}" }] },
    { id: "en:rule:adjective-order", detect: [{ pair: "(\\w+) ({adj})>\\2 \\1" }] },
  ],
};
const en = compileRuleSet(EN);
const run = (answer: string, ...keys: string[]) => detectRules(en, answer, keys, languageRules("en")).map((t) => t.ruleId);

describe("grammar detectors (P5e)", () => {
  test("a swap that turns the answer into an accepted key names its rule", () => {
    expect(run("She drink coffee.", "She drinks coffee.")).toEqual(["en:rule:third-person-s"]);
    expect(run("I have cat", "I have a cat.")).toEqual(["en:rule:article"]);
    expect(run("I have a car red", "I have a red car")).toEqual(["en:rule:adjective-order"]);
  });

  test("an accepted answer has no tag, in any spelling the grader accepts", () => {
    expect(run("she drinks coffee", "She drinks coffee.")).toEqual([]);
    expect(run("She likes tea", "She drinks coffee.", "She likes tea.")).toEqual([]);
  });

  test("the context must hold: the same change elsewhere is no tag", () => {
    expect(run("I drink coffee", "I drinks coffee")).toEqual([]);
    expect(run("I like cat", "I like cats")).toEqual([]);
  });

  test("two mistakes are named one by one; three are not read at all", () => {
    expect(run("She have cat", "She has a cat")).toEqual(["en:rule:third-person-s", "en:rule:article"]);
    expect(run("She got cat", "She has a cat")).toEqual([]);
    expect(run("She drink coffee with cat", "She drinks coffee with a cat")).toEqual(["en:rule:third-person-s", "en:rule:article"]);
    expect(run("Him drink coffees with cat now", "She drinks coffee with a cat")).toEqual([]);
  });

  test("a word moved away is no missing word", () => {
    expect(run("I have cat a", "I have a cat")).toEqual([]);
  });

  test("the closest key decides, and an unrelated answer has no tag", () => {
    expect(run("Good morning", "She drinks coffee.")).toEqual([]);
    expect(run("", "She drinks coffee.")).toEqual([]);
  });

  test("scripts without spaces compare characters, and Hangul classes know the final consonant", () => {
    const ko = compileRuleSet({
      unit: "char",
      classes: {},
      rules: [{ id: "ko:rule:shape", detect: [{ pair: "를>을", before: "{hangul-closed}" }, { pair: "을>를", before: "{hangul-open}" }] }],
    });
    const rules = languageRules("ko");
    expect(detectRules(ko, "밥를 먹어요", ["밥을 먹어요."], rules).map((t) => t.ruleId)).toEqual(["ko:rule:shape"]);
    expect(detectRules(ko, "커피을 마셔요", ["커피를 마셔요."], rules).map((t) => t.ruleId)).toEqual(["ko:rule:shape"]);
    expect(detectRules(ko, "밥을먹어요", ["밥을 먹어요."], rules)).toEqual([]);
  });

  test("an unknown class in a detector is an error, never a silent miss", () => {
    expect(() => compileRuleSet({ unit: "word", classes: {}, rules: [{ id: "x", detect: [{ pair: "a>b", before: "{nope}" }] }] })).toThrow("nope");
  });
});
