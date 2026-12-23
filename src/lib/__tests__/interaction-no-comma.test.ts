/**
 * A transcript has no commas (the app asks the recogniser for none), so in "no can I have the check" or "jaune pas
 * rouge" only the words tell what is denied. Cases of the fresh reviewer of P3d-pt: right answers that the pt grading
 * change had lost, and denials it rightly refuses.
 */
import { expect, test } from "bun:test";

import enArtifact from "../../content/interaction/en-scenarios.json";
import frArtifact from "../../content/interaction/fr-scenarios.json";
import zhArtifact from "../../content/interaction/zh-scenarios.json";
import { matchIntent, type InteractionScenario, type LearnerNode } from "../interaction/machine";
import { languageRules } from "../languages";

const byId = { ...enArtifact.byId, ...frArtifact.byId, ...zhArtifact.byId } as unknown as Record<string, InteractionScenario>;

test("what is denied is told without a comma", () => {
  const cases: [string, string, boolean][] = [
    ["en.scenario.restaurant_order/l2", "no thank you just the check please", true],
    ["en.scenario.restaurant_order/l2", "no can I have the check please", true],
    ["en.scenario.restaurant_order/l2", "no I'm fine can I have the check please", true],
    ["en.scenario.restaurant_order/l2", "I don't want anything else can I have the check please", true],
    ["en.scenario.restaurant_order/l2", "I don't want the check", false],
    ["fr.scenario.delf_a_fleurs/l1", "jaune pas rouge", true],
    ["fr.scenario.delf_a_fleurs/l1", "les jaunes pas les rouges", true],
    ["fr.scenario.delf_a_fleurs/l1", "je préfère les fleurs jaunes pas les rouges", true],
    ["fr.scenario.delf_a_fleurs/l1", "je n'aime pas le rouge je préfère les jaunes", true],
    ["fr.scenario.delf_a_fleurs/l1", "les jaunes ne sont pas plus belles que les rouges", false],
    ["fr.scenario.delf_a_entretien/l2", "je n'étudie pas je travaille dans un restaurant", true],
    ["zh.scenario.a1cap_friend_plan/l0", "我不忙有时间", true],
    ["zh.scenario.a1cap_friend_plan/l0", "星期天我不上班有时间", true],
    ["en.scenario.restaurant_order/l2", "no the bill please", true],
    ["en.scenario.restaurant_order/l2", "no check", false],
    ["zh.scenario.a1cap_friend_plan/l0", "我没有时间", false],
    ["zh.scenario.a1cap_friend_plan/l0", "我不忙没有时间", false],
  ];
  for (const [path, said, right] of cases) {
    const [id, node] = path.split("/") as [string, string];
    const got = matchIntent(byId[id]!.nodes[node] as LearnerNode, { finalTranscript: said, alternatives: [] }, languageRules(id.split(".")[0]!));
    expect({ path, said, right: got !== null }).toEqual({ path, said, right });
  }
});
