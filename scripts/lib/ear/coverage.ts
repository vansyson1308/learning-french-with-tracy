/**
 * How many sentences of a Korean corpus could a ko-vi learner follow? (P5g session A, measurement for checklist B2.)
 * The tokens are the app's own (src/lib/languages/ko.ts bound to the course's words); a token is known when it is a
 * course form, a number, or a particle, ending or copula of the closed list below. Two bounds are reported beside it,
 * because no Korean lemmatiser is in the repo and one number would hide that:
 *   strict    share of written words (eojeol) made only of known tokens;
 *   upper     share of written words that merely START with a course word or a course verb's stem, whatever follows.
 * The true share for a learner lies between the two, near the strict one.
 */

import { createKoreanRules } from "../../../src/lib/languages/ko";

/** Particles, the copula and the sentence endings the ko-vi A1–A2 course teaches. */
const PARTICLES = [..."은는이가을를에의도와과로만요", "에서", "에게", "한테", "께서", "으로", "부터", "까지", "하고", "이랑", "랑", "보다", "처럼", "마다", "밖에", "이나", "예요", "이에요", "입니다", "이다", "입니까", "들"];
/** The same, as a word of its own after a space. */
const known = new Set(PARTICLES);

export type CoverageInput = { surfaces: readonly string[]; verbLemmas: readonly string[]; forms: readonly string[] };
export type SentenceCoverage = { tokens: number; byToken: number; strict: number; upper: number };

export function koreanCoverage(input: CoverageInput): (sentence: string) => SentenceCoverage {
  const forms = [...new Set([...input.surfaces, ...input.verbLemmas, ...input.forms])].filter((f) => f.trim().length > 0);
  const rules = createKoreanRules({ entries: forms.map((surface) => ({ surface })) });
  const course = new Set(forms.map((f) => rules.normalizeLenient(f).replace(/ /g, "")));
  const stems = input.verbLemmas.filter((l) => l.endsWith("다")).map((l) => l.slice(0, -1)).filter((s) => s.length > 0);
  const starts = [...new Set([...course, ...stems])].sort((a, b) => b.length - a.length);
  const isKnown = (t: string) => course.has(t.replace(/ /g, "")) || known.has(t) || rules.knownReading?.(t) === true;
  return (sentence) => {
    const folded = rules.foldSpoken(sentence);
    const tokens = rules.tokenize(folded);
    const words = folded.split(" ").filter(Boolean);
    const strict = words.filter((w) => rules.tokenize(w).every(isKnown)).length;
    const upper = words.filter((w) => rules.tokenize(w).every(isKnown) || starts.some((s) => w.startsWith(s))).length;
    const share = (k: number, n: number) => (n === 0 ? 0 : k / n);
    return { tokens: tokens.length, byToken: share(tokens.filter(isKnown).length, tokens.length), strict: share(strict, words.length), upper: share(upper, words.length) };
  };
}

export type CoverageSummary = { sentences: number; atLeast: Record<"byToken" | "strict" | "upper", { "0.95": number; "0.90": number; "0.80": number }>; best: { byToken: number; strict: number; upper: number } };

export function summariseCoverage(all: readonly SentenceCoverage[]): CoverageSummary {
  const count = (k: "byToken" | "strict" | "upper", min: number) => all.filter((c) => c[k] >= min).length;
  const row = (k: "byToken" | "strict" | "upper") => ({ "0.95": count(k, 0.95), "0.90": count(k, 0.9), "0.80": count(k, 0.8) });
  const best = (k: "byToken" | "strict" | "upper") => Number(all.reduce((m, c) => Math.max(m, c[k]), 0).toFixed(3));
  return { sentences: all.length, atLeast: { byToken: row("byToken"), strict: row("strict"), upper: row("upper") }, best: { byToken: best("byToken"), strict: best("strict"), upper: best("upper") } };
}
