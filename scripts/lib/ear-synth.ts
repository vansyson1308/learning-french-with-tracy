/**
 * P5g: the synthetic side of the ear lab, for languages without a clean corpus of recordings (en, zh, ja). One more
 * layer of the audio pipeline (scripts/audio.ts --layer ear, dispatched through audio.yml): content/<lang>/ear/
 * voices.json names the voices, contrasts.json the word pairs, and `apply` writes clips.json.
 *
 * Every pair is said on both sides by the same voices, so a feedback can always play the other word. Held-out pairs are
 * said by held-out voices only. Synthetic voices are weak evidence (E8): the app labels these clips.
 */
import { existsSync, readFileSync } from "fs";

import { z } from "zod";

import { storyClipRecipe } from "./audio-recipe";
import type { CodecSettings } from "./audio-codec";
import { loadContrasts, pinyinSyllables, type EarClipDoc, type EarClips, type EarContrasts } from "./ear-lab";
import { englishHeard } from "./ear/english";
import { readJson, safeResolve } from "./pipeline";
import { receptionAssetKey } from "./reception";
import type { Voice } from "./tts";
import { isKana, pronunciationKana, toHiragana, tokensToPhonemes } from "./tts/ja-phonemes";
import { syllablePhonemes } from "./tts/zh-phonemes";

export const earVoicesPath = (lang: string) => `content/${lang}/ear/voices.json`;
/** Bitrate and loudness of the pipeline since P3f; clips are Opus from the start, whatever the other layers are. */
export const EAR_PIPELINE_VERSION = 3;
export const PROBE_CLIPS = 24;
const VOICES_PER_PAIR = 3;

const Pinned = z.strictObject({ path: z.string(), sha256: z.string().nullable(), bytes: z.number().nullable() });
export const EarVoicesSchema = z.strictObject({
  version: z.literal(1), language: z.string(), note: z.string(),
  voices: z.array(
    z.strictObject({
      id: z.string(), engine: z.literal("kokoro"), language: z.string(), sex: z.enum(["f", "m"]), heldOut: z.literal(true).optional(), note: z.string(), speaker: z.null(),
      files: z.record(z.string(), Pinned), declaredDataset: z.string().nullable(), declaredLicense: z.string().nullable(),
      status: z.enum(["candidate", "eligible", "excluded", "selected"]), gateReason: z.string().nullable(),
    })
  ),
});
export type EarVoices = z.infer<typeof EarVoicesSchema>;
export type EarVoice = EarVoices["voices"][number];

export const loadEarVoices = (lang: string): EarVoices | null => (existsSync(safeResolve(earVoicesPath(lang))) ? EarVoicesSchema.parse(JSON.parse(readFileSync(safeResolve(earVoicesPath(lang)), "utf8"))) : null);

/** The rules of the voices: enough to train with, somebody new for the probe, both sexes in training. */
export function earVoiceErrors(doc: EarVoices): string[] {
  const errors: string[] = [];
  const training = doc.voices.filter((v) => !v.heldOut);
  if (new Set(doc.voices.map((v) => v.id)).size !== doc.voices.length) errors.push("a voice appears twice");
  if (doc.voices.some((v) => v.language !== doc.language)) errors.push("a voice of another language");
  if (training.length < 4) errors.push(`${training.length} training voices, 4 needed`);
  for (const sex of ["f", "m"] as const) if (!training.some((v) => v.sex === sex)) errors.push(`no ${sex === "f" ? "woman" : "man"} among the training voices`);
  if (!doc.voices.some((v) => v.heldOut)) errors.push("no voice is held out for the probe");
  return errors;
}

/** Women and men in turn, so that any three voices in a row are mixed. */
function alternating(voices: readonly EarVoice[]): EarVoice[] {
  const [f, m] = [voices.filter((v) => v.sex === "f"), voices.filter((v) => v.sex === "m")];
  return Array.from({ length: Math.max(f.length, m.length) }, (_, i) => [f[i], m[i]]).flat().filter((v): v is EarVoice => v !== undefined);
}

export type EarTake = Omit<EarClipDoc, "key" | "durationSec" | "bytes" | "heard">;

/** Who says what, for one language. */
export function earTakes(contrasts: EarContrasts, voices: EarVoices): EarTake[] {
  const training = alternating(voices.voices.filter((v) => !v.heldOut));
  const fresh = alternating(voices.voices.filter((v) => v.heldOut));
  const takes: EarTake[] = [];
  for (const c of contrasts.contrasts) {
    const say = (pair: NonNullable<typeof c.pairs>[number], voice: EarVoice) =>
      pair.words.forEach((word, i) => {
        const other = pair.words[1 - i]!;
        takes.push({
          contrast: c.id, category: c.categories[i]!.id, ...word, foil: { category: c.categories[1 - i]!.id, ...other, real: true }, voice: voice.id, sex: voice.sex,
          ...(voice.heldOut ? { heldOut: "voice" as const } : {}),
        });
      });
    const trained = (c.pairs ?? []).filter((p) => !p.heldOut);
    const held = (c.pairs ?? []).filter((p) => p.heldOut);
    trained.forEach((pair, i) => {
      for (let k = 0; k < Math.min(VOICES_PER_PAIR, training.length); k++) say(pair, training[(i + k) % training.length]!);
    });
    for (const pair of held) for (const voice of fresh) say(pair, voice);
    // The rest of the probe: words of the training by a new voice.
    const rest = Math.max(0, PROBE_CLIPS / 2 - held.length * fresh.length);
    trained.slice(0, rest).forEach((pair, i) => say(pair, fresh[i % fresh.length]!));
  }
  return takes;
}

/** The phonemes of one word, from the authored pinyin or kana; null for English, which Kokoro reads from the text. */
export function takePhonemes(lang: string, take: Pick<EarTake, "word" | "reading">): string | null {
  if (lang === "zh") {
    if (take.reading === undefined) throw new Error(`${take.word}: no pinyin`);
    return pinyinSyllables(take.reading).map(({ base, tone }) => {
      const p = syllablePhonemes(base.replace(/ü/g, "v"), tone);
      if (p === null) throw new Error(`${take.word}: ${take.reading} is no Mandarin syllable`);
      return p;
    }).join("");
  }
  if (lang === "ja") {
    const kana = take.reading ?? take.word;
    if (!isKana(kana)) throw new Error(`${take.word}: no kana reading`);
    return tokensToPhonemes([{ kind: "kana", kana: pronunciationKana(kana) }]);
  }
  return null;
}

export type EarPlanClip = {
  clipId: string; layer: "ear"; courseId: null; language: string; text: string; segments: { voiceId: string; speaker: null; text: string; phonemes?: string }[];
  assetKey: string; pipelineVersion: number; codec: "opus"; take: EarTake;
};

export function earPlan(lang: string, contrasts: EarContrasts, voices: EarVoices, encoding: CodecSettings | undefined): EarPlanClip[] {
  return earTakes(contrasts, voices).map((take) => {
    const phonemes = takePhonemes(lang, take);
    // The key hashes the reading too: 行 read in two ways would be two clips.
    const keyed = take.reading === undefined ? take.word : `${take.word}|${take.reading}`;
    return {
      clipId: `${take.contrast}:${take.word}@${take.voice}`, layer: "ear", courseId: null, language: lang, text: take.word,
      segments: [{ voiceId: take.voice, speaker: null, text: take.word, ...(phonemes === null ? {} : { phonemes }) }],
      assetKey: receptionAssetKey(lang, [{ voiceId: take.voice, speaker: null, text: keyed }], EAR_PIPELINE_VERSION, storyClipRecipe(lang, [take.voice], "opus", encoding)),
      pipelineVersion: EAR_PIPELINE_VERSION, codec: "opus", take,
    };
  });
}

/** Problems that stop a run before anything is downloaded. */
export function earPlanProblems(lang: string): string[] {
  if (!existsSync(safeResolve(`content/${lang}/ear/contrasts.json`))) return [`${lang}: no content/${lang}/ear/contrasts.json`];
  const contrasts = loadContrasts(lang);
  if (contrasts.source !== "synthetic") return [`${lang}: the ear lab uses recordings of people (scripts/ear-import.ts), not synthetic voices`];
  const voices = loadEarVoices(lang);
  if (voices === null) return [`${lang}: no ${earVoicesPath(lang)}`];
  const problems = earVoiceErrors(voices).map((e) => `${earVoicesPath(lang)}: ${e}`);
  for (const v of voices.voices) {
    for (const [kind, file] of Object.entries(v.files)) if (!file.sha256) problems.push(`${earVoicesPath(lang)}: ${v.id}.${kind} has no pinned sha256 (run recon)`);
    if (v.status !== "eligible" && v.status !== "selected") problems.push(`${earVoicesPath(lang)}: ${v.id} is ${v.status}, the licence gate has not passed it`);
  }
  return problems;
}

// ---------------------------------------------------------------------------
// What the recogniser heard
// ---------------------------------------------------------------------------

export type Heard = "target" | "foil" | "unclear";
const bare = (text: string) => text.normalize("NFKC").replace(/[\p{P}\p{S}\s]/gu, "").toLowerCase();

/** `readings`: the Mandarin readings of a character (Unihan), to tell 白 from 拜 when neither is the word asked. */
export function heardAs(lang: string, take: Pick<EarTake, "word" | "reading" | "foil">, text: string, readings: (ch: string) => readonly string[] = () => []): Heard {
  const said = bare(text);
  const is = (o: { word: string; reading?: string }): boolean => {
    if (lang === "en") return englishHeard(o.word, text);
    if (said === bare(o.word)) return true;
    if (lang === "ja") return isKana(said) && toHiragana(said) === toHiragana(o.reading ?? o.word);
    if (lang === "zh" && [...said].length === 1) return readings(said).includes(o.reading ?? "");
    return false;
  };
  const [target, foil] = [is(take), is(take.foil)];
  return target ? "target" : foil ? "foil" : "unclear";
}

let unihan: Record<string, { kMandarin?: string }> | null = null;
export function mandarinReadings(ch: string): readonly string[] {
  unihan ??= (readJson("content/hanviet/unihan-readings.json") as { chars: Record<string, { kMandarin?: string }> }).chars;
  return unihan[ch]?.kMandarin?.split(" ") ?? [];
}

/** The committed clip list, with the count of what was heard (compileEar's gate reads it; no transcript counts as not heard). A clip heard as the other word is dropped with its partner, so both sides stay equally often. */
export function judgedClips(lang: string, plan: readonly EarPlanClip[], measured: (clip: EarPlanClip) => { durationSec: number; bytes: number; heard: string | null }, registryIds: readonly string[]): { clips: EarClips; dropped: string[] } {
  const rows = plan.map((clip) => {
    const { durationSec, bytes, heard } = measured(clip);
    return { clip, durationSec, bytes, heard: heard === null ? ("unclear" as const) : heardAs(lang, clip.take, heard, mandarinReadings) };
  });
  const pair = (c: EarPlanClip) => `${c.take.contrast}|${c.take.voice}|${[c.take.word, c.take.foil.word].sort().join("|")}`;
  const bad = new Set(rows.filter((r) => r.heard === "foil").map((r) => pair(r.clip)));
  const heard: NonNullable<EarClips["heard"]> = {};
  for (const r of rows) {
    const { contrast, category } = r.clip.take;
    const side = ((heard[contrast] ??= {})[category] ??= { target: 0, foil: 0, unclear: 0 });
    side[r.heard] += 1;
  }
  const clips = rows.filter((r) => !bad.has(pair(r.clip))).map(({ clip, durationSec, bytes, heard }): EarClipDoc => ({ key: clip.assetKey, ...clip.take, durationSec, bytes, heard: heard as "target" | "unclear" }));
  return {
    clips: { version: 1, language: lang, source: "synthetic", registryIds: [...registryIds], heard, clips: clips.sort((a, b) => (a.key < b.key ? -1 : 1)) },
    dropped: rows.filter((r) => r.heard === "foil").map((r) => r.clip.clipId),
  };
}

/** Plain voices for the engine: the ear lab's own fields stay in its file. */
export const asPipelineVoice = (v: EarVoice): Voice => v as unknown as Voice;
