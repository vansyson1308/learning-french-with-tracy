/**
 * Deterministic writing rubric engine (P9 §16-§19).
 *
 * Grades GUIDED written production locally, with three honest outcomes:
 *
 *   meets_rubric            — every authored communicative requirement is
 *                             demonstrably present;
 *   does_not_meet_rubric    — the engine can point at a concrete, named
 *                             failure (missing slot, too short, no clause,
 *                             prompt copy);
 *   insufficiently_scorable — the engine genuinely cannot classify the
 *                             response safely (empty, or not recognizably
 *                             French). In scored contexts this is
 *                             INSUFFICIENT EVIDENCE, never failure (§17).
 *
 * Everything checked here is authored in the task's rubric. The engine
 * never invents grammar judgment (§18): "sentence-ness" is checked only
 * against an explicit per-task verb allowlist, and French plausibility is
 * membership in a compiled known-forms vocabulary — not parsing.
 *
 * Normalization is accent-INSENSITIVE on top of the shared French folding
 * (case, apostrophes, hyphens, punctuation, digits→words): A1 orthographic
 * control is low, and failing "ecole" against "école" would grade typing,
 * not communication. No LLM, no fuzz, no confidence anywhere.
 */

import { msg, type Message } from "../i18n/message";
import { authoredNormalizer, negationAwareMatcher } from "../languages/negation";
import { withoutOtherPeople } from "../languages/other-person";
import { alignedMatchKind, bestMatchKind, type MatchKind } from "../languages/reading-input";
import { slotRunSpans, type Span } from "../languages/runs";
import type { LanguageRules } from "../languages/types";
import { normalizeSpoken } from "../speech/grader";

export type WritingVerdict =
  | "meets_rubric"
  | "does_not_meet_rubric"
  | "insufficiently_scorable";

export type WritingSlot = {
  id: string;
  /** Learner-facing description, used verbatim in feedback. */
  description: string;
  variants: string[];
  cueProvided: boolean;
  /** A letter's closing: "Thank you. Best regards" is one ending, so realizing it twice is not keyword stuffing. */
  repeatable?: boolean;
  /**
   * D-10 second recheck (ko-vi): runs that say the slot's words of something else (내일 쉬어도 돼요 where today is asked
   * for). A variant inside or across such a run does not count; one that holds the whole run and more does (오늘하고 내일
   * 쉬어도 돼요), and so does another occurrence elsewhere in the answer.
   */
  refused?: string[];
  /** P5k: whole sentences that realize the slot by meaning groups, beside the fixed variants. */
  sentences?: WritingSentencePattern[];
};

/**
 * One sentence that holds a run of every group, in any order, and none of the `none` runs. A denied group does not
 * count ("Je n'ai pas de maison"), unless the pattern itself says "not" (`negated`: "Je ne peux pas venir"). `last`:
 * only the last two sentences (the closing and the signature) of a text of four sentences or more are looked at.
 */
export type WritingSentencePattern = { all: string[][]; none?: string[]; negated?: true; last?: true };

export type WritingRubric = {
  requiredSlots: WritingSlot[];
  minTokens: number;
  maxTokens: number;
  requireSentenceVerbs?: string[];
  /** P5k: further target-language words this task counts as known (its natural answer is wider than the course lexicon). */
  alsoKnown?: string[];
};

export type WritingEvaluation = {
  verdict: WritingVerdict;
  matchedSlotIds: string[];
  missingSlots: { id: string; description: string }[];
  /** Share of tokens recognized as target-language vocabulary (0..1); 1 for empty input. */
  knownShare: number;
  tokenCount: number;
  /** Honest, specific problem feedback as message references (the UI formats them) — empty when the rubric is met. */
  feedback: Message[];
  /**
   * P4b: matched slots realized ONLY through the plugin's reading notation
   * (ja kana / zh pinyin for a variant in the target script). They count
   * for the verdict the learner sees; whether they count as production is
   * the course's call (grading.ts readingOnlyAnswer /
   * productionWritingEvaluation). Absent when there are none — always for
   * Latin-script plugins.
   */
  readingOnlySlotIds?: string[];
};

/**
 * Fold + digits→words + diacritic-insensitive (typing-kind, meaning-strict)
 * under the course's language rules. Diacritic stripping is a Latin-script
 * typing tolerance; plugins whose marks are phonemic (Vietnamese tones)
 * keep them because their lenient form already does.
 */
export function normalizeWritten(text: string, rules: LanguageRules): string {
  return rules.normalizeLenient(normalizeSpoken(text, rules));
}

/** normalizeWritten for authored text, each result kept. */
const authoredWritten = authoredNormalizer(normalizeWritten);

function tokensOf(normalized: string): string[] {
  return normalized.length === 0 ? [] : normalized.split(" ");
}

/** Contiguous token-run containment (shared matching semantics with speech). */
function containsRun(haystack: string[], needle: string[]): boolean {
  if (needle.length === 0) return false;
  outer: for (let i = 0; i + needle.length <= haystack.length; i++) {
    for (let j = 0; j < needle.length; j++) {
      if (haystack[i + j] !== needle[j]) continue outer;
    }
    return true;
  }
  return false;
}

type AlignToKey = LanguageRules["alignAnswerToKey"];

/**
 * How the answer realizes one slot: in the target script, ONLY through the
 * plugin's reading notation (P4b: kana for a kanji variant, pinyin for a
 * hanzi variant — languages/reading-input.ts), or not at all. Whether it
 * matches is exactly the plain containment-after-alignment test.
 */
function slotMatch(raw: string, answerTokens: string[], slot: WritingSlot, rules: LanguageRules, align: AlignToKey): MatchKind {
  // QC 2026-11-05 §1.2: a variant inside a negated span does not realize the slot ("Je n'aime pas" is not "j'aime").
  // A cue-provided slot is a fact handed to the learner (a name, a day): mentioning it is the requirement, whatever the
  // polarity of its clause ("I can't come on Thursday" names the day off), so it is matched as before.
  const normalize = (text: string) => normalizeWritten(text, rules);
  const polarity = slot.cueProvided ? {} : rules;
  // Answer-key review pass 2: a plugin may let a slot take insertions and joined tokens (zh 喝一杯咖啡, 138 1234 5678).
  const matcher = (tokens: string[]) => {
    const refused = (slot.refused ?? []).flatMap((run) => slotRunSpans(tokens, tokensOf(authoredWritten(rules)(run)), rules.slotRuns));
    const counts = ([a, b]: Span) => !refused.some(([x, y]) => x < b && a < y && !(a <= x && y <= b && b - a > y - x));
    return negationAwareMatcher(polarity, raw, tokens, normalize, rules.slotRuns, authoredWritten(rules), refused.length > 0 ? counts : undefined);
  };
  const plain = matcher(answerTokens);
  return bestMatchKind(
    slot.variants.map((variant) => {
      const key = authoredWritten(rules)(variant);
      const aligned = align?.(answerTokens.join(" "), key);
      const keyTokens = tokensOf(key);
      const matches = aligned === undefined ? plain : matcher(tokensOf(aligned));
      if (!matches(keyTokens)) return null;
      return aligned === undefined || plain(keyTokens) ? "script" : alignedMatchKind(rules);
    })
  );
}

/** Whether one sentence of the answer fits one of the slot's patterns (P5k). Slots without patterns: never. */
function sentenceMatch(raw: string, slot: WritingSlot, rules: LanguageRules): boolean {
  if (slot.sentences === undefined) return false;
  const normalize = (text: string) => normalizeWritten(text, rules);
  const authored = authoredWritten(rules);
  const sentences = raw.split(/[.!?…\n]+/).filter((s) => tokensOf(normalize(s)).length > 0);
  return sentences.some((sentence, i) => {
    const tokens = tokensOf(normalize(sentence));
    const atEnd = sentences.length >= 4 && i >= sentences.length - 2;
    const plain = (run: string) => slotRunSpans(tokens, tokensOf(authored(run)), rules.slotRuns).length > 0;
    const affirmed = negationAwareMatcher(slot.cueProvided ? {} : rules, sentence, tokens, normalize, rules.slotRuns, authored);
    return slot.sentences!.some(
      (p) => (p.last !== true || atEnd) && !(p.none ?? []).some(plain) && p.all.every((group) => group.some((run) => (p.negated ? plain(run) : affirmed(tokensOf(authored(run))))))
    );
  });
}

/**
 * P4c: the answer's tokens with every slot realized only through the reading notation replaced by the variant it
 * spells (がくせい → 学生), for the known-vocabulary share. No such slot: the answer's own tokens.
 */
function readingAlignedTokens(answerTokens: string[], readingSlots: WritingSlot[], rules: LanguageRules): string[] {
  const align = rules.alignWrittenToKey;
  if (align === undefined || readingSlots.length === 0) return answerTokens;
  let tokens = answerTokens;
  for (const slot of readingSlots) {
    for (const variant of slot.variants) {
      const key = authoredWritten(rules)(variant);
      const aligned = tokensOf(align(tokens.join(" "), key));
      if (containsRun(aligned, tokensOf(key))) {
        tokens = aligned;
        break;
      }
    }
  }
  return tokens;
}

/** The optional evaluation field, present only when some slot was realized through the reading notation alone. */
function readingOnlyField(slotIds: string[]): { readingOnlySlotIds?: string[] } {
  return slotIds.length === 0 ? {} : { readingOnlySlotIds: slotIds };
}

/**
 * How many DISTINCT places the answer realizes one slot (Phase 10 §27):
 * overlapping variant matches ("moi je suis Léa" hitting two variants at
 * once) count once; "je m'appelle Léa … je suis Léa" counts twice. Writing
 * every variant you can think of is keyword stuffing, not an answer.
 */
function slotRealizations(answerTokens: string[], slot: WritingSlot, rules: LanguageRules): number {
  const spans = slot.variants
    .flatMap((variant) => slotRunSpans(answerTokens, tokensOf(authoredWritten(rules)(variant)), rules.slotRuns))
    .sort((a, b) => a[0] - b[0]);
  let count = 0;
  let end = -1;
  for (const [start, stop] of spans) {
    if (start >= end) {
      count += 1;
      end = stop;
    } else if (stop > end) {
      end = stop;
    }
  }
  return count;
}

/** The insufficiently-scorable floor: below this share we refuse to judge. */
export const KNOWN_SHARE_FLOOR = 0.5;

export function evaluateGuidedWriting(input: {
  /** The course's language rules (folding, digits, tokens). */
  rules: LanguageRules;
  /** Display name of the target language, for the feedback copy. */
  targetLanguage: string;
  text: string;
  rubric: WritingRubric;
  /** Instruction + cue text, for prompt-copy detection. */
  promptText: string;
  /** Compiled known-vocabulary token set of the course (writing artifact). */
  knownVocabulary: ReadonlySet<string>;
  /**
   * Task mode (default "guided"). Open practice rubrics carry MENU slots —
   * "any sentence about you" satisfied by several different starters — so
   * realizing several of them is the point, never keyword stuffing.
   */
  mode?: "guided" | "open";
}): WritingEvaluation {
  const { rubric, rules, targetLanguage } = input;
  const normalized = normalizeWritten(input.text, rules);
  const answerTokens = tokensOf(normalized);
  const tokenCount = answerTokens.length;

  // What is said of somebody else fills no slot, unless the task names that person (languages/other-person.ts).
  const own = withoutOtherPeople(input.text, rules, rubric.requiredSlots.flatMap((s) => s.variants));
  const ownTokens = own === input.text ? answerTokens : tokensOf(normalizeWritten(own, rules));
  const kinds = new Map(rubric.requiredSlots.map((s) => [s, slotMatch(own, ownTokens, s, rules, rules.alignWrittenToKey) ?? (sentenceMatch(own, s, rules) ? ("script" as const) : null)]));
  const matched = rubric.requiredSlots.filter((s) => kinds.get(s) !== null);
  const missing = rubric.requiredSlots
    .filter((s) => !matched.includes(s))
    .map((s) => ({ id: s.id, description: s.description }));
  const matchedSlotIds = matched.map((s) => s.id);

  // Tokens the task itself makes legitimate: slot variants and cue values
  // (names, cities, numbers handed to the learner) count as French here.
  const taskTokens = new Set<string>();
  for (const slot of rubric.requiredSlots) {
    for (const v of slot.variants) {
      for (const t of tokensOf(authoredWritten(rules)(v))) taskTokens.add(t);
    }
    for (const v of (slot.sentences ?? []).flatMap((p) => p.all.flat())) for (const t of tokensOf(authoredWritten(rules)(v))) taskTokens.add(t);
  }
  for (const word of rubric.alsoKnown ?? []) for (const t of tokensOf(authoredWritten(rules)(word))) taskTokens.add(t);
  // P4c: a slot realized only through the reading notation counts with the words it stands for, and a token
  // spelling a course word in that notation (ja kana, zh pinyin) is the target language too. Latin plugins
  // have neither, so their share is computed exactly as before.
  const shareTokens = readingAlignedTokens(answerTokens, matched.filter((s) => kinds.get(s) === "reading"), rules);
  const knownCount = shareTokens.filter(
    (t) => input.knownVocabulary.has(t) || taskTokens.has(t) || rules.knownReading?.(t) === true
  ).length;
  const knownShare = tokenCount === 0 ? 1 : knownCount / shareTokens.length;

  const base = {
    matchedSlotIds,
    missingSlots: missing,
    knownShare,
    tokenCount,
    ...readingOnlyField(matched.filter((s) => kinds.get(s) === "reading").map((s) => s.id)),
  };

  // 1. Nothing written → nothing to judge.
  if (tokenCount === 0) {
    return {
      ...base,
      verdict: "insufficiently_scorable",
      feedback: [msg("rubric.writeIn", { language: targetLanguage })],
    };
  }

  // 2. Not recognizably the target language → refuse to judge rather than
  //    guess (§17). This is deliberately checked BEFORE slots: a native-
  //    language sentence with target keywords must never pass (§67).
  if (knownShare < KNOWN_SHARE_FLOOR) {
    return {
      ...base,
      verdict: "insufficiently_scorable",
      feedback: [msg("rubric.onlyLanguage", { language: targetLanguage })],
    };
  }

  // 3. Prompt copy: every answer token already appears in the prompt/cues.
  //    A real answer adds its own French around the given facts.
  const promptTokens = new Set(tokensOf(normalizeWritten(input.promptText, rules)));
  if (tokenCount >= 2 && answerTokens.every((t) => promptTokens.has(t))) {
    return {
      ...base,
      verdict: "does_not_meet_rubric",
      feedback: [msg("rubric.ownAnswer", { language: targetLanguage })],
    };
  }

  const feedback: Message[] = [];

  // 4. Length bounds.
  if (tokenCount < rubric.minTokens) {
    feedback.push(msg("rubric.minTokens", { count: rubric.minTokens }));
  } else if (tokenCount > rubric.maxTokens) {
    feedback.push(msg("rubric.keepShort"));
  }

  // 5. A real clause, when the task demands one (authored allowlist only).
  const verbs = rubric.requireSentenceVerbs ?? [];
  if (verbs.length > 0) {
    // P4d: a plugin with a whole-utterance reading (ja) also finds the verb in the reading of the whole answer, as
    // the speech grader reads a whole variant — its dictionary tokens read いますか as いま (今) す か, so ます is no run.
    const utterance = rules.utteranceReading;
    const answerReading = utterance === undefined ? "" : utterance(normalizeSpoken(input.text, rules));
    const hasVerb = verbs.some((v) => {
      const key = authoredWritten(rules)(v);
      if (containsRun(answerTokens, tokensOf(key))) return true;
      if (utterance !== undefined) {
        const verbReading = utterance(normalizeSpoken(v, rules));
        if (verbReading.length > 0 && answerReading.includes(verbReading)) return true;
      }
      // P4c: the verb written in the reading notation (shi for 是) is the verb, as for a slot.
      const align = rules.readingInput === undefined ? undefined : rules.alignWrittenToKey;
      return align !== undefined && containsRun(tokensOf(align(answerTokens.join(" "), key)), tokensOf(key));
    });
    if (!hasVerb) {
      feedback.push(msg("rubric.useVerb", { verb: verbs[0] }));
    }
  }

  // 6. Required information slots.
  if (missing.length > 0) {
    if (matched.length > 0) {
      feedback.push(
        msg("rubric.includedButNot", {
          included: matched.map((s) => s.description),
          missing: missing.map((m) => m.description),
        })
      );
    } else {
      feedback.push(msg("rubric.dontForget", { missing: missing.map((m) => m.description) }));
    }
  }

  // 7. Keyword stuffing (Phase 10 §27): a slot with several authored
  //    phrasings realized in several separate places is a list of guesses,
  //    not one answer. Single-phrasing slots (a name, "demain") are exempt:
  //    repeating one fact ("… demain à dix heures. À demain !") is not a
  //    list of alternatives. Nor is a slot the author marked repeatable.
  const stuffed =
    (input.mode ?? "guided") === "guided"
      ? matched.filter(
          (s) => !s.repeatable && s.variants.length >= 2 && slotRealizations(answerTokens, s, rules) >= 2
        )
      : [];
  if (stuffed.length > 0) {
    feedback.push(msg("rubric.sayOnce", { items: stuffed.map((s) => s.description) }));
  }

  if (feedback.length > 0) {
    return { ...base, verdict: "does_not_meet_rubric", feedback };
  }
  return { ...base, verdict: "meets_rubric", feedback: [] };
}

/** Whether a form field is, as a whole, one of the slot's variants (spacing aside). */
function isWholeVariant(answerTokens: string[], slot: WritingSlot, rules: LanguageRules): boolean {
  const value = answerTokens.join("");
  return slot.variants.some((variant) => tokensOf(authoredWritten(rules)(variant)).join("") === value);
}

export type FormFieldSpec = { id: string; label: string; slotId: string };

export function evaluateSimpleForm(input: {
  rules: LanguageRules;
  targetLanguage: string;
  values: Record<string, string>;
  fields: FormFieldSpec[];
  rubric: WritingRubric;
}): WritingEvaluation {
  const { rules } = input;
  const slotsById = new Map(input.rubric.requiredSlots.map((s) => [s.id, s]));
  const matchedSlotIds: string[] = [];
  const readingOnlySlotIds: string[] = [];
  const missingSlots: { id: string; description: string }[] = [];
  const feedback: Message[] = [];
  let filled = 0;
  let totalTokens = 0;

  for (const field of input.fields) {
    const slot = slotsById.get(field.slotId);
    if (!slot) continue; // validator-impossible; fail closed as missing
    const raw = input.values[field.id] ?? "";
    const answerTokens = tokensOf(normalizeWritten(raw, rules));
    totalTokens += answerTokens.length;
    if (answerTokens.length === 0) {
      missingSlots.push({ id: slot.id, description: slot.description });
      feedback.push(msg("rubric.fillField", { field: field.label }));
      continue;
    }
    filled += 1;
    // A form field holds one value, not the learner's sentence: it aligns as a typed answer does.
    const found = slotMatch(raw, answerTokens, slot, rules, rules.alignAnswerToKey);
    const kind = rules.formFieldWhole === true && !isWholeVariant(answerTokens, slot, rules) ? null : found;
    if (kind !== null) {
      matchedSlotIds.push(slot.id);
      if (kind === "reading") readingOnlySlotIds.push(slot.id);
    } else {
      missingSlots.push({ id: slot.id, description: slot.description });
      feedback.push(msg("rubric.checkField", { field: field.label }));
    }
  }

  const base = {
    matchedSlotIds,
    missingSlots,
    knownShare: 1,
    tokenCount: totalTokens,
    ...readingOnlyField(readingOnlySlotIds),
  };
  if (filled === 0) {
    return {
      ...base,
      verdict: "insufficiently_scorable",
      feedback: [msg("rubric.fillForm")],
    };
  }
  if (missingSlots.length > 0) {
    return { ...base, verdict: "does_not_meet_rubric", feedback };
  }
  return { ...base, verdict: "meets_rubric", feedback: [] };
}
