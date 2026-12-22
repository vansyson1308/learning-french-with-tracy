/**
 * P5e: what is kept about the grammar rules a learner broke. Rule ids, times and a short hash of the course's own
 * sentence, to tell one task from another; never what the learner wrote, nor a hash of it. A rule gets its review card when it was broken in two different sentences
 * (one slip is no habit), and it counts as open until the learner has typed or built a right sentence after the mistake.
 */
import { isRuleItemId } from "../learning/card-key";
import { hashSeed } from "../review-builder";

export type RuleHit = { at: number; ref: string };
export type RuleNote = { hits: RuleHit[]; fixedAt?: number };
/** Rule id → its latest hits, one per sentence. */
export type GrammarProgress = Record<string, RuleNote>;
export type NewHit = { rule: string; ref: string };

export const RULE_HITS_MAX = 10;
/** Different sentences that make a rule worth a card. */
export const RULE_CARD_HITS = 2;
/** The first review of a new rule. The schedule's own first steps keep the next ones close (rule-schedule test: within 3 days). */
export const RULE_FIRST_DAYS = 1;

const whole = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n >= 0;
const isHit = (h: unknown): h is RuleHit => typeof h === "object" && h !== null && whole((h as RuleHit).at) && typeof (h as RuleHit).ref === "string" && (h as RuleHit).ref.length <= 8;
const isNote = (n: unknown): n is RuleNote =>
  typeof n === "object" && n !== null && Array.isArray((n as RuleNote).hits) && (n as RuleNote).hits.every(isHit) && ((n as RuleNote).fixedAt === undefined || whole((n as RuleNote).fixedAt));

export const isGrammarProgress = (value: unknown): value is GrammarProgress =>
  typeof value === "object" && value !== null && !Array.isArray(value) && Object.entries(value).every(([id, note]) => isRuleItemId(id) && isNote(note) && note.hits.length <= RULE_HITS_MAX);

/** The valid notes of a stored value. */
export function normalizeGrammar(value: unknown): GrammarProgress {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value).flatMap(([id, note]) => {
      if (!isRuleItemId(id) || !isNote(note)) return [];
      return [[id, { hits: note.hits.slice(-RULE_HITS_MAX).map(({ at, ref }) => ({ at, ref })), ...(note.fixedAt === undefined ? {} : { fixedAt: note.fixedAt }) }]];
    })
  );
}

/** Tells one sentence from another; the sentence cannot be read back from it. */
export const sentenceRef = (sentence: string): string => hashSeed(sentence).toString(16);

/** Adds hits. The same sentence again only moves its time: two answers to one question are one mistake. */
export function noteHits(progress: GrammarProgress, added: readonly NewHit[], now: number): GrammarProgress {
  let next = progress;
  for (const { rule, ref } of added) {
    const note = next[rule];
    const others = (note?.hits ?? []).filter((h) => h.ref !== ref);
    next = { ...next, [rule]: { ...note, hits: [...others, { at: now, ref }].slice(-RULE_HITS_MAX) } };
  }
  return next;
}

/** The learner made a right sentence with the rule after breaking it. */
export function noteFixed(progress: GrammarProgress, rule: string, now: number): GrammarProgress {
  const note = progress[rule];
  return note === undefined ? progress : { ...progress, [rule]: { ...note, fixedAt: now } };
}

export const lastHit = (note: RuleNote): number => note.hits[note.hits.length - 1]?.at ?? 0;
/** Broken since the learner last got it right. At the same moment the mistake counts. */
export const isOpen = (note: RuleNote): boolean => note.fixedAt === undefined || note.fixedAt <= lastHit(note);
export const wantsCard = (note: RuleNote | undefined): boolean => (note?.hits.length ?? 0) >= RULE_CARD_HITS;
