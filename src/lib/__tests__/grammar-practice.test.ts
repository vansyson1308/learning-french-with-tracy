/** P5e: from a wrong answer to the rule, the sentence written again at once, and the mixed review of rules. */
import { describe, expect, test } from "bun:test";

import { loadCourse } from "../course-bundle";
import { courseProfile } from "../course-profile";
import { acceptedSentences, answerForms } from "../grammar/answers";
import { grammarFor } from "../grammar/content";
import { detectRules } from "../grammar/detect";
import { brokenRules, buildRuleSessionDefinition, exampleExercise, MIX_MIN, repairStep, RULE_MET, ruleRows, todayRuleSteps } from "../grammar/practice";
import { noteFixed, noteHits, type GrammarProgress } from "../grammar/progress";
import { checkAnswer, type Answer } from "../grading";
import { languageRules } from "../languages";
import { fsrsScheduler } from "../learning/fsrs-adapter";
import type { FsrsCardState } from "../learning/scheduler";
import { composeTodayFromSnapshot } from "../learning/today";
import { evidencePlanFor } from "../session/evidence";
import { currentStep, emptySessionState, isPerfect, REPAIR_TRIES, sessionProgress, sessionReducer, type SessionMachineState } from "../session/reducer";
import type { ExerciseStep, SessionDefinition } from "../session/types";
import type { Exercise } from "../types";

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 22, 8);
const COURSES = ["de-vi", "en-vi", "es-vi", "fr-en", "fr-vi", "it-vi", "ja-vi", "ko-vi", "pt-vi", "zh-vi"];
for (const id of COURSES) await loadCourse(id);
const { pack } = await loadCourse("en-vi");

const typed = (answer: string, alternatives: string[] = []): Exercise => ({ type: "typeAnswer", id: "u1-l1-e1", mode: "produceTarget", prompt: "…", answer, alternatives });
const step = (exercise: Exercise, extra: Partial<ExerciseStep> = {}): ExerciseStep => ({ type: "exercise", stepId: "s1", exercise, ...extra });
/** What a learner enters to give the exercise's own right answer. */
const rightAnswer = (e: Exercise): Answer => (e.type === "wordBank" ? e.answer.map((t) => e.tokens.indexOf(t)) : e.type === "typeAnswer" ? e.answer : null);

describe("the rule a wrong answer broke", () => {
  test("is named for the mistake, with a mark for the sentence and not the sentence itself", () => {
    const [broken, ...more] = brokenRules("en-vi", typed("She works in a factory."), "She work in a factory.");
    expect(more).toEqual([]);
    expect(broken!.rule.id).toBe("en:rule:third-person-s");
    expect(broken!.ref).toMatch(/^[0-9a-f]{1,8}$/);
    // Another wrong try at the same task is the same mistake.
    expect(brokenRules("en-vi", typed("She works in a factory."), "she work in factory").every((b) => b.ref === broken!.ref)).toBe(true);
  });

  test("comes with the accepted answer it is about when the screen shows another one, and the shown one goes first", () => {
    const e = typed("I speak English.", ["I am speaking English."]);
    expect(brokenRules("en-vi", e, "I speaking English.")[0]).toMatchObject({ rule: { id: "en:rule:be-needed" }, near: "I am speaking English." });
    expect(brokenRules("en-vi", typed("She works here.", ["She is working here."]), "She work here.")[0]!.near).toBeUndefined();
  });

  test("never asks for a tile that is not on offer", () => {
    const tiles: Exercise = { type: "wordBank", id: "w", direction: "nativeToTarget", prompt: "Tôi là Minh.", tokens: ["Ich", "heiße", "Minh"], answer: ["Ich", "heiße", "Minh"], alternatives: [["Ich", "bin", "Minh"]] };
    expect(brokenRules("de-vi", tiles, [0, 2])).toEqual([]);
    expect(brokenRules("de-vi", { ...tiles, tokens: [...tiles.tokens, "bin"] }, [0, 2])[0]!.near).toBe("Ich bin Minh");
  });

  test("on every answer of the courses: a rule explains the shown answer, or its own answer is shown with it", async () => {
    let [shown, near] = [0, 0];
    for (const courseId of COURSES) {
      const items: Exercise[] = [];
      const walk = (x: unknown): void => {
        if (Array.isArray(x)) return x.forEach(walk);
        if (x === null || typeof x !== "object") return;
        if ("type" in x && "id" in x && (x.type === "wordBank" || x.type === "typeAnswer")) items.push(x as Exercise);
        Object.values(x).forEach(walk);
      };
      walk((await loadCourse(courseId)).pack);
      const { set } = grammarFor(courseId)!;
      const rules = languageRules(courseProfile(courseId).targetCode);
      for (const e of items) {
        const keys = acceptedSentences(e);
        // A Portuguese or Korean item can have hundreds of keys: a hundred of them, spread over the list, are taken apart.
        const some = keys.filter((_, i) => i % Math.ceil(keys.length / 100) === 0);
        const said: Answer[] = e.type === "wordBank" ? e.answer.map((_, p) => e.answer.flatMap((t, i) => (i === p ? [] : [e.tokens.indexOf(t)]))) : some.flatMap((k) => k.split(" ").map((_, i, w) => w.filter((_x, j) => j !== i).join(" ")));
        for (const answer of keys.length > 0 ? said : []) {
          const first = brokenRules(courseId, e, answer)[0];
          if (!first) continue;
          const key = first.near ?? keys[0]!;
          expect(detectRules(set, first.sentence, [key], rules).map((t) => t.ruleId)).toContain(first.rule.id);
          if (e.type === "wordBank") expect(key.split(" ").every((t) => e.tokens.includes(t) || e.tokens.some((x) => x.split(" ").includes(t)))).toBe(true);
          if (first.near === undefined) shown++;
          else near++;
        }
      }
    }
    expect(shown).toBeGreaterThan(100);
    expect(near).toBeGreaterThan(50);
  }, 120_000);

  test("in a text of the learner's own, a hundred sentences are one task, and the mark does not come from them", () => {
    const task = { type: "guidedWriting", id: "w1", modelAnswers: ["She works in a factory."] } as unknown as Exercise;
    const of = (text: string) => brokenRules("en-vi", task, { written: true, kind: "text", text } as never).map((b) => b.ref);
    expect(of("She work in a factory.").length).toBe(1);
    expect(of("she work in a factory")).toEqual(of("She work in a factory."));
    expect(of("She work in a factory.")).not.toEqual(brokenRules("en-vi", typed("She works in a factory."), "She work in a factory.").map((b) => b.ref));
  });

  test("is not guessed, and a course without rules has none", () => {
    expect(brokenRules("en-vi", typed("She works in a factory."), "I like green tea.")).toEqual([]);
    expect(brokenRules("en-vi", { ...typed("tea") as Extract<Exercise, { type: "typeAnswer" }>, mode: "listen" }, "teas")).toEqual([]);
    expect(brokenRules("pt-en", typed("Eu sou."), "Eu é.")).toEqual([]);
  });
});

describe("written again at once", () => {
  const broken = (courseId: string, e: Exercise, a: Answer) => brokenRules(courseId, e, a)[0]!;

  test("a typed answer: the same task again", () => {
    const e = typed("She works in a factory.");
    const repair = repairStep("en-vi", step(e, { phase: "mixed" }), 1, broken("en-vi", e, "She work in a factory."));
    expect(repair.exercise).toBe(e);
    expect(repair).toMatchObject({ stepId: "s1#write-1", phase: "mixed", rule: { id: "en:rule:third-person-s", kind: "repair", wrong: "She work in a factory." } });
  });

  test("a tapped word is not production: the whole sentence is typed, or built where the course does not type", () => {
    const fill: Exercise = { type: "fillBlank", id: "f", sentence: "She ___ in a factory.", translation: "Cô ấy làm việc ở nhà máy.", options: ["work", "works"], correct: 1 };
    expect(repairStep("en-vi", step(fill), 1, broken("en-vi", fill, 0)).exercise).toMatchObject({ type: "typeAnswer", mode: "produceTarget", prompt: fill.translation, answer: "She works in a factory." });
    const ja: Exercise = { type: "fillBlank", id: "j", sentence: "パン___食べます。", translation: "Tôi ăn bánh mì.", options: ["が", "を"], correct: 1 };
    const built = repairStep("ja-vi", step(ja), 1, broken("ja-vi", ja, 0)).exercise;
    expect(built.type).toBe("wordBank");
    expect(checkAnswer(built, rightAnswer(built), "ja-vi")).toBe(true);
  });

  test("every authored example, in every course: its right answer passes, its wrong one fails, and it is typed or built", () => {
    for (const courseId of COURSES) {
      for (const rule of grammarFor(courseId)!.rules) {
        rule.examples.forEach((example, i) => {
          const { exercise, wrong } = exampleExercise(courseId, rule, i);
          expect(checkAnswer(exercise, rightAnswer(exercise), courseId)).toBe(true);
          expect(wrong).toBe(example.wrong);
          if (exercise.type === "typeAnswer") expect(checkAnswer(exercise, wrong, courseId)).toBe(false);
          else if (exercise.type === "wordBank") expect(exercise.tokens.slice(0, exercise.answer.length)).not.toEqual(exercise.answer);
          expect(answerForms(exercise, rightAnswer(exercise)).map((f) => f.made)).not.toContain("chosen");
        });
      }
    }
  });
});

describe("in the session machine", () => {
  const e = typed("She works in a factory.");
  const start = (steps: ExerciseStep[], retryPolicy: "untilCorrect" | "none" = "untilCorrect") => sessionReducer(emptySessionState(), { type: "start", sessionId: "s", courseId: "en-vi", steps, retryPolicy });
  const answer = (s: SessionMachineState, value: Answer) => sessionReducer(sessionReducer(s, { type: "answer", value }), { type: "check" });
  const other = { ...step(typed("I am tired.")), stepId: "s2" };
  const wrongFirst = answer(start([step(e), other]), "She work in a factory.");
  const repair = repairStep("en-vi", step(e), 1, brokenRules("en-vi", e, "She work in a factory.")[0]!);
  const id = (s: SessionMachineState) => currentStep(s)?.stepId;

  test("the repair comes next, counts for nothing, and the exercise still returns at the end", () => {
    const repairing = sessionReducer(wrongFirst, { type: "continue", repair });
    expect(id(repairing)).toBe("s1#write-1");
    const written = answer(repairing, "She works in a factory.");
    expect(written.status).toBe("correct");
    for (const key of ["firstResults", "wrongCounts", "completedCount"] as const) expect(written[key]).toEqual(wrongFirst[key]);
    let s = sessionReducer(written, { type: "continue" });
    expect(id(s)).toBe("s2");
    s = sessionReducer(answer(s, "I am tired."), { type: "continue" });
    expect(id(s)).toBe("s1");
    s = sessionReducer(answer(s, "She works in a factory."), { type: "continue" });
    expect([s.finished, sessionProgress(s), isPerfect(s)]).toEqual([true, 1, false]);
  });

  test("a wrong repair is asked again at once, and nobody is held there", () => {
    let s = sessionReducer(wrongFirst, { type: "continue", repair });
    for (let i = 0; i < REPAIR_TRIES; i++) {
      expect(id(s)).toBe("s1#write-1");
      s = sessionReducer(answer(s, "She work in a factory."), { type: "continue" });
    }
    expect(id(s)).toBe("s2");
  });

  test("after a right answer, and where nothing is asked twice, no repair is taken", () => {
    const right = answer(start([step(e), other]), "She works in a factory.");
    expect(id(sessionReducer(right, { type: "continue", repair }))).toBe("s2");
    const scored = answer(start([step(e), other], "none"), "She work in a factory.");
    expect(id(sessionReducer(scored, { type: "continue", repair }))).toBe("s2");
  });

  test("a repair is no evidence for any card", () => {
    const cloze: Exercise = { type: "conjugationCloze", id: "c", sentence: "Elle ___ à Paris.", translation: "", verb: "être", cell: "x", answer: "est", alternatives: [] };
    const definition = { kind: "path", courseId: "fr-vi", evidenceSource: "lesson" } as SessionDefinition;
    expect(evidencePlanFor(definition, step(cloze))).not.toBeNull();
    expect(evidencePlanFor(definition, step(cloze, { rule: { id: "fr:rule:etre-avoir", wrong: "", kind: "repair" } }))).toBeNull();
  });
});

describe("the review of rules", () => {
  const ids = grammarFor("en-vi")!.rules.map((r) => r.id);
  const card = (reps: number, dueIn: number): FsrsCardState => ({ ...fsrsScheduler.initialCard(NOW + dueIn), reps });
  const notesOf = (rules: string[]): GrammarProgress => rules.reduce((n, rule, i) => noteHits(n, [{ rule, ref: "a" }, { rule, ref: "b" }], NOW - DAY + i), {});
  const plan = (cards: [string, FsrsCardState][], notes = notesOf(cards.map(([id]) => id))) => ({ courseId: "en-vi", now: NOW, notes, cards: Object.fromEntries(cards.map(([id, c]) => [`${id}|recognize`, c])) });
  const shape = (steps: ExerciseStep[]) => steps.map((s) => [s.rule!.kind, s.rule!.id, s.evidence!.srsRole]);

  test("one slip is not listed; open rules come first, then the latest mistake", () => {
    const notes = noteFixed(notesOf(ids.slice(0, 3)), ids[2]!, NOW);
    const rows = ruleRows({ ...plan([]), notes: noteHits(notes, [{ rule: ids[5]!, ref: "a" }], NOW) });
    expect(rows.map((r) => [r.rule.id, r.open])).toEqual([[ids[1]!, true], [ids[0]!, true], [ids[2]!, false]]);
  });

  test("a rule met fewer than twice is practised in a row; only its first sentence is a review, and only when due", () => {
    const steps = buildRuleSessionDefinition(plan([[ids[0]!, card(0, -1)], [ids[1]!, card(1, DAY)]])).steps as ExerciseStep[];
    expect(shape(steps)).toEqual([
      ["block", ids[0]!, "assessment"], ["block", ids[0]!, "practice"], ["block", ids[0]!, "practice"],
      ["block", ids[1]!, "practice"], ["block", ids[1]!, "practice"], ["block", ids[1]!, "practice"],
    ]);
    expect(new Set(steps.map((s) => s.exercise.id)).size).toBe(6);
  });

  test("two known rules are not mixed; from three on they are, no rule follows itself, and the first step says why", () => {
    const known = (n: number, dueIn = -1) => ids.slice(0, n).map((id): [string, FsrsCardState] => [id, card(RULE_MET, dueIn)]);
    expect((buildRuleSessionDefinition(plan(known(2))).steps as ExerciseStep[]).every((s) => s.rule!.kind === "block")).toBe(true);
    for (const n of [MIX_MIN, 4, 6]) {
      const steps = buildRuleSessionDefinition(plan(known(n))).steps as ExerciseStep[];
      expect(steps.length).toBe(Math.min(n, 4) * 2);
      expect(steps.every((s) => s.rule!.kind === "mixed")).toBe(true);
      expect(new Set(steps.map((s) => s.rule!.id)).size).toBeGreaterThanOrEqual(MIX_MIN);
      steps.slice(1).forEach((s, i) => expect(s.rule!.id).not.toBe(steps[i]!.rule!.id));
      expect(steps.map((s) => s.rule!.first === true)).toEqual(steps.map((_, i) => i === 0));
      expect(new Set(steps.map((s) => s.stepId)).size).toBe(steps.length);
    }
  });

  test("Today asks only when a rule is due; one due rule brings two others along as practice", () => {
    expect(todayRuleSteps(plan([[ids[0]!, card(0, DAY)]]))).toEqual([]);
    expect(shape(todayRuleSteps(plan([[ids[0]!, card(0, -1)]])))).toEqual([["block", ids[0]!, "assessment"], ["block", ids[0]!, "practice"]]);
    const three: [string, FsrsCardState][] = [[ids[0]!, card(3, 9 * DAY)], [ids[1]!, card(2, -1)], [ids[2]!, card(4, 5 * DAY)]];
    expect(shape(todayRuleSteps(plan(three)))).toEqual([["mixed", ids[1]!, "assessment"], ["mixed", ids[2]!, "practice"], ["mixed", ids[0]!, "practice"]]);
    expect(todayRuleSteps(plan(three.map(([id, c]) => [id, { ...c, due: NOW + DAY }])))).toEqual([]);
  });

  test("the picked rule brings all its sentences; a rule never broken twice brings nothing", () => {
    const p = plan([[ids[0]!, card(0, -1)]]);
    expect(buildRuleSessionDefinition({ ...p, only: ids[0]! }).steps.length).toBe(grammarFor("en-vi")!.rules[0]!.examples.length);
    expect(buildRuleSessionDefinition({ ...p, only: ids[1]! }).steps).toEqual([]);
  });

  test("the plan of Today without due rules is the plan it was; with them only their steps are added, before the finale", () => {
    const today = (ruleSteps?: ExerciseStep[]) => composeTodayFromSnapshot({ courseId: "en-vi", pack, completedLessons: {}, cards: {}, preset: "regular", now: NOW, day: "2026-12-22", ruleSteps });
    const usual = today();
    expect(today([])).toEqual(usual);
    const added = todayRuleSteps(plan([[ids[0]!, card(0, -1)]]));
    const withRules = today(added);
    expect(withRules.steps.filter((s) => !(s.type === "exercise" && s.rule))).toEqual(usual.steps);
    expect(withRules.steps.length).toBe(usual.steps.length + 2);
    // The word counts stay; the preview and the summary add the rule sentences.
    expect([withRules.reviewCount, withRules.newCount, withRules.ruleCount]).toEqual([usual.reviewCount, usual.newCount, 2]);
    expect(usual.ruleCount).toBeUndefined();
  });
});
