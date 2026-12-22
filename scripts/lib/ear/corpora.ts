/**
 * The corpora of P5g session A: which there are, whether a run may use one, and how each writes its sentences and
 * speakers. The readers are pure (text in, sentences out). They are also the privacy gate: Zeroth's AUDIO_INFO and
 * LibriSpeech's SPEAKERS.TXT hold people's names; a reader takes the sex and drops the rest, and every speaker gets a
 * running label of ours. Speakers a corpus marks as minors (AISHELL-3 age group A, under 14) are left out; group B, 14 to 25, may include minors
 * and is marked, so that adults are taken first.
 */

import table from "./corpora.json";
import { stableHash } from "./choose";
import type { Sex, Utterance } from "./types";

export type Pin = { bytes: number; sha256: string; lastModified: string; from: string };
export type Archive = { name: string; path?: string; url?: string; pin: Pin | null };
export type ReaderId = "zeroth" | "aishell3" | "librispeech";
export type Corpus = {
  id: string;
  lang: string;
  name: string;
  page: string;
  licence: string;
  pageQuote: string;
  attribution: string;
  /** True only when nothing speaks against the licence of the page; `licenceSource` says what was read. Extract publishes clips, so it needs this. */
  licenceSettled?: boolean;
  licenceSource: string;
  reader: ReaderId | null;
  checksums: string | null;
  archives: Archive[];
};

export const CORPORA = table.corpora as unknown as Corpus[];

/** OpenSLR and its two EU mirrors, fastest first (measured 2026-12-22); the hash decides whether a mirror's copy is right. */
export const OPENSLR_MIRRORS = ["https://openslr.elda.org", "https://openslr.trmal.net", "https://www.openslr.org"] as const;

export const archiveUrls = (a: Archive): string[] => (a.url !== undefined ? [a.url] : OPENSLR_MIRRORS.map((m) => `${m}/${a.path}`));

export function pinProblems(name: string, pin: Pin | null): string[] {
  if (pin === null) return [`${name} has no pin: run the workflow in probe mode first and commit the pin it prints`];
  const problems: string[] = [];
  if (!Number.isInteger(pin.bytes) || pin.bytes <= 0) problems.push(`${name}: pin.bytes must be a positive integer`);
  if (!/^[0-9a-f]{64}$/.test(pin.sha256)) problems.push(`${name}: pin.sha256 must be 64 hex digits`);
  if (!pin.from.trim()) problems.push(`${name}: pin.from must say where the file was hashed`);
  return problems;
}

/** Files of the course a language's extract reads (coverage, course words, spelling of the options). */
export const NEEDED_FILES: Readonly<Record<string, readonly string[]>> = {
  ko: ["content/ko/lexicon/lexemes.json", "content/ko/lexicon/derived/morphology.json"],
  zh: ["content/zh/lexicon/lexemes.json"],
};

/** The corpus a dispatch asks for, or why the run must not start. Checked before anything is downloaded. */
export function resolveRun(input: { lang: string; mode: string; corpus: string }, corpora: readonly Corpus[] = CORPORA, exists: (file: string) => boolean = () => true): { corpus: Corpus } | { problems: string[] } {
  if (input.mode !== "probe" && input.mode !== "extract") return { problems: [`mode "${input.mode}" is not probe or extract`] };
  const ofLang = corpora.filter((c) => c.lang === input.lang);
  if (ofLang.length === 0) return { problems: [`no corpus for "${input.lang}" (${[...new Set(corpora.map((c) => c.lang))].join(", ")}; ja has none with a clean licence)`] };
  const corpus = input.corpus === "" ? ofLang[0]! : ofLang.find((c) => c.id === input.corpus);
  if (!corpus) return { problems: [`corpus "${input.corpus}" is not one of ${input.lang}: ${ofLang.map((c) => c.id).join(", ")}`] };
  if (input.mode === "extract") {
    const problems = corpus.archives.flatMap((a) => pinProblems(a.name, a.pin));
    if (corpus.reader === null) problems.push(`${corpus.id} has no reader and no contrast words yet: it can only be probed`);
    if (corpus.licenceSettled !== true || !corpus.licenceSource.trim()) problems.push(`${corpus.id}: its licence is not settled, and extract publishes clips as an artifact; only probe is allowed (licenceSettled in scripts/lib/ear/corpora.json, plan/reports/P5g-source.md)`);
    for (const f of NEEDED_FILES[input.lang] ?? []) if (!exists(f)) problems.push(`${f} is missing on this branch: extract reads it after the download`);
    if (problems.length > 0) return { problems };
  }
  return { corpus };
}

// ---------------------------------------------------------------------------
// Readers
// ---------------------------------------------------------------------------

/** A sentence with the archive member that holds its sound. Members carry corpus speaker ids: they stay on the runner. */
export type IndexedUtterance = Utterance & { archive: string; member: string };
export type MetaFile = { archive: string; member: string; text: string };

type Raw = { corpusSpeaker: string; sex: Sex; accent?: string; mayBeMinor?: boolean; archive: string; member: string; text: string; units?: { text: string; pinyin: string }[] };

/** Archive members a reader needs besides the sound (tar --wildcards patterns). */
export const META_PATTERNS: Readonly<Record<ReaderId, readonly string[]>> = {
  zeroth: ["AUDIO_INFO", "*.trans.txt"],
  aishell3: ["spk-info.txt", "test/content.txt", "train/content.txt"],
  librispeech: ["LibriSpeech/SPEAKERS.TXT", "*.trans.txt"],
};

const lines = (text: string) => text.split(/\r?\n/).filter((l) => l.trim() !== "");
const dirOf = (member: string) => member.slice(0, member.lastIndexOf("/") + 1);

function readZeroth(files: readonly MetaFile[]): Raw[] {
  const sex = new Map<string, Sex>();
  for (const f of files.filter((x) => x.member.endsWith("AUDIO_INFO"))) {
    // SPEAKERID|NAME|SEX|SCRIPTID|DATASET — the name is never kept.
    for (const line of lines(f.text).slice(1)) {
      const [id, , s] = line.split("|");
      if (id && (s === "f" || s === "m")) sex.set(id.trim(), s);
    }
  }
  const out: Raw[] = [];
  for (const f of files.filter((x) => x.member.endsWith(".trans.txt"))) {
    for (const line of lines(f.text)) {
      const at = line.indexOf(" ");
      const id = line.slice(0, at);
      const speaker = id.split("_")[0]!;
      const s = sex.get(speaker);
      const text = line.slice(at + 1).normalize("NFC").trim();
      if (at > 0 && s && text) out.push({ corpusSpeaker: speaker, sex: s, archive: f.archive, member: `${dirOf(f.member)}${id}.flac`, text });
    }
  }
  return out;
}

function readAishell3(files: readonly MetaFile[]): Raw[] {
  const info = new Map<string, { sex: Sex; accent: string; mayBeMinor: boolean }>();
  for (const f of files.filter((x) => x.member.endsWith("spk-info.txt"))) {
    for (const line of lines(f.text)) {
      const [id, age, gender, accent] = line.split("\t").map((x) => x.trim());
      if (!id || id.startsWith("#") || (gender !== "female" && gender !== "male") || age === "A" || !age) continue;
      info.set(id, { sex: gender === "female" ? "f" : "m", accent: accent ?? "", mayBeMinor: age === "B" });
    }
  }
  const out: Raw[] = [];
  for (const f of files.filter((x) => x.member.endsWith("content.txt"))) {
    for (const line of lines(f.text)) {
      const [wav, body] = line.split("\t");
      if (!wav || !body) continue;
      const speaker = wav.slice(0, 7);
      const who = info.get(speaker);
      const parts = body.trim().split(/\s+/);
      if (!who || parts.length % 2 !== 0) continue;
      const units: { text: string; pinyin: string }[] = [];
      for (let i = 0; i < parts.length; i += 2) units.push({ text: parts[i]!, pinyin: parts[i + 1]! });
      out.push({ corpusSpeaker: speaker, sex: who.sex, accent: who.accent, ...(who.mayBeMinor ? { mayBeMinor: true } : {}), archive: f.archive, member: `${dirOf(f.member)}wav/${speaker}/${wav}`, text: units.map((u) => u.text).join(""), units });
    }
  }
  return out;
}

function readLibriSpeech(files: readonly MetaFile[]): Raw[] {
  const sex = new Map<string, Sex>();
  for (const f of files.filter((x) => x.member.endsWith("SPEAKERS.TXT"))) {
    // ID | SEX | SUBSET | MINUTES | NAME — the name is never kept.
    for (const line of lines(f.text)) {
      if (line.startsWith(";")) continue;
      const [id, s] = line.split("|").map((x) => x.trim());
      if (id && (s === "F" || s === "M")) sex.set(id, s === "F" ? "f" : "m");
    }
  }
  const out: Raw[] = [];
  for (const f of files.filter((x) => x.member.endsWith(".trans.txt"))) {
    for (const line of lines(f.text)) {
      const at = line.indexOf(" ");
      const id = line.slice(0, at);
      const speaker = id.split("-")[0]!;
      const s = sex.get(speaker);
      if (at > 0 && s) out.push({ corpusSpeaker: speaker, sex: s, archive: f.archive, member: `${dirOf(f.member)}${id}.flac`, text: line.slice(at + 1).trim() });
    }
  }
  return out;
}

const READERS: Readonly<Record<ReaderId, (files: readonly MetaFile[]) => Raw[]>> = { zeroth: readZeroth, aishell3: readAishell3, librispeech: readLibriSpeech };

/** The sentences of a corpus under our own labels: v001 … for speakers and u000001 … for sentences, in hash order. */
export function readCorpus(reader: ReaderId, files: readonly MetaFile[]): IndexedUtterance[] {
  const raw = READERS[reader](files);
  const speakers = [...new Set(raw.map((r) => r.corpusSpeaker))].map((s) => ({ s, h: stableHash(`${reader} ${s}`) })).sort((a, b) => (a.h < b.h ? -1 : 1));
  const label = new Map(speakers.map(({ s }, i) => [s, `v${String(i + 1).padStart(3, "0")}`] as const));
  return raw
    .map((r) => ({ r, h: stableHash(r.member) }))
    .sort((a, b) => (a.h < b.h ? -1 : 1))
    .map(({ r }, i) => ({
      id: `u${String(i + 1).padStart(6, "0")}`, speaker: label.get(r.corpusSpeaker)!, sex: r.sex, text: r.text,
      ...(r.units ? { units: r.units } : {}), ...(r.accent ? { accent: r.accent } : {}), ...(r.mayBeMinor ? { mayBeMinor: true } : {}), archive: r.archive, member: r.member,
    }));
}

// ---------------------------------------------------------------------------
// Probe
// ---------------------------------------------------------------------------

/** Members whose text the probe may show: licence and read-me files. Never speaker lists. */
export const isLicenceFile = (member: string) => /(^|\/)(licen[sc]e|copying|read[-_ ]?me|changelog|notice)[^/]*$/i.test(member) && !member.endsWith("/");

/** Visible text of a source page (tags, scripts and styles removed). */
export function pageText(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")
    .split("\n").map((l) => l.trim()).filter(Boolean).join("\n");
}

/** The lines of a text that speak of a licence, as written. */
export const licenceLines = (text: string): string[] =>
  text.split("\n").map((l) => l.trim()).filter((l) => /licen[sc]e|copyright|creative commons|cc[ -]by|non-?commercial|academic use|许可|授权|商用|저작권|라이선스/i.test(l));

/** "<md5>  <file>" of a published md5sum.txt. */
export function publishedMd5(md5sums: string, file: string): string | null {
  for (const line of lines(md5sums)) {
    const m = /^([0-9a-f]{32})\s+\*?(\S+)$/.exec(line.trim());
    if (m && m[2]!.split("/").at(-1) === file) return m[1]!;
  }
  return null;
}

/** The shape of an archive without speaker or sentence ids: every run of digits becomes "#". */
export function memberShapes(members: readonly string[]): { shape: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const m of members) {
    const shape = m.replace(/\d+/g, "#");
    counts.set(shape, (counts.get(shape) ?? 0) + 1);
  }
  return [...counts].map(([shape, count]) => ({ shape, count })).sort((a, b) => b.count - a.count || (a.shape < b.shape ? -1 : 1)).slice(0, 40);
}
