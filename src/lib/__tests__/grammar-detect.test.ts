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

  test("a comma or stop of the learner's own beside the difference makes another sentence", () => {
    expect(run("He, have a cat.", "He has a cat.")).toEqual([]);
    expect(run("I have, cat.", "I have a cat.")).toEqual([]);
    expect(run("Yes, she drink coffee.", "Yes, she drinks coffee.")).toEqual(["en:rule:third-person-s"]);
    expect(run("Yes, she drink coffee.", "Yes she drinks coffee.")).toEqual(["en:rule:third-person-s"]);
    expect(run("She drink coffee, tea.", "She drinks coffee tea.")).toEqual(["en:rule:third-person-s"]);
    expect(run("He, have a cat.", "He, has a cat.")).toEqual(["en:rule:third-person-s"]);
    // Before "and" the sentence goes on, and an order rule does not care about the comma.
    expect(run("She has cat, and a dog.", "She has a cat and a dog.")).toEqual(["en:rule:article"]);
    expect(run("I have a car, red.", "I have a red car.")).toEqual(["en:rule:adjective-order"]);
    // One mistake on each side of a comma the key has too.
    expect(run("She have a cat, she drink coffee.", "She has a cat, she drinks coffee.")).toEqual(["en:rule:third-person-s"]);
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

  test("accents are folded, but a detector may stay silent on a word that only its accent tells apart", () => {
    const es = compileRuleSet({ unit: "word", classes: {}, rules: [{ id: "es:rule:person", detect: [{ pair: "habl(?:o|e|a)>habl(?:o|e|a)", silentOn: "[óé]$" }] }] });
    const said = (answer: string, key: string) => detectRules(es, answer, [key], languageRules("es")).map((t) => t.ruleId);
    expect(said("Yo habla español.", "Yo hablo español.")).toEqual(["es:rule:person"]);
    // Another tense, not another person, on either side.
    expect(said("Yo hablé español.", "Yo hablo español.")).toEqual([]);
    expect(said("Ella habla.", "Ella habló.")).toEqual([]);
    // An accent both sentences have says nothing.
    expect(said("Yo habla con José.", "Yo hablo con José.")).toEqual(["es:rule:person"]);
  });

  test("the answer on screen comes first; a tag says which accepted answer it was read from", () => {
    const tags = detectRules(en, "She have a cat", ["She has got a cat.", "She has a cat.", "She has a cat now."], languageRules("en"));
    expect(tags).toMatchObject([{ ruleId: "en:rule:third-person-s", key: "She has a cat." }]);
    const both = detectRules(en, "She have a cat now", ["He she has a cat now", "She has a cat now."], languageRules("en"));
    expect(both[0]!.key).toBe("She has a cat now.");
    // Both explain it: the shown one, also when the other is as close.
    expect(detectRules(en, "I have cat", ["I have a cat.", "I have cats and a cat.", "I have a cat, yes."], languageRules("en"))[0]!.key).toBe("I have a cat.");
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
