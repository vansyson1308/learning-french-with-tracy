/**
 * Audio QA helpers shared by `scripts/audio.ts tech-qa` and `qa`
 * (QC 2026-10-29b §3.1, §3.4).
 *
 *  - Fail fast: every cheap technical check (duration floor and speaking
 *    rate, speech-only floor, clipping (>= 3 consecutive decoded samples at
 *    |x| >= 0.999, scripts/lib/audio-clipping.ts), near-silence, edge silence, file
 *    size) runs on every unique asset right after synthesis, BEFORE the ASR
 *    audit. A bad clip ends the run in minutes instead of after 1–2.5 h of ASR.
 *    The final strict QA runs the same checks again; nothing is relaxed.
 *  - Owner listening list: a clip flagged by the ASR review after a declared
 *    re-synthesis goes to plan/OWNER-FINAL-CHECKLIST.md for a listen.
 */

import { languageRules } from "../../src/lib/languages";
import { existsSync } from "fs";
import path from "path";

import { assetFileName, type AudioCodec } from "./audio-codec";
import { loadBaselineGroups } from "./audio";
import { sha256File, technicalQa, type QaOptions, type TechnicalQa } from "./piper-audio";

export type QaPlanClip = { clipId: string; assetKey: string; text: string; language: string; codec?: AudioCodec };

export type TechQaRow = { clipId: string; assetKey: string; transcript: string; newlyRendered: boolean } & TechnicalQa;

/**
 * Is this file blessed? Its bytes hash to a file of a committed audio
 * baseline (content/audio/baseline/*.json). A clip the run copied from the
 * committed assets is blessed; anything the run rendered is new, so the
 * newly-rendered peak gate (QA_THRESHOLDS.newClipMaxPeakDb) applies to it.
 * Content, not names: a re-render under a blessed key is new.
 */
export function blessedBySha(blessedSha256: ReadonlySet<string>): (file: string) => boolean {
  return (file) => blessedSha256.has(sha256File(file).sha256);
}

/** The sha256 of every committed baseline file. */
export function committedBlessedSha256(): Set<string> {
  return new Set(Object.values(loadBaselineGroups().files));
}

type QaFn = (file: string, transcript: string, language: string, band: [number, number], opts: QaOptions) => TechnicalQa;

/** Technical QA of every unique asset of a plan (the first clip naming an asset stands for it). */
export function techQaDoc(input: {
  clips: QaPlanClip[];
  outdir: string;
  band: [number, number];
  qa?: QaFn;
  /** Default: the committed audio baselines. */
  isBlessed?: (file: string) => boolean;
}): { rows: TechQaRow[]; failures: TechQaRow[]; uniqueAssets: number } {
  const qa = input.qa ?? technicalQa;
  const isBlessed = input.isBlessed ?? blessedBySha(committedBlessedSha256());
  const seen = new Set<string>();
  const rows: TechQaRow[] = [];
  for (const clip of input.clips) {
    if (seen.has(clip.assetKey)) continue;
    seen.add(clip.assetKey);
    const file = path.join(input.outdir, assetFileName(clip.assetKey, clip.codec));
    const exists = existsSync(file);
    const newlyRendered = !(exists && isBlessed(file));
    const t: TechnicalQa = exists
      ? qa(file, clip.text, clip.language, input.band, { newlyRendered })
      : { durationSec: 0, speechSec: 0, bytes: 0, maxVolumeDb: null, meanVolumeDb: null, clipping: null, leadingSilenceSec: null, trailingSilenceSec: null, charsPerSec: 0, technical: "fail", technicalIssues: ["missing file"] };
    rows.push({ clipId: clip.clipId, assetKey: clip.assetKey, transcript: clip.text, newlyRendered, ...t });
  }
  rows.sort((a, b) => a.clipId.localeCompare(b.clipId));
  return { rows, failures: rows.filter((r) => r.technical === "fail"), uniqueAssets: seen.size };
}

export type ReviewRow = { clipId: string; voiceId: string; transcript: string; heard: string; wer: number; durationSec: number };

/**
 * Splits the ASR review list by the declared re-synthesis: a clip already
 * re-rendered and still flagged goes to the owner's listening check; any
 * other flagged clip is a candidate for the next re-synthesis.
 */
export function splitReview(review: ReviewRow[], resynthesized: readonly string[]): { ownerListening: ReviewRow[]; resynthesisCandidates: ReviewRow[] } {
  const done = new Set(resynthesized);
  return { ownerListening: review.filter((r) => done.has(r.clipId)), resynthesisCandidates: review.filter((r) => !done.has(r.clipId)) };
}

/** Checklist lines for plan/OWNER-FINAL-CHECKLIST.md (Vietnamese, the owner judges the sound, not the German). */
export function ownerListeningLines(lang: string, rows: (ReviewRow & { assetPath?: string })[]): string[] {
  return rows.map((r) => `- [ ] ${lang}: nghe xem có bị méo/rè không — \`${r.clipId}\` «${r.transcript}»${r.assetPath ? ` (\`${r.assetPath}\`)` : ""}`);
}

/** From this many words more or fewer than its text on, a sampled voice said something else than the script. */
export const WORDS_OFF = 3;
const MISSING_SHARE = 0.35;
/** A long text loses its last sentence without reaching that share (run 51098028470: 9 words of 40). */
const MISSING_WORDS = 5;

const latinWords = (text: string) => text.toLowerCase().split(/[^\p{L}]+/u).filter((w) => /\p{Script=Latin}/u.test(w)).length;

/**
 * What a sampled voice (Parler) added to its text or left out, by the recogniser's transcript; null when neither.
 *
 * Run 51084502476 kept a line of an exam that went on with made-up words, and run 41364808723 sentences that
 * stop half way: length and speaking rate were inside the band. The other engines always say the same thing for
 * a text, so making a clip again changes nothing; they are left to the review list. So are texts of one or two
 * words, for which the recogniser itself makes sentences up. Digits count as no word: "42 euros" for
 * "quarante-deux euros" is never more, and each number excuses four missing words.
 */
export function offScript(voiceIds: readonly string[], text: string, heard: string | undefined): string | null {
  const said = latinWords(text);
  if (heard === undefined || said < WORDS_OFF || !voiceIds.some((v) => v.startsWith("parler-"))) return null;
  const more = latinWords(heard) - said;
  if (more >= WORDS_OFF) return `${more} words beyond the text: "${heard}"`;
  // One number in digits, where the text has it in words, stands for up to this many of them.
  const numbers = (s: string) => (s.match(/\d+/g) ?? []).length;
  const missing = -more - 4 * Math.max(0, numbers(heard) - numbers(text));
  if (missing >= MISSING_WORDS || (missing >= WORDS_OFF && missing >= said * MISSING_SHARE)) return `${-more} words of the text missing: "${heard}"`;
  return null;
}

/**
 * A word or a noun with its article (up to three words) from a sampled voice that the recogniser did not write down as
 * it stands. offScript leaves these out, because the recogniser guesses on short clips; but another take that it does
 * understand is the better clip, and 93 of the 394 German nouns of run 51099281017 were not understood ("der Fußball":
 * "Yes, who's Paul?"). So this never fails a run; `reuse-prune --retake true` makes such clips again.
 */
export function misheardWord(voiceIds: readonly string[], text: string, heard: string | undefined): boolean {
  const said = latinWords(text);
  if (heard === undefined || said === 0 || said > 3 || /\d/.test(heard) || !voiceIds.some((v) => v.startsWith("parler-"))) return false;
  const letters = (s: string) => s.toLowerCase().replace(/ß/g, "ss").replace(/[^\p{L}]+/gu, "");
  return letters(heard) !== letters(text);
}

/** What the recogniser shortens in writing. */
const SHORTENED: readonly [RegExp, string][] = [[/z\. ?B\./gu, "zum Beispiel"], [/%/gu, " Prozent"]];

/** From this many letters fewer than the text on, a word is missing. */
const LETTERS_CUT = 5;

/**
 * A longer clip of a sampled voice in which the recogniser heard clearly less than the text: "Kein Problem. Gute
 * Nacht!" came out as "Gute Nacht!", "eine liebe Dame kennengelernt" without its last word (run 51160615610); or a number
 * that the text does not have ("zwanzig Euro", heard "20,50 Euro"). Too little for offScript to fail a run on, as the recogniser drops words too; `--retake true` makes such a clip again.
 */
export function losesWords(voiceIds: readonly string[], language: string, text: string, heard: string | undefined): boolean {
  if (heard === undefined || latinWords(text) < WORDS_OFF || !voiceIds.some((v) => v.startsWith("parler-"))) return false;
  const words = (s: string) => (SHORTENED.reduce((t, [short, full]) => t.replace(short, full), s).toLowerCase().match(/\d+|\p{L}+/gu) ?? []).map((w) => languageRules(language).spellDigits(w));
  const letters = (s: string) => words(s).join("").replace(/\d/g, "four").replace(/ /g, "");
  const numbers = (heard.match(/\d+/g) ?? []).map((n) => languageRules(language).spellDigits(n)).filter((n) => !/\d/.test(n));
  return letters(text).length - letters(heard).length >= LETTERS_CUT || numbers.some((n) => !letters(text).includes(n.replace(/ /g, "")));
}

/** The assets of an earlier run that a new run must make again: they failed the technical checks or are off their script. */
export function assetsToMakeAgain(
  tech: readonly { assetKey: string; technical: "pass" | "fail" }[],
  plan: readonly { clipId: string; assetKey: string; language: string; text: string; segments: readonly { voiceId: string }[] }[],
  asr: Record<string, { text: string } | undefined>,
  retakeWords = false
): string[] {
  const off = plan
    .filter((c) => {
      const voices = c.segments.map((s) => s.voiceId);
      const heard = asr[c.clipId]?.text;
      return offScript(voices, c.text, heard) !== null || (retakeWords && (misheardWord(voices, c.text, heard) || losesWords(voices, c.language, c.text, heard)));
    })
    .map((c) => c.assetKey);
  return [...new Set([...tech.filter((c) => c.technical !== "pass").map((c) => c.assetKey), ...off])];
}
