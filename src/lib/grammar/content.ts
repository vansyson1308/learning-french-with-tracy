/** P5e: the grammar rules of a course at run time (compiled from content/<lang>/grammar/taxonomy.json). No file, no rules. */
import { artifactsFor, memoByCourse } from "../content-registry";
import type { ExerciseStep } from "../session/types";

import { compileRuleSet, type RuleSet, type RuleSetSource } from "./detect";

export type RuleExample = {
  wrong: string;
  right: string;
  /** Other right sentences for the same meaning. */
  accept?: string[];
  native: string;
  /** Languages that are built, not typed (ja, zh, ko). */
  tiles?: { tokens: string[]; answer: string[]; alternatives?: string[][] };
};
export type GrammarRule = {
  id: string;
  conceptId: string;
  title: string;
  explain: string;
  /** Present when the mistake comes from how Vietnamese says it. */
  contrast?: { native: string; target: string; note: string };
  examples: RuleExample[];
};
export type Grammar = { rules: GrammarRule[]; byId: ReadonlyMap<string, GrammarRule>; set: RuleSet };

export const grammarFor = memoByCourse<Grammar | null>((courseId) => {
  const file = artifactsFor(courseId).grammar as (RuleSetSource & { rules: GrammarRule[] }) | undefined;
  if (file === undefined) return null;
  const rules: GrammarRule[] = file.rules;
  return { rules, byId: new Map(rules.map((r) => [r.id, r])), set: compileRuleSet(file) };
});

export const ruleFor = (courseId: string, ruleId: string): GrammarRule | undefined => grammarFor(courseId)?.byId.get(ruleId);
/** The rule a session step asks for, if it asks for one. */
export const ruleOfStep = (courseId: string, step: ExerciseStep): GrammarRule | undefined => (step.rule ? ruleFor(courseId, step.rule.id) : undefined);
