/** LanguageRules.agreement on real turns: it refuses a yes that is a refusal, and no right answer (fixtures/agreement-probes.txt). */
import { expect, test } from "bun:test";
import { readFileSync } from "fs";
import path from "path";

import { matchIntent, type LearnerNode } from "../../src/lib/interaction/machine";
import { languageRulesForCourse } from "../../src/lib/languages";

const ROOT = path.resolve(import.meta.dir, "../..");

test("no right answer is refused by the rule, and most refusals are", () => {
  let node: LearnerNode | undefined;
  let course = "en-vi";
  let refusals = 0;
  let caught = 0;
  const wronged: string[] = [];
  for (const line of readFileSync(path.join(import.meta.dir, "fixtures/agreement-probes.txt"), "utf8").split("\n")) {
    if (line.startsWith("#")) {
      const [, lang, scenario, turn] = line.trim().split(/\s+/);
      course = lang === "fr" ? "fr-en" : `${lang}-vi`;
      const { scenarios } = JSON.parse(readFileSync(path.join(ROOT, `content/${lang}/interaction/scenarios.json`), "utf8")) as { scenarios: { id: string; nodes: Record<string, LearnerNode> }[] };
      node = scenarios.find((s) => s.id === `${lang}.scenario.${scenario}`)!.nodes[turn!];
    }
    if (!/^[RN] /.test(line)) continue;
    const said = { finalTranscript: line.slice(2), alternatives: [] };
    const rules = languageRulesForCourse(course);
    const before = matchIntent(node!, said, { ...rules, agreement: undefined })?.intent;
    const now = matchIntent(node!, said, rules)?.intent;
    if (line.startsWith("R") && now !== before) wronged.push(`${node!.id}: ${said.finalTranscript}`);
    if (line.startsWith("N")) {
      refusals += 1;
      if (now === undefined) caught += 1;
    }
  }
  expect(wronged).toEqual([]);
  expect(refusals).toBe(223);
  expect(caught).toBeGreaterThanOrEqual(144);
});
