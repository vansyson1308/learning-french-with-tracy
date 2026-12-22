import type { DictationExercise, Exercise, GuidedWritingExercise, SimpleFormExercise } from "./types";

import { courseProfile } from "./course-profile";
import { languageRulesForCourse } from "./languages";
import { normalizeLenientLatin, normalizeStrictLatin } from "./languages/base";
import { alignedMatchKind, bestMatchKind } from "./languages/reading-input";
import type { LanguageRules } from "./languages/types";
import { gradeSpokenAttempt } from "./speech/grader";
import { knownVocabulary } from "./writing/content";
import {
  evaluateGuidedWriting,
  evaluateSimpleForm,
  type WritingEvaluation,
} from "./writing/rubric";

export type Status = "none" | "correct" | "wrong";

/**
 * A finished speech attempt as a submittable answer (P8 §12): the
 * recognizer's FINAL n-best transcripts, plus whether practice assistance
 * (contextual bias, a revealed target) was active when it was recorded —
 * consumed by the evidence layer, never by grading itself.
 */
export type SpokenAnswer = {
  spoken: true;
  finalTranscript: string;
  alternatives: string[];
  assisted: boolean;
};

/**
 * A written-production submission (P9 §14): free text for guidedWriting,
 * per-field values for simpleForm. Grading itself is the deterministic
 * tri-state rubric engine; the boolean checkAnswer contract maps
 * meets_rubric → true and everything else → false, while scored surfaces
 * read the full evaluation to route insufficiently_scorable to the
 * no-evidence path (§17).
 */
export type WrittenAnswer =
  | { written: true; kind: "text"; text: string }
  | { written: true; kind: "form"; values: Record<string, string> };

/**
 * A finished interaction scenario as a submittable answer (P9 §36-37):
 * the deterministic engine's whole-scenario result. "Correct" means the
 * communicative goal was met AND every scored turn matched on its first
 * judged final; an unfinished (technically incomplete) run is routed to
 * the no-evidence skip path by scored surfaces, never graded.
 */
export type InteractionAnswer = {
  interaction: true;
  goalMet: boolean;
  passedFirstTry: boolean;
  scoredTurns: number;
  matchedFirstTry: number;
  supportUsed: number;
  repairMoves: number;
  technicallyIncomplete: boolean;
};

export type Answer =
  | number
  | number[]
  | string
  | SpokenAnswer
  | WrittenAnswer
  | InteractionAnswer
  | null;

export function isSpokenAnswer(answer: Answer): answer is SpokenAnswer {
  return (
    typeof answer === "object" &&
    answer !== null &&
    !Array.isArray(answer) &&
    (answer as { spoken?: unknown }).spoken === true
  );
}

export function isInteractionAnswer(answer: Answer): answer is InteractionAnswer {
  return (
    typeof answer === "object" &&
    answer !== null &&
    !Array.isArray(answer) &&
    (answer as { interaction?: unknown }).interaction === true
  );
}

export function isWrittenAnswer(answer: Answer): answer is WrittenAnswer {
  return (
    typeof answer === "object" &&
    answer !== null &&
    !Array.isArray(answer) &&
    (answer as { written?: unknown }).written === true
  );
}

/** Full tri-state evaluation for a writing step (renderer + scored routing). */
export function evaluateWrittenAnswer(
  exercise: GuidedWritingExercise | SimpleFormExercise,
  answer: Answer,
  courseId: string
): WritingEvaluation | null {
  if (!isWrittenAnswer(answer)) return null;
  const rules = languageRulesForCourse(courseId);
  const targetLanguage = courseProfile(courseId).targetLanguage;
  if (exercise.type === "guidedWriting") {
    if (answer.kind !== "text") return null;
    return evaluateGuidedWriting({
      rules,
      targetLanguage,
      text: answer.text,
      rubric: exercise.rubric,
      promptText: [
        exercise.instruction,
        ...(exercise.cueFacts ?? []).flatMap((cue) => [cue.label, cue.value]),
      ].join(" "),
      knownVocabulary: knownVocabulary(courseId),
      mode: exercise.writingMode,
    });
  }
  if (answer.kind !== "form") return null;
  return evaluateSimpleForm({
    rules,
    targetLanguage,
    values: answer.values,
    fields: exercise.fields,
    rubric: exercise.rubric,
  });
}

/**
 * Generic lenient typed-answer form (the Latin defaults every plugin
 * inherits; French-identical). Session grading goes through the course's
 * language rules — this export stays for callers without a course.
 */
export function normalize(text: string) {
  return normalizeLenientLatin(text);
}

/**
 * STRICT comparison for grammar production (conjugationCloze, dictation):
 * apostrophe/space variants unified and case-insensitive, but accents and
 * exact inflection are preserved — "mange" ≠ "mangé" ≠ "manges" here.
 */
/** Sentence punctuation (Latin, Spanish inverted marks, guillemets, CJK), collapsed spaces. */
function stripPunctuation(text: string): string {
  return text.replace(/[.,!?\u00BF\u00A1;:"\u3001\u3002\uFF01\uFF1F\u00AB\u00BB\u201C\u201D\u2026]/g, "").replace(/\s+/g, " ").trim();
}

/**
 * Typed-answer equality under the course's lenient form, or under the
 * language's alternate lenient form when it has one (D-10 review, German:
 * "schoen" = "schön"; English: "a flat" for the key "an apartment"). Other languages compare exactly as before.
 */
function lenientEquals(rules: LanguageRules, a: string, b: string): boolean {
  return lenientMatch(rules, a, b) !== null;
}

/**
 * How typed text `b` matches key `a`: in the target script ("script":
 * the lenient or alternate form, or a same-script alignment such as an
 * English variety), ONLY through the plugin's reading notation ("reading":
 * ja kana for a kanji key, zh pinyin for a hanzi key — P4b), or not at all.
 */
function lenientMatch(rules: LanguageRules, a: string, b: string): "script" | "reading" | null {
  const key = rules.normalizeLenient(a);
  const attempt = rules.normalizeLenient(b);
  if (key === attempt) return "script";
  const alternate = rules.normalizeLenientAlternate;
  if (alternate !== undefined && alternate(a) === alternate(b)) return "script";
  if (rules.alignAnswerToKey?.(attempt, key) === key) return alignedMatchKind(rules);
  return null;
}

/** Whether the P4b guard applies: the course's plugin declares a reading notation and its profile does not count it as production. */
function readingInputGuarded(courseId: string): boolean {
  if (courseId === "") return false;
  return languageRulesForCourse(courseId).readingInput !== undefined && courseProfile(courseId).readingInputIsProduction !== true;
}

/**
 * P4b evidence guard: a typed answer accepted ONLY because it spells the
 * key in the reading notation (kana for 学生, pinyin for 汉语) is practice —
 * the learner sees it accepted, but it is never production evidence: the
 * session withholds its first-attempt result (scored surfaces then have no
 * evidence for the item) and the evidence plan drops to "practice". A
 * course profile with `readingInputIsProduction` opts out. Latin-script
 * plugins declare no reading notation, so this is always false for them.
 *
 * Writing (guided writing, simple forms): the rubric's verdict is ONE
 * result for the whole task, so a task that meets its rubric while any
 * slot was realized only through the reading notation is reading-only as a
 * whole (the slot-level scoring view is productionWritingEvaluation).
 */
export function readingOnlyAnswer(exercise: Exercise, answer: Answer, courseId: string): boolean {
  if (!readingInputGuarded(courseId)) return false;
  if (exercise.type === "guidedWriting" || exercise.type === "simpleForm") {
    const evaluation = evaluateWrittenAnswer(exercise, answer, courseId);
    return evaluation?.verdict === "meets_rubric" && evaluation.readingOnlySlotIds !== undefined;
  }
  const rules = languageRulesForCourse(courseId);
  let keys: string[];
  let attempt: string;
  if (exercise.type === "typeAnswer" && typeof answer === "string") {
    keys = [exercise.answer, ...exercise.alternatives];
    attempt = answer;
  } else if (exercise.type === "wordBank" && Array.isArray(answer)) {
    keys = [exercise.answer, ...(exercise.alternatives ?? [])].map((a) => a.join(" "));
    attempt = answer.map((i) => exercise.tokens[i]).join(" ");
  } else return false;
  return bestMatchKind(keys.map((k) => lenientMatch(rules, k, attempt))) === "reading";
}

/**
 * The SCORING view of a writing evaluation (P4b): slots realized only
 * through the reading notation earn nothing — per slot, because message
 * points score per slot. Under the profile opt-out, for Latin-script
 * courses, and whenever no slot was matched that way, this is the
 * evaluation itself. The learner-facing verdict and feedback are the plain
 * evaluateWrittenAnswer result.
 */
export function productionWritingEvaluation(
  exercise: GuidedWritingExercise | SimpleFormExercise,
  answer: Answer,
  courseId: string
): WritingEvaluation | null {
  const evaluation = evaluateWrittenAnswer(exercise, answer, courseId);
  const readingOnly = evaluation?.readingOnlySlotIds;
  if (!evaluation || readingOnly === undefined || !readingInputGuarded(courseId)) return evaluation;
  return { ...evaluation, matchedSlotIds: evaluation.matchedSlotIds.filter((id) => !readingOnly.includes(id)) };
}

/**
 * How a dictation answer matches one of its keys. Dictation shares the strict
 * contract (P7 §63): orthographic decoding is the construct, so accents and
 * exact forms matter; punctuation is not part of it (D-10 review: "¡Hola!" for
 * "hola"). "exact": as written. "script" (QC 2026-11-05 §1.1): only through
 * the plugin's other accepted script (zh: traditional characters of the key's
 * words) — correct, and the screen shows `key`, the taught form. null: wrong.
 */
export function dictationMatch(
  exercise: DictationExercise,
  answer: string,
  rules: LanguageRules
): { kind: "exact" | "script"; key: string } | null {
  const fold = (s: string) => stripPunctuation(rules.normalizeStrict(s));
  const keys = [exercise.answer, ...exercise.alternatives];
  const attempt = fold(answer);
  const exact = keys.find((k) => fold(k) === attempt);
  if (exact !== undefined) return { kind: "exact", key: exact };
  const align = rules.alignScriptToKey;
  const script = align === undefined ? undefined : keys.find((k) => align(attempt, fold(k)) === fold(k));
  return script === undefined ? null : { kind: "script", key: script };
}

/** The simplified (taught-script) key to show under a dictation answer accepted in another script; null otherwise. */
export function dictationScriptNote(exercise: DictationExercise, answer: Answer, courseId: string): string | null {
  if (typeof answer !== "string") return null;
  const match = dictationMatch(exercise, answer, languageRulesForCourse(courseId));
  return match?.kind === "script" ? match.key : null;
}

export function strictEquals(a: string, b: string, courseId?: string): boolean {
  const fold = courseId === undefined ? normalizeStrictLatin : languageRulesForCourse(courseId).normalizeStrict;
  return fold(a) === fold(b);
}

/**
 * Grade a submitted answer under the course's language rules. `courseId`
 * "" (bare reducer tests) falls back to the Latin defaults, which are
 * identical to the French rules for every typed-answer comparison.
 */
export function checkAnswer(exercise: Exercise, answer: Answer, courseId: string): boolean {
  const rules = languageRulesForCourse(courseId);
  switch (exercise.type) {
    case "select":
    case "fillBlank":
    case "articleSelect":
      return answer === exercise.correct;
    case "wordBank": {
      if (!Array.isArray(answer)) return false;
      const attempt = answer.map((i) => exercise.tokens[i]).join(" ");
      // D-10 review: another correct sentence the same tiles build may be authored as an alternative.
      return [exercise.answer, ...(exercise.alternatives ?? [])].some((a) => lenientEquals(rules, a.join(" "), attempt));
    }
    case "typeAnswer": {
      if (typeof answer !== "string") return false;
      const keys = [exercise.answer, ...exercise.alternatives];
      // D-10 owner decision: an item that asks for one script compares inside it (ja: ぱん is not パン). The validator
      // allows the flag only where the plugin has the form.
      const script = exercise.script;
      const inScript = rules.normalizeLenientInScript;
      if (script !== undefined && inScript !== undefined) {
        const attempt = inScript(answer, script);
        return keys.some((a) => inScript(a, script) === attempt);
      }
      return keys.some((a) => lenientEquals(rules, a, answer));
    }
    case "conjugationCloze":
      if (typeof answer !== "string") return false;
      return [exercise.answer, ...exercise.alternatives].some((a) => rules.normalizeStrict(a) === rules.normalizeStrict(answer));
    case "dictation":
      return typeof answer === "string" && dictationMatch(exercise, answer, rules) !== null;
    case "listeningComprehension":
    case "readingComprehension":
      return answer === exercise.correct;
    case "match":
      return answer === "done";
    case "speakRepetition":
    case "speakProduction":
      // Deterministic spoken grading (P8 §12) over the FINAL n-best only.
      if (!isSpokenAnswer(answer)) return false;
      return gradeSpokenAttempt(
        answer,
        {
          acceptedVariants: exercise.acceptedVariants,
          requiredConcepts: exercise.requiredConcepts,
          refusedConcepts: exercise.refusedConcepts,
        },
        rules
      ).correct;
    case "guidedWriting":
    case "simpleForm":
      // Tri-state collapses honestly here: only meets_rubric is "correct";
      // insufficiently_scorable is routed to no-evidence by the scored
      // surfaces BEFORE this boolean is recorded (§17).
      return evaluateWrittenAnswer(exercise, answer, courseId)?.verdict === "meets_rubric";
    case "interactionScenario":
      // §37: goal met AND clean first-judgment turns; incomplete runs are
      // never graded (scored surfaces skip them before this boolean).
      return (
        isInteractionAnswer(answer) &&
        !answer.technicallyIncomplete &&
        answer.goalMet &&
        answer.passedFirstTry
      );
  }
}

export function correctAnswerText(exercise: Exercise): string {
  switch (exercise.type) {
    case "select":
      return exercise.options[exercise.correct].text;
    case "fillBlank":
      return exercise.sentence.replace("___", exercise.options[exercise.correct]);
    case "articleSelect":
      return `${exercise.articles[exercise.correct]} ${exercise.noun}`;
    case "wordBank":
      return exercise.answer.join(" ");
    case "typeAnswer":
      return exercise.answer;
    case "conjugationCloze":
      return exercise.sentence.replace("___", exercise.answer);
    case "dictation":
      return exercise.answer;
    case "listeningComprehension":
    case "readingComprehension":
      return exercise.options[exercise.correct].text;
    case "match":
      return "";
    case "speakRepetition":
    case "speakProduction":
      return exercise.target;
    case "guidedWriting":
    case "simpleForm":
      return exercise.modelAnswers[0];
    case "interactionScenario":
      return ""; // there is no single "correct sentence" for a conversation
  }
}

export function answerIsReady(exercise: Exercise, answer: Answer): boolean {
  switch (exercise.type) {
    case "select":
    case "fillBlank":
    case "articleSelect":
      return typeof answer === "number";
    case "wordBank":
      return Array.isArray(answer) && answer.length > 0;
    case "typeAnswer":
    case "conjugationCloze":
    case "dictation":
      return typeof answer === "string" && answer.trim().length > 0;
    case "listeningComprehension":
    case "readingComprehension":
      return typeof answer === "number";
    case "match":
      return answer === "done";
    case "speakRepetition":
    case "speakProduction":
      return isSpokenAnswer(answer);
    case "guidedWriting":
      return (
        isWrittenAnswer(answer) && answer.kind === "text" && answer.text.trim().length > 0
      );
    case "simpleForm":
      return (
        isWrittenAnswer(answer) &&
        answer.kind === "form" &&
        Object.values(answer.values).some((v) => v.trim().length > 0)
      );
    case "interactionScenario":
      // The step resolves only when the scenario reached a terminal.
      return isInteractionAnswer(answer) && !answer.technicallyIncomplete;
  }
}
