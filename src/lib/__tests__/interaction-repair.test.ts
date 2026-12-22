/**
 * Asking the partner again, said aloud: the request is help, never an answer, in every course that has the phrases;
 * and no answer that a reviewer or an author gave is ever taken for a request.
 */
import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "fs";

import { loadCourse } from "../course-bundle";
import { interactionReducer, interactionResult, matchIntent, startInteraction, type InteractionScenario, type InteractionState, type LearnerNode } from "../interaction/machine";
import { spokenRepair } from "../interaction/repair";
import { languageRules, languageRulesForCourse } from "../languages";
import type { LanguageRules } from "../languages/types";

const COURSES = ["de-vi", "en-vi", "es-vi", "it-vi", "ja-vi", "ko-vi", "zh-vi"];
const scenariosOf = (lang: string) => (JSON.parse(readFileSync(`content/${lang}/interaction/scenarios.json`, "utf8")) as { scenarios: InteractionScenario[] }).scenarios;
const learnerNodes = (s: InteractionScenario) => Object.entries(s.nodes).flatMap(([id, n]) => (n.kind === "learner" ? [{ ...n, id } as LearnerNode] : []));
const heardOf = (text: string) => ({ finalTranscript: text, alternatives: [] });

const partnerSpeaks = (s: InteractionScenario, state: InteractionState, rules: LanguageRules) => {
  let at = state;
  while (!at.finished && s.nodes[at.currentNodeId]?.kind === "partner") at = interactionReducer(s, at, { type: "advance" }, rules);
  return at;
};

for (const courseId of COURSES) {
  describe(courseId, async () => {
    await loadCourse(courseId);
    const lang = courseId.slice(0, 2);
    const rules = languageRulesForCourse(courseId);
    const repair = rules.repair!;
    const scenarios = scenariosOf(lang);

    test("each phrase, alone and with a polite word, is a request at every turn that does not have it as an answer", () => {
      const wrong: string[] = [];
      for (const s of scenarios) {
        for (const node of learnerNodes(s)) {
          const answers = node.expected.flatMap((e) => e.acceptedVariants);
          for (const [phrases, move] of [[repair.again, "again"], [repair.simpler, "simpler"]] as const) {
            for (const p of phrases) {
              for (const said of [p, `${repair.polite[0]}, ${p}`]) {
                const got = spokenRepair(s, node, said, rules);
                if (got !== move && !answers.some((a) => a.includes(p) || p.includes(a))) wrong.push(`${s.id}/${node.id}: ${said} → ${got}`);
              }
            }
          }
        }
      }
      expect(wrong).toEqual([]);
    });

    test("no authored answer and no polite word alone is a request", () => {
      const taken: string[] = [];
      for (const s of scenarios) {
        for (const node of learnerNodes(s)) {
          const said = [
            ...node.expected.flatMap((e) => [...e.acceptedVariants, ...(e.requiredConcepts ? [e.requiredConcepts.map((slot) => slot[0]).join(" ")] : [])]),
            ...repair.polite,
          ];
          for (const text of said) if (spokenRepair(s, node, text, rules) !== null) taken.push(`${s.id}/${node.id}: ${text}`);
        }
      }
      expect(taken).toEqual([]);
    });

    test("asking first and then answering well passes the scenario, with the help counted", () => {
      for (const s of scenarios.filter((x) => learnerNodes(x).some((n) => n.scored))) {
        let state = partnerSpeaks(s, startInteraction(s), rules);
        let asked = 0;
        for (let turn = 0; turn < 20 && !state.finished; turn++) {
          const node = { ...(s.nodes[state.currentNodeId] as LearnerNode), id: state.currentNodeId };
          if (spokenRepair(s, node, repair.again[0]!, rules)) {
            state = interactionReducer(s, state, { type: "repeatRequested", heard: repair.again[0]! }, rules);
            asked++;
          }
          expect(state.currentNodeId).toBe(node.id);
          expect(state.judged[node.id]).toBeUndefined();
          const goal = node.expected.find((e) => e.acceptedVariants.length > 0)!;
          state = partnerSpeaks(s, interactionReducer(s, state, { type: "learnerFinal", ...heardOf(goal.acceptedVariants[0]!) }, rules), rules);
        }
        const result = interactionResult(s, state);
        expect({ id: s.id, first: result.matchedFirstTry, of: Object.keys(state.judged).length }).toEqual({ id: s.id, first: Object.keys(state.judged).length, of: Object.keys(state.judged).length });
        expect(result.supportUsed).toBe(asked);
      }
    });

    // Only Korean has reviewers' answers on file.
    const reviewed = `content/${lang}/_drafts/review/answers/scenarios.jsonl`;
    test.if(existsSync(reviewed))("no answer that reviewers called right is a request", () => {
      const nodes = new Map<string, { s: InteractionScenario; node: LearnerNode }>(scenarios.flatMap((s) => learnerNodes(s).map((node) => [`${s.id}/${node.id}`, { s, node }] as const)));
      const rows = readFileSync(reviewed, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as { id: string; say: string; expect: string });
      const right = rows.filter((r) => r.expect !== "no match" && nodes.has(r.id));
      expect(right.length).toBeGreaterThan(300);
      expect(right.filter((r) => spokenRepair(nodes.get(r.id)!.s, nodes.get(r.id)!.node, r.say, rules) !== null)).toEqual([]);
    });
  });
}

test("a request with something else in it is an answer like any other, and the recognizer's other guesses do not count", () => {
  const rules = languageRulesForCourse("en-vi");
  const s = scenariosOf("en")[0]!;
  const node = learnerNodes(s)[0]!;
  for (const said of ["I don't understand the question about the bus", "slowly I walk home", "please", "sorry", ""]) expect(spokenRepair(s, node, said, rules)).toBeNull();
  expect(spokenRepair(s, node, "Sorry, I don't understand. Can you say that again, please?", rules)).toBe("simpler");
  expect(spokenRepair({ support: { allowRepeat: false, allowRephrase: false } }, node, "Can you say that again?", rules)).toBeNull();
});

test("as recognizers write it, and what only looks like a request", () => {
  const first = (lang: string) => {
    const s = scenariosOf(lang)[0]!;
    return (said: string) => spokenRepair(s, learnerNodes(s)[0]!, said, languageRulesForCourse(`${lang}-vi`));
  };
  expect(first("ja")("すいません、分かりません。")).toBe("simpler");
  expect(first("ko")("죄송해요 잘 못 들었어요")).toBe("again");
  // Another time; I am not sure; does it hurt your ears?
  expect(first("it")("Mi dispiace, un'altra volta")).toBeNull();
  expect(first("ko")("잘 모르겠어요")).toBeNull();
  expect(first("ja")("聞こえません")).toBeNull();
});

test("the false passes found in review are requests now", async () => {
  const cases = [
    ["en", "I don't understand"], ["ja", "もう一度お願いします"], ["de", "Noch einmal bitte"], ["it", "Non capisco"],
  ] as const;
  for (const [lang, said] of cases) {
    const rules = languageRulesForCourse(`${lang}-vi`);
    const passed = scenariosOf(lang).flatMap((s) => learnerNodes(s).filter((n) => matchIntent(n, heardOf(said), rules)).map((node) => ({ s, node })));
    expect(passed.length).toBeGreaterThan(0);
    for (const { s, node } of passed) expect(spokenRepair(s, node, said, rules)).not.toBeNull();
  }
});

test("French has no phrases yet: there only the buttons ask (owner's decision)", () => {
  expect(languageRules("fr").repair).toBeUndefined();
});
