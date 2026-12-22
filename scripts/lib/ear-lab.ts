/**
 * P5g sessions B and C: the ear lab of a language (content/<lang>/ear/).
 *
 *   contrasts.json  authored: the contrasts, the Vietnamese explanations and, for synthetic voices, the word pairs
 *   clips.json      written by scripts/ear-import.ts (recordings of people) or scripts/audio.ts apply (synthetic):
 *                   one line per committed file under assets/audio/<lang>-ear/
 *
 * A contrast reaches the app only when every rule of `offerProblems` holds: without enough clips the language has no
 * `ear` capability and no screen shows the lab. An unfinished contrast is no error, a wrong clip is.
 */
import { existsSync, readdirSync } from "fs";

import { z } from "zod";

import { heldOutClips, PROBE_TRIALS_MIN, probeTrials, trainingClips } from "../../src/lib/ear/checks";
import { usablePairs } from "../../src/lib/ear/draw";
import { blockVoices } from "../../src/lib/ear/training";
import type { EarClip, EarContrast, EarOption } from "../../src/lib/ear/types";
import { englishPairs } from "./ear/english";
import { blockOf, jamoOf, rivalNear } from "./ear/korean";
import { canonicalJson, readJson, safeResolve, type CompiledFile } from "./pipeline";

export const EAR_ARTIFACT_ROOT = "src/content/ear";
export const EAR_REPORT = "content/reports/ear-lab.json";
export const earDir = (lang: string) => `content/${lang}/ear`;
export const contrastsPath = (lang: string) => `${earDir(lang)}/contrasts.json`;
export const clipsPath = (lang: string) => `${earDir(lang)}/clips.json`;
export const earAssetsDir = (lang: string) => `assets/audio/${lang}-ear`;
export const earClipFile = (lang: string, key: string) => `${earAssetsDir(lang)}/${key}.opus`;

const vi = (max: number) => z.strictObject({ vi: z.string().min(1).max(max) });
const Option = z.strictObject({ word: z.string().min(1).max(24), reading: z.string().min(1).max(24).optional() });
const Pair = z.strictObject({ words: z.tuple([Option, Option]), heldOut: z.literal(true).optional() });
const ContrastDoc = z.strictObject({
  id: z.string().regex(/^[a-z]{2}\.[a-z0-9-]+$/),
  name: vi(60),
  /** `sign`, recordings of people only: the letters on the button. Their words would give the answer (EarClip.sign). */
  categories: z.array(z.strictObject({ id: z.string().regex(/^[a-z0-9]+$/), label: vi(40), sign: z.string().min(1).max(12).optional() })).min(2).max(3),
  explain: z.strictObject({ intro: vi(400), points: z.array(z.strictObject({ category: z.string(), text: vi(400) })).min(2), listenFor: vi(300) }),
  /** Synthetic voices only: real words of the language, the sides in the order of `categories`. */
  pairs: z.array(Pair).optional(),
});
export const EarContrastsSchema = z.strictObject({ version: z.literal(1), language: z.string(), source: z.enum(["human", "synthetic"]), contrasts: z.array(ContrastDoc).min(1) });
export type EarContrasts = z.infer<typeof EarContrastsSchema>;

const Side = { category: z.string(), word: z.string().min(1), reading: z.string().min(1).optional() };
export const EarClipSchema = z.strictObject({
  key: z.string().regex(/^[a-z0-9][a-z0-9-]{3,80}$/),
  contrast: z.string(),
  ...Side,
  foil: z.strictObject({ ...Side, real: z.boolean() }),
  /** Our own running label (v001) or a synthetic voice's id; never a corpus's name for a person. */
  voice: z.string().regex(/^[A-Za-z0-9_-]+$/),
  sex: z.enum(["f", "m"]),
  heldOut: z.enum(["voice", "word"]).optional(),
  /** The whole sentence, for clips of sentences; the app shows it after the answer. */
  sentence: z.string().min(1).optional(),
  /** How the word stands in the sentence, when the options show it otherwise (Mandarin: characters there, pinyin here). */
  written: z.string().min(1).optional(),
  /** Sentences: where the asked syllable was measured, in seconds of the clip. */
  heardAt: z.strictObject({ from: z.number().min(0), to: z.number().positive() }).optional(),
  durationSec: z.number().positive().max(15),
  bytes: z.number().int().positive(),
  /** Synthetic single words: what the recogniser made of it. A clip heard as the other word is never kept. */
  heard: z.enum(["target", "unclear"]).optional(),
});
const Heard = z.strictObject({ target: z.number().int().min(0), foil: z.number().int().min(0), unclear: z.number().int().min(0) });
export const EarClipsSchema = z.strictObject({
  version: z.literal(1), language: z.string(), source: z.enum(["human", "synthetic"]), registryIds: z.array(z.string()).min(1),
  /** Synthetic voices: what the recogniser made of every clip that was said, the dropped ones too; contrast → category. */
  heard: z.record(z.string(), z.record(z.string(), Heard)).optional(),
  clips: z.array(EarClipSchema),
});
export type EarClipDoc = z.infer<typeof EarClipSchema>;
export type EarClips = z.infer<typeof EarClipsSchema>;

export const earLanguages = (): string[] => readdirSync(safeResolve("content")).filter((lang) => existsSync(safeResolve(contrastsPath(lang)))).sort();
export const loadContrasts = (lang: string): EarContrasts => EarContrastsSchema.parse(readJson(contrastsPath(lang)));
export const loadClips = (lang: string): EarClips | null => (existsSync(safeResolve(clipsPath(lang))) ? EarClipsSchema.parse(readJson(clipsPath(lang))) : null);

// ---------------------------------------------------------------------------
// The other spelling differs from the right one in the contrast and nothing else
// ---------------------------------------------------------------------------

const TONE_MARKS: Readonly<Record<string, number>> = { "\u0304": 1, "\u0301": 2, "\u030c": 3, "\u0300": 4 };
/** "bái cài" → [{base:"bai",tone:2},{base:"cai",tone:4}] */
export function pinyinSyllables(reading: string): { base: string; tone: number }[] {
  return reading.split(" ").map((syllable) => {
    let tone = 0;
    const base = [...syllable.normalize("NFD")].filter((c) => {
      if (TONE_MARKS[c] === undefined) return true;
      tone = TONE_MARKS[c]!;
      return false;
    }).join("").normalize("NFC");
    return { base, tone };
  });
}

/** "bai2" → "bái": the mark goes on a, o or e, else on the last of i u ü. */
export function markedPinyin(numbered: string): string {
  return numbered.split(" ").map((s) => {
    const m = /^([a-zü:]+)([0-5])$/u.exec(s.replace(/u:|v/g, "ü"));
    if (!m) throw new Error(`not numbered pinyin: ${s}`);
    const mark = Object.entries(TONE_MARKS).find(([, t]) => t === Number(m[2]))?.[0];
    const base = m[1]!;
    if (mark === undefined) return base;
    const at = base.includes("a") ? base.indexOf("a") : base.includes("e") ? base.indexOf("e") : base.includes("ou") ? base.indexOf("o") : Math.max(...["i", "o", "u", "ü"].map((v) => base.lastIndexOf(v)));
    return `${base.slice(0, at + 1)}${mark}${base.slice(at + 1)}`.normalize("NFC");
  }).join(" ");
}

const KO_SERIES: Readonly<Record<string, string>> = { ㄱ: "plain", ㄷ: "plain", ㅂ: "plain", ㅈ: "plain", ㄲ: "tense", ㄸ: "tense", ㅃ: "tense", ㅉ: "tense", ㅋ: "aspirated", ㅌ: "aspirated", ㅍ: "aspirated", ㅊ: "aspirated", ㅅ: "s", ㅆ: "ss" };
const KO_PLACE: readonly string[] = ["ㄱㄲㅋ", "ㄷㄸㅌ", "ㅂㅃㅍ", "ㅈㅉㅊ", "ㅅㅆ"];

function koreanDiffers(contrast: string, a: EarOption, b: EarOption): boolean {
  const [x, y] = [jamoOf([...a.word][0] ?? ""), jamoOf([...b.word][0] ?? "")];
  if (x === null || y === null || [...a.word].slice(1).join("") !== [...b.word].slice(1).join("")) return false;
  if (contrast === "ko.eo-o") return a.category === (x.nucleus === "ㅓ" ? "eo" : "o") && b.category === (y.nucleus === "ㅓ" ? "eo" : "o") && [x.nucleus, y.nucleus].sort().join("") === "ㅓㅗ" && blockOf({ ...x, nucleus: y.nucleus }) === [...b.word][0];
  return KO_PLACE.some((p) => p.includes(x.onset) && p.includes(y.onset)) && KO_SERIES[x.onset] === a.category && KO_SERIES[y.onset] === b.category && blockOf({ ...x, onset: y.onset }) === [...b.word][0];
}

function mandarinDiffers(contrast: string, a: EarOption, b: EarOption): boolean {
  const [x, y] = [pinyinSyllables(a.reading ?? a.word), pinyinSyllables(b.reading ?? b.word)];
  const at = x.map((s, i) => (y[i]?.base === s.base && y[i]?.tone === s.tone ? -1 : i)).filter((i) => i >= 0);
  if (x.length !== y.length || at.length !== 1) return false;
  const [s, t] = [x[at[0]!]!, y[at[0]!]!];
  if (contrast === "zh.retroflex-dental") {
    const series = (base: string) => (/^[zcs]h/.test(base) ? "retroflex" : /^[zcs]/.test(base) ? "dental" : "");
    return s.tone === t.tone && series(s.base) === a.category && series(t.base) === b.category && a.category !== b.category && s.base.replace("h", "") === t.base.replace("h", "");
  }
  return s.base === t.base && a.category === `tone${s.tone}` && b.category === `tone${t.tone}`;
}

const hiragana = (kana: string) => kana.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
const KANA_VOWELS: Readonly<Record<string, string>> = { あ: "あかがさざただなはばぱまやらわゃ", い: "いきぎしじちぢにひびぴみり", う: "うくぐすずつづぬふぶぷむゆるゅおこごそぞとどのほぼぽもよろょ", え: "えけげせぜてでねへべぺめれ", お: "おこごそぞとどのほぼぽもよろょ" };

function japaneseDiffers(contrast: string, a: EarOption, b: EarOption): boolean {
  const long = contrast === "ja.long-vowel" ? "long" : "double";
  const [longer, shorter] = [a, b].sort((x) => (x.category === long ? -1 : 1)).map((o) => [...hiragana(o.reading ?? o.word)]);
  if (a.category === b.category || longer!.length !== shorter!.length + 1) return false;
  return longer!.some((c, i) => {
    if (longer!.filter((_, k) => k !== i).join("") !== shorter!.join("")) return false;
    return long === "double" ? c === "っ" && i > 0 && i < longer!.length - 1 : i > 0 && (c === "ー" || KANA_VOWELS[c]?.includes(longer![i - 1]!) === true);
  });
}

/** Whether two options of a contrast differ in its sound and in nothing else, each on the side it claims. */
export function differsOnlyIn(contrast: string, a: EarOption, b: EarOption): boolean {
  if (contrast.startsWith("ko.")) return koreanDiffers(contrast, a, b);
  if (contrast.startsWith("zh.")) return mandarinDiffers(contrast, a, b);
  if (contrast.startsWith("ja.")) return japaneseDiffers(contrast, a, b);
  // English spelling does not show the sound: the pair must be in the reviewed table.
  return englishPairs(contrast).some(([x, y]) => (x.word === a.word && x.category === a.category && y.word === b.word && y.category === b.category) || (x.word === b.word && x.category === b.category && y.word === a.word && y.category === a.category));
}

// ---------------------------------------------------------------------------
// Validation, compilation
// ---------------------------------------------------------------------------

const sentenceUnits = (text: string) => text.split(/\s+/).filter(Boolean).length;

export function contrastErrors(doc: EarContrasts): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const c of doc.contrasts) {
    const at = `ear (${doc.language}) ${c.id}`;
    if (!c.id.startsWith(`${doc.language}.`)) errors.push(`${at}: the id belongs to another language`);
    if (seen.has(c.id)) errors.push(`${at}: appears twice`);
    seen.add(c.id);
    const ids = c.categories.map((k) => k.id);
    if (new Set(ids).size !== ids.length) errors.push(`${at}: a category appears twice`);
    if (c.explain.points.map((p) => p.category).join() !== ids.join()) errors.push(`${at}: one explanation per category, in their order`);
    for (const text of [c.explain.intro.vi, c.explain.listenFor.vi, ...c.explain.points.map((p) => p.text.vi)]) {
      for (const sentence of text.split(/[.!?:]\s/)) if (sentenceUnits(sentence) > 25) errors.push(`${at}: a sentence has more than 25 words: ${sentence.slice(0, 50)}…`);
    }
    if ((doc.source === "synthetic") !== (c.pairs !== undefined)) errors.push(`${at}: word pairs belong to synthetic contrasts, and those need them`);
    if (c.categories.some((k) => (k.sign !== undefined) !== (doc.source === "human"))) errors.push(`${at}: recordings of people need a sign per category for the buttons, and synthetic word pairs have none`);
    if (doc.source === "human" && new Set(c.categories.map((k) => k.sign)).size !== ids.length) errors.push(`${at}: a sign appears twice`);
    const pairs = c.pairs ?? [];
    const trained = new Set(pairs.filter((p) => !p.heldOut).flatMap((p) => p.words.map((w) => w.reading ?? w.word)));
    const words = new Set<string>();
    for (const p of pairs) {
      const [a, b] = p.words.map((w, i) => ({ ...w, category: ids[i]! })) as [EarOption, EarOption];
      if (!differsOnlyIn(c.id, a, b)) errors.push(`${at}: ${a.word} / ${b.word} differ in more than the contrast, or not in it`);
      for (const w of [a, b]) {
        if (words.has(w.word)) errors.push(`${at}: ${w.word} is in two pairs`);
        words.add(w.word);
        if (p.heldOut && trained.has(w.reading ?? w.word)) errors.push(`${at}: ${w.word} is held out and trained`);
        const elsewhere = p.heldOut && doc.contrasts.find((x) => x.id !== c.id && x.pairs?.some((q) => !q.heldOut && q.words.some((y) => y.word === w.word || (w.reading !== undefined && y.reading === w.reading))));
        if (elsewhere) errors.push(`${at}: ${w.word} is held out here and trained in ${elsewhere.id}: the probe would call it new`);
      }
    }
  }
  return errors;
}

/** Everything that is wrong with a clip list, whatever its size. */
export function clipErrors(doc: EarContrasts, clips: EarClips, hasFile: (key: string) => boolean): string[] {
  const errors: string[] = [];
  const where = `ear clips (${doc.language})`;
  if (clips.language !== doc.language || clips.source !== doc.source) errors.push(`${where}: language or source differs from contrasts.json`);
  const keys = new Set<string>();
  for (const x of clips.clips) {
    const contrast = doc.contrasts.find((c) => c.id === x.contrast);
    const at = `${where} ${x.key}`;
    // One recording may serve two contrasts (bad: æ / ɛ and final d / t), never one contrast twice.
    if (keys.has(`${x.contrast}|${x.key}`)) errors.push(`${at}: appears twice`);
    keys.add(`${x.contrast}|${x.key}`);
    if (!contrast) {
      errors.push(`${at}: unknown contrast ${x.contrast}`);
      continue;
    }
    const ids = contrast.categories.map((k) => k.id);
    if (!ids.includes(x.category) || !ids.includes(x.foil.category)) errors.push(`${at}: a category that ${x.contrast} does not have`);
    else if (!differsOnlyIn(x.contrast, x, x.foil)) errors.push(`${at}: ${x.word} / ${x.foil.word} differ in more than the contrast, or not in it`);
    if (contrast.pairs && !contrast.pairs.some((p) => p.words.some((w) => w.word === x.word) && p.words.some((w) => w.word === x.foil.word) && (p.heldOut ? x.heldOut !== undefined : true))) {
      errors.push(`${at}: ${x.word} / ${x.foil.word} is no pair of contrasts.json, or a held-out one used in training`);
    }
    if (x.sentence !== undefined && (x.heardAt === undefined || x.heardAt.from >= x.heardAt.to || x.heardAt.to > x.durationSec + 0.1)) errors.push(`${at}: no measured place of ${x.word}`);
    if (x.sentence !== undefined && doc.language === "ko") {
      const words = x.sentence.split(/\s+/u).map((w) => w.replace(/[^\p{L}\p{N}]/gu, "")).filter(Boolean);
      const index = words.indexOf(x.word);
      if (index >= 0 && rivalNear(x.contrast, x.foil.category, words, index)) errors.push(`${at}: the other sound stands next to the asked one in ${x.word}`);
    }
    if (x.sentence !== undefined && placeOf(x) === null) errors.push(`${at}: the sentence does not contain ${x.written ?? x.word} exactly once`);
    if (doc.source === "synthetic" && x.heard === undefined) errors.push(`${at}: no word about what the recogniser heard`);
    if (!hasFile(x.key)) errors.push(`${at}: no file ${earClipFile(doc.language, x.key)}`);
  }
  for (const c of doc.contrasts) {
    const own = clips.clips.filter((x) => x.contrast === c.id);
    const training = own.filter((x) => x.heldOut === undefined);
    for (const x of own) {
      if (own.some((y) => y.voice === x.voice && y.sex !== x.sex)) errors.push(`${where} ${x.key}: voice ${x.voice} is listed as a woman and as a man`);
    }
    // Spelled options: a word that is right more often than wrong (or never wrong) can be learned with the sound off.
    if (c.pairs) {
      for (const word of new Set(training.flatMap((x) => [x.word, x.foil.word]))) {
        const [right, wrong] = [training.filter((x) => x.word === word).length, training.filter((x) => x.foil.word === word).length];
        if (right !== wrong) errors.push(`${where} ${c.id}: ${word} is the right answer ${right} times and the wrong one ${wrong} times`);
      }
    }
  }
  // New means new in the whole language: a learner may train every contrast before a probe.
  const [voices, words, sentences] = [new Set<string>(), new Set<string>(), new Set<string>()];
  for (const t of clips.clips) {
    if (t.heldOut !== undefined) continue;
    voices.add(t.voice);
    words.add(t.word);
    if (t.sentence !== undefined) sentences.add(t.sentence);
  }
  for (const x of clips.clips) {
    if (x.heldOut === undefined) continue;
    if (x.heldOut === "voice" && voices.has(x.voice)) errors.push(`${where} ${x.key}: voice ${x.voice} is held out and trained`);
    if (x.heldOut === "word" && words.has(x.word)) errors.push(`${where} ${x.key}: ${x.word} is held out and trained`);
    if (x.sentence !== undefined && sentences.has(x.sentence)) errors.push(`${where} ${x.key}: its sentence is in the probe and in training`);
  }
  return errors;
}

const syllables = (text: string) => [...text].filter((c) => /[\p{L}\p{N}]/u.test(c)).length;

/**
 * Where the asked word stands in its sentence, as shares of the syllables (one letter block or one character each, so
 * for Korean and Chinese), or null when it is not there exactly once. The app marks the measured time, not this.
 */
export function placeOf({ sentence = "", word, written = word }: Pick<EarClipDoc, "sentence" | "word" | "written">): { from: number; to: number } | null {
  const chinese = /\p{Script=Han}/u.test(written);
  const starts = chinese
    ? [...sentence.matchAll(new RegExp(written, "gu"))].map((m) => m.index)
    : [...sentence.matchAll(/[\p{L}\p{M}\p{N}']+/gu)].filter((m) => m[0].toLowerCase() === written.toLowerCase()).map((m) => m.index);
  if (starts.length !== 1) return null;
  const share = (n: number) => Math.round((n / syllables(sentence)) * 1000) / 1000;
  const before = syllables(sentence.slice(0, starts[0]));
  return { from: share(before), to: share(before + syllables(written)) };
}

/** The mark on the bar: the asked syllable as shares of the clip. */
const shareOf = ({ heardAt, durationSec }: Pick<EarClipDoc, "heardAt" | "durationSec">) => {
  const share = (sec: number) => Math.min(1, Math.round((sec / durationSec) * 1000) / 1000);
  return heardAt ? { from: share(heardAt.from), to: share(heardAt.to) } : { from: 0, to: 1 };
};

export function toContrast(doc: EarContrasts, id: string, clips: readonly EarClipDoc[]): EarContrast {
  const c = doc.contrasts.find((x) => x.id === id)!;
  const own = clips.filter((x) => x.contrast === id).sort((a, b) => (a.key < b.key ? -1 : 1));
  const sign = (category: string) => c.categories.find((k) => k.id === category)?.sign;
  const compiled: EarClip[] = own.map((x) => {
    const { key, category, word, reading, foil, voice, sex, heldOut, sentence, durationSec } = x;
    const [letters, others] = [sign(category), sign(foil.category)];
    return {
      key, category, word, ...(reading ? { reading } : {}), foil: others === undefined ? foil : { category: foil.category, word: others, real: true }, voice, sex, ...(letters === undefined ? {} : { sign: letters }),
      ...(heldOut ? { heldOut } : {}), ...(sentence ? { sentence, at: shareOf(x) } : {}), durationSec,
    };
  });
  // Of the whole language: a word of another contrast's training is not new here.
  const training = new Set(clips.filter((x) => !x.heldOut).map((x) => x.word));
  const contrast: EarContrast = {
    id, name: c.name.vi, categories: c.categories.map((k) => ({ id: k.id, label: k.label.vi })),
    explain: { intro: c.explain.intro.vi, points: c.explain.points.map((p) => ({ category: p.category, text: p.text.vi })), listenFor: c.explain.listenFor.vi },
    synthetic: doc.source === "synthetic", probe: { voices: [], questions: 0, newVoice: 0, newWord: 0 }, clips: compiled,
  };
  const asked = probeTrials(contrast).map((t) => t.clip);
  const newVoices = new Map(asked.filter((x) => x.heldOut === "voice").map((x) => [x.voice, x.sex]));
  return { ...contrast, probe: { voices: [...newVoices.values()].sort(), questions: asked.length, newVoice: asked.filter((x) => x.heldOut === "voice").length, newWord: asked.filter((x) => !training.has(x.word)).length } };
}

/** The gate of a contrast the app offers. Numbers of session A, plus what the engine itself needs. */
export const OFFER = { items: 24, itemsPerCategory: 6, trainingVoices: 4, blockVoices: 2, heldOutVoices: 1 } as const;

export function offerProblems(contrast: EarContrast): string[] {
  const problems: string[] = [];
  const need = (ok: boolean, text: string) => {
    if (!ok) problems.push(text);
  };
  const { clips } = contrast;
  const training = trainingClips(contrast);
  const distinct = <T>(list: readonly T[]) => new Set(list).size;
  const items = distinct(clips.map((c) => `${c.category}|${c.word}`));
  need(items >= OFFER.items, `${items} of ${OFFER.items} words`);
  const trainable = new Set(usablePairs(training).flatMap((p) => p.split("|")));
  const probe = probeTrials(contrast);
  for (const { id } of contrast.categories) {
    const n = distinct(clips.filter((c) => c.category === id).map((c) => c.word));
    need(n >= OFFER.itemsPerCategory, `${id}: ${n} of ${OFFER.itemsPerCategory} words`);
    need(trainable.has(id), `${id}: no pair with both sides in training`);
    need(probe.some((t) => t.clip.category === id), `${id}: not in the probe`);
  }
  const voices = distinct(training.map((c) => c.voice));
  need(voices >= OFFER.trainingVoices, `${voices} of ${OFFER.trainingVoices} training voices`);
  for (const sex of ["f", "m"] as const) need(training.some((c) => c.sex === sex), sex === "f" ? "no woman in training" : "no man in training");
  need(blockVoices(contrast).length >= OFFER.blockVoices, `${blockVoices(contrast).length} of ${OFFER.blockVoices} voices with both sounds`);
  need(contrast.probe.voices.length >= OFFER.heldOutVoices, "no new voice in the probe");
  need(probe.length >= PROBE_TRIALS_MIN, `${probe.length} of ${PROBE_TRIALS_MIN} probe questions`);
  return problems;
}

/**
 * What the recogniser must have made of the synthetic clips, per contrast and side. Half of ALL clips that were said must
 * be heard as the word asked: on single words of the courses the same recognisers are wrong for about 14 % (en), 35 % (ja)
 * and 40 % (zh), so a sound that is there passes, and silence, garbage or a missing transcript does not. And three times
 * as many as the other word: a voice that does not make the difference is heard as either of the two by turns.
 */
export const RECOGNISED = { share: 0.5, timesFoil: 3 } as const;

export function recognisedProblems(categories: readonly { id: string }[], heard: Readonly<Record<string, z.infer<typeof Heard>>> | undefined): string[] {
  return categories.flatMap(({ id }) => {
    const { target, foil, unclear } = heard?.[id] ?? { target: 0, foil: 0, unclear: 0 };
    const said = target + foil + unclear;
    return [
      ...(said > 0 && target >= said * RECOGNISED.share ? [] : [`${id}: the recogniser heard ${target} of ${said} clips as the word, half are needed`]),
      ...(target >= foil * RECOGNISED.timesFoil ? [] : [`${id}: heard ${target} times as the word and ${foil} times as the other one`]),
    ];
  });
}

/** One language: the contrasts the app may offer, and a line for each one that it may not. */
export function compileEar(doc: EarContrasts, clips: EarClips | null) {
  const built = doc.contrasts.map((c) => toContrast(doc, c.id, clips?.clips ?? []));
  const rows = built.map((c) => {
    const heard = clips?.heard?.[c.id];
    const problems = [...offerProblems(c), ...(c.synthetic && clips !== null ? recognisedProblems(c.categories, heard) : [])];
    const bytes = (clips?.clips ?? []).filter((x) => x.contrast === c.id).reduce((n, x) => n + x.bytes, 0);
    return {
      id: c.id, offered: problems.length === 0, missing: problems,
      words: new Set(c.clips.map((x) => `${x.category}|${x.word}`)).size, clips: c.clips.length,
      voices: { training: new Set(trainingClips(c).map((x) => x.voice)).size, heldOut: new Set(heldOutClips(c).filter((x) => x.heldOut === "voice").map((x) => x.voice)).size },
      probe: c.probe,
      realFoils: c.clips.filter((x) => x.foil.real).length,
      ...(heard ? { recogniserHeard: heard } : {}),
      bytes,
    };
  });
  return { offered: built.filter((_, i) => rows[i]!.offered), rows };
}

const hasClipFile = (lang: string) => (key: string) => existsSync(safeResolve(earClipFile(lang, key)));

export function validateEar(): string[] {
  const errors: string[] = [];
  const covers = (readJson("content/sources/registry.json") as { sources: { id: string; covers: string[] }[] }).sources;
  const langs = earLanguages();
  const audioRoot = safeResolve("assets/audio");
  for (const dir of existsSync(audioRoot) ? readdirSync(audioRoot).filter((d) => d.endsWith("-ear")) : []) {
    const lang = dir.replace(/-ear$/, "");
    const known = new Set((langs.includes(lang) ? loadClips(lang)?.clips : undefined)?.map((c) => `${c.key}.opus`));
    for (const f of readdirSync(safeResolve("assets/audio", dir))) if (!known.has(f)) errors.push(`assets/audio/${dir}/${f}: not in ${clipsPath(lang)}`);
  }
  for (const lang of langs) {
    for (const [path, schema] of [[contrastsPath(lang), EarContrastsSchema], [clipsPath(lang), EarClipsSchema]] as const) {
      if (!existsSync(safeResolve(path))) continue;
      const parsed = schema.safeParse(readJson(path));
      if (!parsed.success) errors.push(...parsed.error.issues.slice(0, 5).map((i) => `${path}: ${i.path.join(".")}: ${i.message}`));
    }
    if (errors.length > 0) continue;
    const doc = loadContrasts(lang);
    const clips = loadClips(lang);
    if (doc.language !== lang) errors.push(`${contrastsPath(lang)}: language is ${doc.language}`);
    errors.push(...contrastErrors(doc));
    if (clips === null) continue;
    errors.push(...clipErrors(doc, clips, hasClipFile(lang)));
    for (const id of clips.registryIds) {
      if (!covers.some((s) => s.id === id && s.covers.some((c) => c === `${earAssetsDir(lang)}/`))) errors.push(`${clipsPath(lang)}: ${id} is no registered source of ${earAssetsDir(lang)}/`);
    }
  }
  return errors;
}

function assetsModule(lang: string, keys: readonly string[]): string {
  return [
    "/**", " * Generated by scripts/compile-content.ts — do not edit.", " * Ear lab clips (P5g): key → bundled Opus file.", " */",
    "/* eslint-disable @typescript-eslint/no-require-imports -- generated: Metro static asset requires */", "",
    "export const EAR_CLIP_ASSETS: Record<string, number> = {",
    ...keys.map((key) => `  ${JSON.stringify(key)}: require("../../../${earClipFile(lang, key)}"),`),
    "};", "",
  ].join("\n");
}

export function compileEarFiles(): CompiledFile[] {
  const files: CompiledFile[] = [];
  const languages: Record<string, unknown> = {};
  for (const lang of earLanguages()) {
    const doc = loadContrasts(lang);
    const clips = loadClips(lang);
    const { offered, rows } = compileEar(doc, clips);
    languages[lang] = { source: doc.source, contrasts: rows };
    if (offered.length === 0) continue;
    files.push({ relPath: `${EAR_ARTIFACT_ROOT}/${lang}-ear.json`, contents: `${canonicalJson({ language: lang, contrasts: offered })}\n` });
    files.push({ relPath: `${EAR_ARTIFACT_ROOT}/${lang}-ear-assets.ts`, contents: assetsModule(lang, [...new Set(offered.flatMap((c) => c.clips.map((x) => x.key)))].sort()) });
  }
  files.push({
    relPath: EAR_REPORT,
    contents: `${canonicalJson({ format: "ear-lab", version: 1, note: "P5g. A contrast is offered only with enough words, voices and probe questions; otherwise the app does not show it. probe says what its result can speak for: voices never trained with, questions with a new voice, questions with a new word. recogniserHeard counts every clip that was said, also the dropped ones: a technical signal, not a listening test.", languages })}\n`,
  });
  return files;
}
