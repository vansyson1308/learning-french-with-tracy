/**
 * P5e: what the learner said with an answer, as a whole target-language sentence beside every accepted one, so the rule
 * detectors (./detect.ts) can compare them.
 *
 * Only answers in the TARGET language have a form here. Translations into the learner's language, listening items,
 * dictation (a spelling task) and matching have none. Speech has none either: a recogniser rewrites what was said, and a
 * transcript is never kept (CLAUDE.md rule 7).
 */
import type { Answer } from "../grading";
import type { Exercise } from "../types";

/** How the learner made the answer. A chosen option may SHOW a rule, but only a typed or tiled one is production. */
export type AnswerMade = "typed" | "tiles" | "chosen";
export type AnswerForms = { answer: string; keys: string[]; made: AnswerMade };

const BLANK = "___";

/** The sentence with its blank filled; an elided article joins the next word (L' + eau = L'eau). */
export function fillSentence(sentence: string, filler: string): string {
  const at = sentence.indexOf(BLANK);
  if (at < 0) return filler;
  const tail = sentence.slice(at + BLANK.length);
  return `${sentence.slice(0, at)}${filler}${/['’]$/.test(filler) ? tail.trimStart() : tail}`;
}

const withArticle = (article: string, noun: string) => (/['’]$/.test(article) ? `${article}${noun}` : `${article} ${noun}`);

/** Sentences of a text the learner wrote (guided writing). */
export function sentencesOf(text: string): string[] {
  return text.split(/(?<=[.!?。！？])\s*|\n+/u).map((s) => s.trim()).filter((s) => s.length > 0);
}

/** Every accepted target-language sentence of an exercise; empty when it asks for none. */
export function acceptedSentences(exercise: Exercise): string[] {
  switch (exercise.type) {
    case "typeAnswer":
      return exercise.mode === "produceTarget" ? [exercise.answer, ...(exercise.alternatives ?? [])] : [];
    case "wordBank":
      return exercise.direction === "nativeToTarget" ? [exercise.answer, ...(exercise.alternatives ?? [])].map((tokens) => tokens.join(" ")) : [];
    case "fillBlank":
      return [fillSentence(exercise.sentence, exercise.options[exercise.correct] ?? "")];
    case "conjugationCloze":
      return [exercise.answer, ...(exercise.alternatives ?? [])].map((form) => fillSentence(exercise.sentence, form));
    case "articleSelect":
      return [withArticle(exercise.articles[exercise.correct] ?? "", exercise.noun)];
    case "select":
      return exercise.mode === "nativeToTarget" ? [exercise.options[exercise.correct]?.text ?? ""] : [];
    case "guidedWriting":
      return exercise.modelAnswers.flatMap(sentencesOf);
    default:
      return [];
  }
}

function buildable(exercise: Extract<Exercise, { type: "wordBank" }>): string[][] {
  const count = (tokens: readonly string[], token: string) => tokens.filter((t) => t === token).length;
  return [exercise.answer, ...(exercise.alternatives ?? [])].filter((tokens) => tokens.every((t) => count(tokens, t) <= count(exercise.tokens, t)));
}

/** The sentences the learner made (several only for a text of their own). Empty = nothing to compare. */
export function answerForms(exercise: Exercise, answer: Answer): AnswerForms[] {
  const keys = acceptedSentences(exercise);
  if (keys.length === 0 || answer === null) return [];
  const one = (text: string | undefined, made: AnswerMade): AnswerForms[] => (text === undefined || text.trim() === "" ? [] : [{ answer: text, keys, made }]);
  switch (exercise.type) {
    case "typeAnswer":
      return typeof answer === "string" ? one(answer, "typed") : [];
    case "conjugationCloze":
      return typeof answer === "string" && answer.trim() !== "" ? one(fillSentence(exercise.sentence, answer), "typed") : [];
    case "wordBank":
      // Only what these tiles can build: a rule may not ask for a word that is not on offer.
      return Array.isArray(answer) ? one(answer.map((i) => exercise.tokens[i] ?? "").join(" "), "tiles").map((form) => ({ ...form, keys: buildable(exercise).map((tokens) => tokens.join(" ")) })) : [];
    case "fillBlank":
      return typeof answer === "number" && exercise.options[answer] !== undefined ? one(fillSentence(exercise.sentence, exercise.options[answer]!), "chosen") : [];
    case "articleSelect":
      return typeof answer === "number" && exercise.articles[answer] !== undefined ? one(withArticle(exercise.articles[answer]!, exercise.noun), "chosen") : [];
    case "select":
      return typeof answer === "number" ? one(exercise.options[answer]?.text, "chosen") : [];
    case "guidedWriting":
      return typeof answer === "object" && "written" in answer && answer.kind === "text" ? sentencesOf(answer.text).flatMap((s) => one(s, "typed")) : [];
    default:
      return [];
  }
}
