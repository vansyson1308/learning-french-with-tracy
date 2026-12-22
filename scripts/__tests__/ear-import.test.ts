/** The way from a workflow artifact to the app, on a made-up artifact: tones instead of voices, in a folder of its own. */
import { afterAll, beforeAll, expect, test } from "bun:test";

import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import path from "path";

import { run } from "../ear-import";
import { holdOutForAll, oncePerContrast, SentencesSchema } from "../lib/ear-import";
import { clipErrors, compileEar, EarClipsSchema, loadContrasts, type EarClipDoc } from "../lib/ear-lab";
import { CORPORA } from "../lib/ear/corpora";
import { removeTempDirSync } from "../lib/pipeline";
import { SourceRegistrySchema } from "../../content/schema";

const REPO = path.resolve(import.meta.dir, "../..");
const TONE = readFileSync(path.join(import.meta.dir, "fixtures/ear-tone.opus"));

/** The same tone as another Ogg stream: a new serial number in every page, with the checksum it needs. */
function toneFile(serial: number): Buffer {
  const file = Buffer.from(TONE);
  for (let at = 0; at < file.length; ) {
    const segments = file[at + 26]!;
    const size = 27 + segments + file.subarray(at + 27, at + 27 + segments).reduce((a, b) => a + b, 0);
    file.writeUInt32LE(serial, at + 14);
    file.writeUInt32LE(0, at + 22);
    let crc = 0;
    for (const byte of file.subarray(at, at + size)) {
      crc = (crc ^ (byte << 24)) >>> 0;
      for (let i = 0; i < 8; i++) crc = (crc & 0x80000000 ? (crc << 1) ^ 0x04c11db7 : crc << 1) >>> 0;
    }
    file.writeUInt32LE(crc, at + 22);
    at += size;
  }
  return file;
}

type RawClip = Record<string, unknown> & { file: string; sentence: string; voice: string; word: string };

/** 12 word pairs, 8 speakers, a few sentences that a language course does not play. */
function writeArtifact(dir: string): RawClip[] {
  mkdirSync(path.join(dir, "clips"), { recursive: true });
  mkdirSync(path.join(dir, "content/reports"), { recursive: true });
  const pairs = ["사다/싸다", "살/쌀", "상/쌍", "시/씨", "소다/쏘다", "수다/쑤다", "사람/싸람", "서로/써로", "새/쌔", "속/쏙", "산/싼", "손/쏜"];
  const clips: RawClip[] = [];
  pairs.forEach((pair, i) => {
    const words = pair.split("/");
    for (let v = 1; v <= 8; v++) {
      const heldOut = v > 6 ? "voice" : i >= 10 ? "word" : null;
      if (heldOut === null && (i + v) % 2 === 1) continue;
      words.forEach((word, s) => {
        const file = `c${String(clips.length).padStart(3, "0")}.opus`;
        writeFileSync(path.join(dir, "clips", file), toneFile(1000 + clips.length));
        clips.push({
          contrast: "ko.s-ss", category: s === 0 ? "s" : "ss", word, foil: { category: s === 0 ? "ss" : "s", word: words[1 - s]!, real: i < 6 },
          voice: `v00${v}`, sex: v % 2 === 0 ? "f" : "m", file, sentence: v === 2 && i === 0 ? `그 사건은 ${word} 말했다` : `저는 ${word} 봅니다 ${"가나다라마바사아자차"[v]}`, heardAt: { from: 0.1, to: 0.3 }, durationSec: 0.6, bytes: 1, heldOut,
        });
      });
    }
  });
  writeFileSync(path.join(dir, "clips.json"), JSON.stringify({ language: "ko", trial: "utterances", stages: {}, clips }));
  writeFileSync(path.join(dir, "content/reports/ear-source.json"), JSON.stringify({ format: "ear-source", version: 1, note: "", languages: { ko: { corpus: { id: "zeroth-korean", licence: "CC-BY-4.0" }, contrasts: [] } } }));
  return clips;
}

let base: string;
let artifact: string;
let root: string;
let clips: RawClip[];
const go = (command: string, extra: Partial<Parameters<typeof run>[0]> = {}) => run({ command, lang: "ko", from: artifact, root, today: "2026-12-23", ...extra });
const read = (rel: string) => JSON.parse(readFileSync(path.join(root, rel), "utf8")) as unknown;
const decide = (use: (text: string) => boolean | null) => {
  const rel = "content/ko/ear/sentences.json";
  const list = SentencesSchema.parse(read(rel));
  writeFileSync(path.join(root, rel), JSON.stringify({ ...list, sentences: list.sentences.map((s) => ({ ...s, use: use(s.text) })) }));
};

beforeAll(() => {
  base = mkdtempSync(path.join(tmpdir(), "ear-import-"));
  artifact = path.join(base, "artifact");
  root = path.join(base, "root");
  clips = writeArtifact(artifact);
  for (const rel of ["content/ko/ear/contrasts.json", "content/sources/registry.json"]) {
    mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    copyFileSync(path.join(REPO, rel), path.join(root, rel));
  }
});
afterAll(() => removeTempDirSync(base));

test("nothing is imported before every sentence was read", () => {
  expect(go("sentences")[0]).toContain("132 sentences, 132 to read");
  expect(() => go("apply")).toThrow("132 sentence(s) not read yet");
  decide((text) => (text.includes("사건") ? false : true));
  // Listing again keeps what was decided.
  expect(go("sentences")[0]).toContain("0 to read");
  expect(existsSync(path.join(root, "assets"))).toBe(false);
});

test("a dry run writes nothing; the import writes files, list, report and attribution, and only what passes", () => {
  expect(go("apply", { dryRun: true }).at(-1)).toContain("nothing written");
  expect(existsSync(path.join(root, "assets"))).toBe(false);
  const lines = go("apply");
  expect(lines[0]).toContain("2 clip(s) left out with an unfit sentence");
  expect(lines.filter((l) => l.startsWith("left out ko."))).toHaveLength(2);

  const doc = EarClipsSchema.parse(read("content/ko/ear/clips.json"));
  expect(doc.clips).toHaveLength(clips.length - 2);
  expect(doc.clips.some((c) => c.sentence?.includes("사건"))).toBe(false);
  expect(readdirSync(path.join(root, "assets/audio/ko-ear")).sort()).toEqual(doc.clips.map((c) => `${c.key}.opus`).sort());
  const registry = SourceRegistrySchema.parse(read("content/sources/registry.json"));
  const source = registry.sources.find((s) => s.id === "zeroth-korean")!;
  expect(source.license).toBe("CC-BY-4.0");
  expect(source.attribution).toContain("Zeroth Project");
  expect(source.attribution).toContain("Changes:");
  expect(source.covers).toContain("assets/audio/ko-ear/");

  // From here on the compiler offers the contrast; nothing else has to be switched on.
  const { offered } = compileEar(loadContrasts("ko"), doc);
  expect(offered.map((c) => c.id)).toEqual(["ko.s-ss"]);
  expect(offered[0]!.clips.every((c) => c.sign === (c.category === "s" ? "ㅅ" : "ㅆ") && c.at !== undefined)).toBe(true);
  // A second import replaces the first.
  go("apply");
  expect(readdirSync(path.join(root, "assets/audio/ko-ear"))).toHaveLength(doc.clips.length);
  expect(SourceRegistrySchema.parse(read("content/sources/registry.json")).sources.filter((s) => s.id === "zeroth-korean")).toHaveLength(1);
});

test("what may not ship is refused", () => {
  const other = CORPORA.map((c) => ({ ...c }));
  expect(() => go("apply", { corpora: other.map((c) => (c.id === "zeroth-korean" ? { ...c, licenceSettled: false } : c)) })).toThrow("licence is not settled");
  expect(() => go("apply", { corpora: other.map((c) => (c.id === "zeroth-korean" ? { ...c, licence: "CC-BY-NC-4.0" } : c)) })).toThrow("not on the allowlist");
  expect(() => go("apply", { corpora: [] })).toThrow("not in scripts/lib/ear/corpora.json");
  const broken = path.join(base, "broken");
  writeArtifact(broken);
  writeFileSync(path.join(broken, "clips", clips[4]!.file), "ID3 not opus");
  expect(() => go("apply", { from: broken })).toThrow(`${clips[4]!.file}: not an Opus file`);
  const doc = JSON.parse(readFileSync(path.join(broken, "clips.json"), "utf8")) as { clips: RawClip[] };
  doc.clips[0]!.file = "../../secret.opus";
  writeFileSync(path.join(broken, "clips.json"), JSON.stringify(doc));
  expect(() => go("apply", { from: broken })).toThrow();
});

test("too few fit sentences: nothing is written and the reasons are named", () => {
  decide((text) => text.includes("사다") || text.includes("싸다"));
  expect(() => go("apply")).toThrow("ko.s-ss: ");
  expect(readdirSync(path.join(root, "assets/audio/ko-ear")).length).toBeGreaterThan(0);
});

test("what is held out is new in every contrast: voices and words are shared, a sentence of a probe leaves training", () => {
  const ko = loadContrasts("ko");
  const words = { "ko.s-ss": ["사다/싸다", "살/쌀", "상/쌍", "시/씨", "소/쏘", "서/써"], "ko.eo-o": ["거기/고기", "서/소", "더/도", "머/모", "버리/보리", "저/조"] };
  // The first two voices of each sex read for both contrasts, the others for one.
  const voices = { "ko.s-ss": ["v001", "v002", "v003", "v004", "v005", "v006", "v007", "v008"], "ko.eo-o": ["v001", "v002", "v003", "v004", "v011", "v012", "v013", "v014"] };
  const said: EarClipDoc[] = [];
  for (const contrast of ["ko.s-ss", "ko.eo-o"] as const) {
    const ids = ko.contrasts.find((c) => c.id === contrast)!.categories.map((c) => c.id);
    for (const voice of voices[contrast]) words[contrast].forEach((pair, i) => pair.split("/").forEach((word, s) => said.push({
      key: `ko-${contrast.slice(3)}-${voice}-${i}-${s}`, contrast, category: ids[s]!, word, foil: { category: ids[1 - s]!, word: pair.split("/")[1 - s]!, real: true },
      // Half the speakers read the same sentences.
      voice, sex: Number(voice.slice(1)) % 2 === 0 ? "f" : "m", heldOut: voice === "v008" ? "voice" : undefined, sentence: `${word} ${Number(voice.slice(1)) % 4 < 2 ? "가" : voice}`, heardAt: { from: 0, to: 0.4 }, durationSec: 2, bytes: 1,
    })));
  }
  const { clips: kept, dropped } = holdOutForAll(said);
  const list = { version: 1 as const, language: "ko", source: "human" as const, registryIds: ["x"], clips: kept };
  expect(clipErrors(ko, { ...list, clips: said }, () => true).length).toBeGreaterThan(0);
  expect(clipErrors(ko, list, () => true)).toEqual([]);
  expect(dropped).toBeGreaterThan(0);
  expect(kept.length + dropped).toBe(said.length);
  // One woman and one man are enough for both contrasts, because the shared voices are taken first.
  const held = [...new Set(kept.filter((c) => c.heldOut === "voice").map((c) => c.voice))];
  expect(held).toHaveLength(2);
  for (const contrast of ["ko.s-ss", "ko.eo-o"]) expect(new Set(kept.filter((c) => c.contrast === contrast && c.heldOut === "voice").map((c) => c.sex)).size).toBe(2);
});

test("a training sentence that says a held-out word is left out", () => {
  const clip = (word: string, voice: string, sentence: string, heldOut?: "word"): EarClipDoc => ({
    key: `ko-${voice}-${word}`, contrast: "ko.s-ss", category: "s", word, foil: { category: "ss", word: "x", real: false }, voice, sex: "f", heldOut, sentence, heardAt: { from: 0, to: 0.4 }, durationSec: 2, bytes: 1,
  });
  const { clips } = holdOutForAll([clip("사람", "v001", "그 사람 왔어요", "word"), clip("시간", "v002", "시간 있는 사람 있어요"), clip("소리", "v002", "소리가 커요")]);
  expect(clips.map((c) => c.word)).toEqual(["사람", "소리"]);
});

test("a recording with two words of one contrast is asked about once, for the rarer category; another contrast keeps it", () => {
  const clip = (key: string, contrast: string, category: string, word: string) => ({ key, contrast, category, word });
  const clips = [
    clip("k1", "ko.eo-o", "eo", "것이"), clip("k1", "ko.eo-o", "o", "보일지"), clip("k1", "ko.s-ss", "s", "사랑"),
    clip("k2", "ko.eo-o", "eo", "헐리는"), clip("k2", "ko.eo-o", "eo", "것을"),
  ];
  const kept = oncePerContrast(clips);
  expect(kept.map((c) => `${c.key} ${c.contrast} ${c.word}`)).toEqual(["k1 ko.eo-o 보일지", "k1 ko.s-ss 사랑", "k2 ko.eo-o 것을"]);
  expect(oncePerContrast([...clips].reverse()).map((c) => c.word).sort()).toEqual(kept.map((c) => c.word).sort());
});
