/**
 * P5e: what follows a broken rule. The rules a wrong answer broke (after the verdict; nothing here reaches grading), the
 * sentence the learner writes again at once, and the review steps of the rules that were broken twice.
 *
 * A rule met fewer than twice is practised on its own, several sentences in a row; from then on at least three rules come
 * mixed, so that the learner has to see which one a sentence needs (plan/research/EVIDENCE.md E31, E33). Pure: no store, no clock.
 */
import type { Answer } from "../grading";
import { serializeCardKey } from "../learning/card-key";
import type { FsrsCardState } from "../learning/scheduler";
import { courseProfile } from "../course-profile";
import { languageRules } from "../languages";
import { hashSeed, seededRng } from "../review-builder";
import type { ExerciseStep, SessionDefinition } from "../session/types";
import type { Exercise } from "../types";

import { acceptedSentences, answerForms } from "./answers";
import { grammarFor, type GrammarRule } from "./content";
import { detectRules } from "./detect";
import { isOpen, lastHit, sentenceRef, wantsCard, type GrammarProgress, type RuleNote } from "./progress";

export type BrokenRule = { rule: GrammarRule; /** For the store: which sentence, not what was written. */ ref: string; /** The learner's sentence, for the screen only. */ sentence: string; /** The accepted answer the rule was read from, when the screen shows another one. */ near?: string };

/** Rules a WRONG answer broke, at most two. Empty when the detectors cannot name the mistake for certain. */
export function brokenRules(courseId: string, exercise: Exercise, answer: Answer): BrokenRule[] {
  const grammar = grammarFor(courseId);
  if (!grammar) return [];
  // The plain rules of the language: the ones the detectors were checked with on every authored answer.
  const rules = languageRules(courseProfile(courseId).targetCode);
  const found = new Map<string, BrokenRule>();
  for (const form of answerForms(exercise, answer)) {
    // One task is one sentence, so a second try at it is the same mistake. The mark comes from the course, never from what
    // the learner wrote; a text of the learner's own counts once per task.
    const ref = sentenceRef(exercise.type === "guidedWriting" ? exercise.id : form.keys[0]!);
    for (const tag of detectRules(grammar.set, form.answer, form.keys, rules)) {
      const rule = grammar.byId.get(tag.ruleId);
      if (rule && !found.has(rule.id)) found.set(rule.id, { rule, ref, sentence: form.answer, ...(tag.key === form.keys[0] ? {} : { near: tag.key }) });
    }
  }
  return [...found.values()].slice(0, 2);
}

/** Tiles in an order that depends on the exercise only and never shows the answer. */
function mixedTiles(tokens: readonly string[], answer: readonly string[], id: string): string[] {
  const rng = seededRng(hashSeed(id));
  const out = [...tokens];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return answer.every((t, i) => out[i] === t) ? [...out.slice(1), out[0]!] : out;
}

/** One reviewed example of a rule as an exercise the learner types, or builds where the course has no typed sentences. */
export function exampleExercise(courseId: string, rule: GrammarRule, index: number): { exercise: Exercise; wrong: string } {
  const at = index % rule.examples.length;
  const example = rule.examples[at]!;
  const id = `${courseId}:${rule.id.split(":").slice(1).join("-")}-e${at + 1}`;
  const exercise: Exercise = example.tiles
    ? { type: "wordBank", id, direction: "nativeToTarget", prompt: example.native, ...example.tiles, tokens: mixedTiles(example.tiles.tokens, example.tiles.answer, id) }
    : { type: "typeAnswer", id, mode: "produceTarget", prompt: example.native, answer: example.right, alternatives: example.accept ?? [] };
  return { exercise, wrong: example.wrong };
}

/** What the learner writes after the correction: the same sentence, typed or built; an example of the rule when only a word was tapped. */
function repairExercise(courseId: string, exercise: Exercise, broken: BrokenRule): { exercise: Exercise; wrong: string } {
  if (exercise.type === "typeAnswer" || exercise.type === "wordBank" || exercise.type === "conjugationCloze") return { exercise, wrong: broken.sentence };
  const typed = (prompt: string): Exercise => ({ type: "typeAnswer", id: `${exercise.id}-write`, mode: "produceTarget", prompt, answer: acceptedSentences(exercise)[0]!, alternatives: [] });
  if (grammarFor(courseId)?.set.unit === "word") {
    if (exercise.type === "fillBlank") return { exercise: typed(exercise.translation), wrong: broken.sentence };
    if (exercise.type === "articleSelect") return { exercise: typed(exercise.gloss), wrong: broken.sentence };
  }
  return exampleExercise(courseId, broken.rule, hashSeed(exercise.id));
}

export function repairStep(courseId: string, step: ExerciseStep, attempt: number, broken: BrokenRule): ExerciseStep {
  const { exercise, wrong } = repairExercise(courseId, step.exercise, broken);
  return { type: "exercise", stepId: `${step.stepId}#write-${attempt}`, exercise, rule: { id: broken.rule.id, wrong, kind: "repair" }, ...(step.phase ? { phase: step.phase } : {}) };
}

/** Fewer than this many reviews: the rule is still practised on its own. */
export const RULE_MET = 2;
/** Mixing needs something to tell apart. */
export const MIX_MIN = 3;

export type RulePlan = { courseId: string; cards: Readonly<Record<string, FsrsCardState>> | undefined; notes: GrammarProgress; now: number };
type Limits = { blocks: number; perBlock: number; mixed: number; perMixed: number };
const SESSION: Limits = { blocks: 2, perBlock: 3, mixed: 4, perMixed: 2 };
const TODAY: Limits = { blocks: 1, perBlock: 2, mixed: 3, perMixed: 1 };

export type RuleRow = { rule: GrammarRule; note: RuleNote | undefined; card: FsrsCardState | undefined; due: boolean; open: boolean };

/** The rules broken in two different sentences: open ones first, the latest mistake first. */
export function ruleRows({ courseId, cards, notes, now }: RulePlan): RuleRow[] {
  return (grammarFor(courseId)?.rules ?? [])
    .flatMap((rule): RuleRow[] => {
      const note = notes[rule.id];
      const card = cards?.[serializeCardKey({ itemId: rule.id, skill: "recognize" })];
      return card || wantsCard(note) ? [{ rule, note, card, due: !card || card.due <= now, open: note !== undefined && isOpen(note) }] : [];
    })
    .sort((a, b) => Number(b.open) - Number(a.open) || (b.note ? lastHit(b.note) : 0) - (a.note ? lastHit(a.note) : 0));
}

function reviewStep(courseId: string, row: RuleRow, turn: number, kind: "block" | "mixed", first: boolean): ExerciseStep {
  const { exercise, wrong } = exampleExercise(courseId, row.rule, (row.card?.reps ?? 0) + turn);
  return {
    type: "exercise",
    stepId: `${row.rule.id}#${kind}-${turn}`,
    exercise,
    // The first sentence of a due rule is its review. It comes without the rule's name; the others are practice.
    evidence: { itemId: row.rule.id, srsRole: turn === 0 && row.due ? "assessment" : "practice" },
    rule: { id: row.rule.id, wrong, kind, ...(first ? { first: true as const } : {}) },
  };
}

function stepsFor(plan: RulePlan, limits: Limits, dueOnly: boolean): ExerciseStep[] {
  const { courseId } = plan;
  const rows = ruleRows(plan);
  const dueFirst = (list: RuleRow[]) => [...list].sort((a, b) => Number(b.due) - Number(a.due) || (a.card?.due ?? 0) - (b.card?.due ?? 0));
  const known = dueFirst(rows.filter((r) => (r.card?.reps ?? 0) >= RULE_MET));
  const mixes = known.length >= MIX_MIN;
  const alone = dueFirst(rows.filter((r) => !mixes || (r.card?.reps ?? 0) < RULE_MET))
    .filter((r) => r.due || !dueOnly)
    .slice(0, limits.blocks);
  const mixed = mixes && (known[0]!.due || !dueOnly) ? known.slice(0, limits.mixed) : [];
  const steps = alone.flatMap((row) => Array.from({ length: limits.perBlock }, (_, turn) => reviewStep(courseId, row, turn, "block", false)));
  for (let turn = 0; turn < limits.perMixed; turn++) {
    // Each round starts one rule later, so the order is no cue; with three rules or more no rule follows itself.
    const round = [...mixed.slice(turn), ...mixed.slice(0, turn)];
    steps.push(...round.map((row, i) => reviewStep(courseId, row, turn, "mixed", turn === 0 && i === 0)));
  }
  return steps;
}

/** A few rule steps for Today: only when a rule is due. */
export const todayRuleSteps = (plan: RulePlan): ExerciseStep[] => stepsFor(plan, TODAY, true);

/** The session behind "Lỗi thường gặp của bạn": every rule there, or the one the learner picked. */
export function buildRuleSessionDefinition(plan: RulePlan & { only?: string }): SessionDefinition {
  const row = plan.only === undefined ? undefined : ruleRows(plan).find((r) => r.rule.id === plan.only);
  const steps = plan.only === undefined ? stepsFor(plan, SESSION, false) : row ? row.rule.examples.map((_, turn) => reviewStep(plan.courseId, row, turn, "block", false)) : [];
  return { kind: "review", courseId: plan.courseId, lessonId: "rules", steps, completion: "practice", evidenceSource: "review", trackMistakes: false, allowUndo: false };
}
