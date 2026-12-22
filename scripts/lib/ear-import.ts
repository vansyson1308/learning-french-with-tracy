/**
 * P5g: from the artifact of human-speech-source.yml (clips.json, clips/*.opus, content/reports/ear-source.json) to
 * content/<lang>/ear/clips.json and assets/audio/<lang>-ear/. Pure over what was read; scripts/ear-import.ts writes.
 *
 * Whole sentences come from news and books, so somebody reads each one first: `sentences` lists them in
 * content/<lang>/ear/sentences.json with `use: null`, the reader writes true or false, and nothing is imported while a
 * sentence is undecided. A contrast that no longer has enough clips after that is left out as a whole.
 *
 * What is held out for the probes is decided here again, for the whole language (`holdOutForAll`): the run decides it
 * per contrast, and a voice or a sentence of one probe may be in the training of another contrast.
 */
import { createHash } from "crypto";

import { z } from "zod";

import { compileEar, markedPinyin, clipErrors, placeOf, type EarClipDoc, type EarClips, type EarContrasts } from "./ear-lab";
import { holdOut, stableHash } from "./ear/choose";
import type { Corpus } from "./ear/corpora";
import type { Candidate } from "./ear/types";

const Word = { category: z.string(), word: z.string().min(1), said: z.string().optional() };
export const ArtifactSchema = z.object({
  language: z.string(),
  trial: z.string(),
  clips: z.array(
    z.object({
      contrast: z.string(), ...Word, foil: z.object({ ...Word, real: z.boolean() }),
      voice: z.string().regex(/^v\d+$/), sex: z.enum(["f", "m"]),
      /** A plain file name: nothing of an artifact is ever read from, or written to, a path it chooses. */
      file: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_-]*\.opus$/),
      sentence: z.string().optional(), heardAt: z.object({ from: z.number(), to: z.number() }).optional(), durationSec: z.number(), bytes: z.number(), heldOut: z.enum(["voice", "word"]).nullable(),
    })
  ),
});
export type Artifact = z.infer<typeof ArtifactSchema>;
export const SourceReportSchema = z.object({ languages: z.record(z.string(), z.object({ corpus: z.object({ id: z.string(), licence: z.string() }) }).loose()) });

export const SentencesSchema = z.strictObject({
  version: z.literal(1), language: z.string(), note: z.string(),
  sentences: z.array(z.strictObject({ text: z.string().min(1), use: z.boolean().nullable(), why: z.string().optional() })),
});
export type Sentences = z.infer<typeof SentencesSchema>;
const NOTE = "Every sentence of the recordings, read by a person or a reviewing agent before it ships. use: true (fit for a language course), false (say why) or null (not read yet: nothing is imported).";

/** The reading list: what was decided stays, new sentences are undecided. */
export function readingList(lang: string, artifact: Artifact, before: Sentences | null): Sentences {
  const known = new Map((before?.sentences ?? []).map((s) => [s.text, s]));
  const texts = new Set([...known.keys(), ...artifact.clips.flatMap((c) => (c.sentence ? [c.sentence] : []))]);
  return { version: 1, language: lang, note: NOTE, sentences: [...texts].sort((a, b) => (a < b ? -1 : 1)).map((text) => known.get(text) ?? { text, use: null }) };
}

const isOpus = (file: Uint8Array) => {
  const head = Buffer.from(file.subarray(0, 64)).toString("latin1");
  return head.startsWith("OggS") && head.includes("OpusHead");
};

export type ImportInput = {
  lang: string;
  contrasts: EarContrasts;
  artifact: Artifact;
  sentences: Sentences | null;
  corpus: Corpus | undefined;
  allowedLicences: readonly string[];
  read: (file: string) => Uint8Array | null;
};
export type ImportPlan = { problems: string[]; clips: EarClips; files: { key: string; data: Uint8Array }[]; leftOut: { contrast: string; missing: string[] }[]; unfit: number; notUsed: number };

type Heldable = Pick<EarClipDoc, "contrast" | "category" | "word" | "voice" | "sex" | "sentence" | "key" | "heldOut">;

/**
 * The held-out part of every probe, new in the whole language: per sex as few voices as give each contrast one that says
 * all its categories, and a fifth of the words of every category. A held-out voice or word is held out everywhere. A
 * training clip whose sentence is in a probe is left out: whoever remembers the sentence would not need to hear it. So is
 * one whose sentence says a held-out word: that word would no longer be new.
 */
export function holdOutForAll<C extends Heldable>(clips: readonly C[]): { clips: C[]; dropped: number } {
  const contrasts = [...new Set(clips.map((c) => c.contrast))].sort();
  const of = (contrast: string) => clips.filter((c) => c.contrast === contrast);
  const voices = new Set<string>();
  for (const sex of ["f", "m"] as const) {
    // contrast → its voices of this sex that say every category; one of them stays for training
    const open = new Map(contrasts.flatMap((id) => {
      const own = of(id);
      const categories = new Set(own.map((c) => c.category)).size;
      const all = [...new Set(own.filter((c) => c.sex === sex).map((c) => c.voice))];
      const full = all.filter((v) => new Set(own.filter((c) => c.voice === v).map((c) => c.category)).size === categories);
      return all.length >= 2 && full.length > 0 ? [[id, full] as const] : [];
    }));
    while (open.size > 0) {
      const covers = (v: string) => [...open.values()].filter((full) => full.includes(v)).length;
      const said = (v: string) => clips.filter((c) => c.voice === v).length;
      const [best] = [...new Set([...open.values()].flat())].sort((a, b) => covers(b) - covers(a) || said(a) - said(b) || (stableHash(a) < stableHash(b) ? -1 : 1));
      voices.add(best!);
      for (const [id, full] of open) if (full.includes(best!)) open.delete(id);
    }
  }
  const words = new Set(contrasts.flatMap((id) => holdOut(of(id).map((c) => ({ ...c, speaker: c.voice }) as unknown as Candidate)).words));
  const marked = clips.map(({ heldOut: _, ...c }) => ({ ...c, ...(voices.has(c.voice) ? { heldOut: "voice" } : words.has(c.word) ? { heldOut: "word" } : {}) }) as C);
  const inProbe = new Set(marked.flatMap((c) => (c.heldOut && c.sentence ? [c.sentence] : [])));
  const saysHeldOut = (sentence: string) => sentence.split(/\s+/u).some((w) => words.has(w));
  const kept = marked.filter((c) => c.heldOut !== undefined || c.sentence === undefined || !(inProbe.has(c.sentence) || saysHeldOut(c.sentence)));
  return { clips: kept, dropped: marked.length - kept.length };
}

/**
 * One recording can hold two words of the same contrast ("것이 … 보일지"). It is asked about once: for the word whose
 * category has the fewest recordings, then for the word that comes first in the alphabet.
 */
export function oncePerContrast<C extends Pick<EarClipDoc, "contrast" | "category" | "word" | "key">>(clips: readonly C[]): C[] {
  const size = (c: C) => new Set(clips.filter((x) => x.contrast === c.contrast && x.category === c.category).map((x) => x.key)).size;
  const best = new Map<string, C>();
  for (const c of clips) {
    const at = `${c.contrast}|${c.key}`;
    const now = best.get(at);
    if (now === undefined || size(c) - size(now) < 0 || (size(c) === size(now) && c.word < now.word)) best.set(at, c);
  }
  return clips.filter((c) => best.get(`${c.contrast}|${c.key}`) === c);
}

export function planImport(input: ImportInput): ImportPlan {
  const { lang, contrasts, artifact, corpus } = input;
  const problems: string[] = [];
  if (artifact.language !== lang) problems.push(`the artifact is for ${artifact.language}, not ${lang}`);
  if (contrasts.source !== "human") problems.push(`content/${lang}/ear/contrasts.json expects synthetic voices; change its source and remove the word pairs first`);
  if (artifact.trial !== "words" && artifact.trial !== "utterances") problems.push(`the run decided "${artifact.trial}": there are no recordings to import`);
  if (!corpus) problems.push("the corpus of the artifact is not in scripts/lib/ear/corpora.json");
  else {
    if (corpus.lang !== lang) problems.push(`${corpus.id} is a corpus of ${corpus.lang}`);
    if (!input.allowedLicences.includes(corpus.licence)) problems.push(`${corpus.id}: ${corpus.licence} is not on the allowlist`);
    if (corpus.licenceSettled !== true) problems.push(`${corpus.id}: its licence is not settled, so its recordings cannot ship`);
  }
  const verdict = new Map((input.sentences?.sentences ?? []).map((s) => [s.text, s.use]));
  const unread = new Set(artifact.clips.flatMap((c) => (c.sentence && (verdict.get(c.sentence) ?? null) === null ? [c.sentence] : [])));
  if (unread.size > 0) problems.push(`${unread.size} sentence(s) not read yet: decide them in content/${lang}/ear/sentences.json`);

  const data = new Map<string, Uint8Array>();
  const wanted = artifact.clips.filter((c) => !c.sentence || verdict.get(c.sentence) === true);
  const clips = wanted.flatMap((c): EarClipDoc[] => {
    const file = input.read(c.file);
    if (file === null || !isOpus(file)) {
      problems.push(`${c.file}: ${file === null ? "missing" : "not an Opus file"}`);
      return [];
    }
    const key = `${lang}-${createHash("sha256").update(file).digest("hex").slice(0, 16)}`;
    data.set(key, file);
    // Mandarin is asked in pinyin: the characters would not show the sound that differs.
    const shown = (w: { word: string; said?: string }) => (lang === "zh" ? markedPinyin(w.said ?? w.word) : w.word);
    return [{
      key, contrast: c.contrast, category: c.category, word: shown(c), foil: { category: c.foil.category, word: shown(c.foil), real: c.foil.real }, voice: c.voice, sex: c.sex,
      ...(c.sentence ? { sentence: c.sentence, ...(c.heardAt ? { heardAt: c.heardAt } : {}), ...(shown(c) === c.word ? {} : { written: c.word }) } : {}), durationSec: c.durationSec, bytes: file.length,
    }];
  });
  // A word that stands twice in its sentence has no one place to listen at.
  const placed = oncePerContrast(clips.filter((c) => c.sentence === undefined || placeOf(c) !== null));
  const held = holdOutForAll(placed);
  const registryIds = [corpus?.id ?? "unknown"];
  const all: EarClips = { version: 1, language: lang, source: "human", registryIds, clips: held.clips.sort((a, b) => (a.key < b.key ? -1 : 1)) };
  problems.push(...clipErrors(contrasts, all, (key) => data.has(key)));
  if (problems.length > 0) return { problems, clips: { ...all, clips: [] }, files: [], leftOut: [], unfit: 0, notUsed: 0 };

  const { rows } = compileEar(contrasts, all);
  const offered = new Set(rows.filter((r) => r.offered).map((r) => r.id));
  const kept = all.clips.filter((c) => offered.has(c.contrast));
  // One recording can serve two contrasts; its file is written once.
  const keys = [...new Set(kept.map((c) => c.key))];
  return {
    problems: [], clips: { ...all, clips: kept }, files: keys.map((key) => ({ key, data: data.get(key)! })),
    leftOut: rows.filter((r) => !r.offered).map((r) => ({ contrast: r.id, missing: r.missing })), unfit: artifact.clips.length - wanted.length, notUsed: clips.length - held.clips.length,
  };
}

const LICENCE_URL: Readonly<Record<string, string>> = { "CC-BY-4.0": "https://creativecommons.org/licenses/by/4.0/", "Apache-2.0": "https://www.apache.org/licenses/LICENSE-2.0" };

/** The registry line of the corpus: it becomes the attribution in ATTRIBUTIONS.md and on the Licences screen. */
export function corpusSource(corpus: Corpus, lang: string, trial: string, today: string) {
  return {
    id: corpus.id, name: corpus.name, kind: "recordings of people reading aloud, used as listening clips in the ear lab", license: corpus.licence, url: corpus.page,
    attribution: `${corpus.attribution} (${LICENCE_URL[corpus.licence] ?? corpus.licence}). Changes: ${trial === "words" ? "single words were cut out of the recordings" : "short sentences were chosen"}, brought to one loudness and re-encoded as Opus; one word of a sentence is hidden or changed in the exercise.`,
    retrievedAt: today,
    covers: [`assets/audio/${lang}-ear/`, `content/${lang}/ear/clips.json`, `content/${lang}/ear/sentences.json`, `src/content/ear/${lang}-ear.json`, "content/reports/ear-source.json"],
    notes: `P5g. Licence: ${corpus.licenceSource}. Speakers are numbered by us; no name and no id of the corpus is in the app. The authors of the corpus do not endorse the app.`,
  };
}
