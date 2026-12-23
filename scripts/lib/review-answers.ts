/**
 * Runs a course's own graders over a typed, tapped, spoken or written answer (D-10 review; scripts/grade-answers.ts).
 * <id> is a lesson exercise, a checkpoint / placement / exam item, a speech item, a writing task, or a scenario node
 * "<scenarioId>/<nodeId>". Word bank answers are the sentence built from the tiles; a form task takes a JSON object
 * {"fieldId": "value"}; a select item takes the option text. Reads the promoted course content; no second grading logic.
 * `root` reads a draft instead: "content/pt/_drafts/staged/" holds the staged layer of a course that is not in the app yet.
 */
import { existsSync, readdirSync, readFileSync } from "fs";

import { loadCourse } from "../../src/lib/course-bundle";
import { checkAnswer, evaluateWrittenAnswer } from "../../src/lib/grading";
import { matchIntent } from "../../src/lib/interaction/machine";
import { languageRulesForCourse } from "../../src/lib/languages";
import { evaluateGuidedWriting } from "../../src/lib/writing/rubric";
import { gradeSpokenAttempt } from "../../src/lib/speech/grader";
import { buildPlugin } from "./languages";
import { buildKnownVocabulary } from "./writing";

 

export type ReviewGrader = { show: (id: string) => unknown; grade: (id: string, answer: string) => string };

/** "true" / "false" for exercises and speech, the intent (or "no match") for a scenario node, "true" for a written answer that meets the rubric. */
export async function reviewGrader(courseId: string, root = ""): Promise<ReviewGrader> {
  if (!root) await loadCourse(courseId);
  const [target, native] = courseId.split("-");
  const J = (p: string) => JSON.parse(readFileSync(p, "utf8"));
  const C = courseId;
  const rules = languageRulesForCourse(C);
  const map = new Map<string, any>();
  for (const s of J(`${root}content/courses/${courseId}.json`).sections) for (const u of s.units) for (const l of u.lessons) for (const e of l.exercises) map.set(e.id, e);
  const walk = (x: any) => { if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === "object") { if (typeof x.id === "string" && x.exercise) map.set(x.id, { ...x.exercise, __item: x.id }); if (typeof x.id === "string" && x.type && !map.has(x.id)) map.set(x.id, x); Object.values(x).forEach(walk); } };
  const base = `${root}content/${target}`;
  const exams = existsSync(`${base}/exam`) ? readdirSync(`${base}/exam`).filter((f) => f.endsWith(".json")).map((f) => `exam/${f}`) : [];
  for (const f of ["assessment/checkpoints.json", "assessment/placement.json", ...exams]) walk(J(`${base}/${f}`));
  const speech = new Map<string, any>(J(`${base}/speech/items.json`).items.map((i: any) => [i.id, i]));
  const writing = new Map<string, any>(J(`${base}/writing/tasks.json`).tasks.map((i: any) => [i.id, i]));
  const scen = new Map<string, any>(J(`${base}/interaction/scenarios.json`).scenarios.map((i: any) => [i.id, i]));
  // The words of a draft are not compiled yet, so they are read here; a promoted course has them in its writing artifact.
  const draftWords = root ? new Set(buildKnownVocabulary({ plugin: buildPlugin(target), lexicon: J(`${base}/lexicon/lexemes.json`), paradigms: J(`${base}/pedagogy/paradigms.json`) })) : null;
  function resolve(id: string): any {
    if (id.includes("/")) { const [s, n] = id.split("/"); const sc = scen.get(s); const nodes = sc.nodes; return { kind: "node", node: Array.isArray(nodes) ? nodes.find((x: any) => x.id === n) : { id: n, ...nodes[n] } }; }
    if (speech.has(id)) return { kind: "speech", item: speech.get(id) };
    if (writing.has(id)) return { kind: "writing", item: writing.get(id) };
    const e = map.get(id);
    if (!e) throw new Error("unknown id " + id);
    if (e.speechItemId) return { kind: "speech", item: speech.get(e.speechItemId) };
    if (e.writingTaskId) return { kind: "writing", item: writing.get(e.writingTaskId) };
    return { kind: "ex", ex: { alternatives: [], ...e } };
  }
  function grade(id: string, a: string): string {
    const r = resolve(id);
    if (r.kind === "speech") return String(gradeSpokenAttempt({ finalTranscript: a, alternatives: [] }, { acceptedVariants: r.item.acceptedVariants, requiredConcepts: r.item.requiredConcepts, refusedConcepts: r.item.refusedConcepts }, rules).correct);
    if (r.kind === "node") return matchIntent(r.node, { finalTranscript: a, alternatives: [] }, rules)?.intent ?? "no match";
    if (r.kind === "writing") {
      const t = r.item; const form = !!t.formFields;
      const ex: any = form ? { type: "simpleForm", ...t, fields: t.formFields.map((f: any) => ({ ...f, label: f.label?.[native] ?? f.label })) } : { type: "guidedWriting", writingMode: t.mode, ...t, instruction: t.instruction?.[native] ?? t.instruction, cueFacts: (t.cueFacts ?? []).map((c: any) => ({ label: c.label?.[native] ?? c.label, value: c.value?.[native] ?? c.value })) };
      if (draftWords && !form) return String(evaluateGuidedWriting({ rules, targetLanguage: target, text: a, rubric: ex.rubric, promptText: [ex.instruction, ...ex.cueFacts.flatMap((c: any) => [c.label, c.value])].join(" "), knownVocabulary: draftWords, mode: ex.writingMode }).verdict === "meets_rubric");
      const v = evaluateWrittenAnswer(ex, (form ? { written: true, kind: "form", values: Object.fromEntries(t.formFields.map((f: any, i: number) => [f.id, JSON.parse(a)[i] ?? ""])) } : { written: true, kind: "text", text: a }) as any, C);
      return String(v?.verdict === "meets_rubric");
    }
    const e = r.ex;
    if (Array.isArray(e.options)) { const i = e.options.findIndex((o: any) => (o.text ?? o) === a); return i < 0 ? "not an option" : String(i === e.correct); }
    if (e.type === "wordBank") {
      const words = e.tokens.map((t: string) => t.replace(/\s+/g, ""));
      const build = (rest: string, used: number[]): number[][] =>
        rest === "" ? [used] : words.flatMap((w: string, i: number) => (used.includes(i) || !rest.startsWith(w) ? [] : build(rest.slice(w.length), [...used, i])));
      const lines = build(a.replace(/\s+/g, ""), []);
      return lines.length ? String(lines.some((idx) => checkAnswer(e, idx as any, C))) : "cannot be built from the tiles";
    }
    return String(checkAnswer(e, a as any, C));
  }
  return { show: resolve, grade };
}
