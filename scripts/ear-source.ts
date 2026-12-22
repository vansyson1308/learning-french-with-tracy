/**
 * The human-speech source of the listening lab (P5g session A). Runs inside the dispatch-only workflow
 * .github/workflows/human-speech-source.yml; the choices are in scripts/lib/ear/ (pure, tested), this file does the IO.
 *
 *   resolve    --lang L --mode probe|extract [--corpus ID]   KEY=value lines for $GITHUB_ENV; exits 1 (before any
 *                                                            download) when extract has no pin or the corpus no reader
 *   urls       --corpus ID                                   "<archive>\t<url>\t<url>…" per archive
 *   room       --corpus ID --free-kb N                       exits 1 when the pinned (or announced) size does not fit
 *   probe      --corpus ID --dir DIR --out DIR               size, Last-Modified, hashes, licence texts, archive shape
 *   verify     --corpus ID --dir DIR                         bytes and sha256 against the pin
 *   index      --corpus ID --dir DIR --work DIR              sentences under our own labels (never uploaded)
 *   coverage   --work DIR                                    ko: how many sentences the A1–A2 course words cover
 *   select     --lang L --work DIR                           contrast words to try, and the archive members they need
 *   times-plan --lang L --work DIR                           input of scripts/ear-word-times.py
 *   cut        --lang L --work DIR --stage words|utterances  cut, level, encode, technical QA; writes the ASR plan
 *   judge      --lang L --work DIR --stage words|utterances  the ASR's verdict; prints NEXT=utterances|report
 *   report     --lang L --corpus ID --work DIR --out DIR     content/reports/ear-source.json, the clips, the attribution
 *
 * Privacy: no speaker name leaves a reader, no corpus speaker id leaves the work folder. Clips and lists carry v001-style
 * labels, and the Opus files no metadata.
 */

import { spawnSync } from "child_process";
import { createHash } from "crypto";
import { copyFileSync, createReadStream, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "fs";
import path from "path";

import { encodeOptions, opusKbpsOf } from "./lib/audio-codec";
import { decodeMonoF32, scanClipping } from "./lib/audio-clipping";
import { balance, gateProblems, goDecision, holdOut, optionAbsent, stableHash, stopRule, tally, withPartners, type BalanceOptions, type Paired, type StageResult } from "./lib/ear/choose";
import { archiveUrls, CORPORA, isLicenceFile, licenceLines, memberShapes, META_PATTERNS, pageText, publishedMd5, readCorpus, resolveRun, type Corpus, type IndexedUtterance, type MetaFile } from "./lib/ear/corpora";
import { koreanCoverage, summariseCoverage, type CoverageSummary } from "./lib/ear/coverage";
import { CUT, cutWindow, frameLevels, levelsOf, snrDb, spanHeard, spanTimes, syllablePlace, speechWindow, unitsOf, type HeardWord, type UnitKind } from "./lib/ear/cut";
import { englishCandidates, englishHeard } from "./lib/ear/english";
import { koreanCandidates, koreanHeardSide } from "./lib/ear/korean";
import { collectReadings, mandarinCandidates, mandarinHeard, syllablesOf, type HanziReadings, type MandarinWords, type Syllable } from "./lib/ear/mandarin";
import { contrastsOf, type Candidate } from "./lib/ear/types";
import { isKoreanName, koreanNames, unfitSentence, unfitSpelling } from "./lib/ear/unfit";
import { buildPlugin } from "./lib/languages";
import { technicalQa } from "./lib/piper-audio";
import { readJson } from "./lib/pipeline";
import { encodeFilter, loadEngines } from "./lib/tts";
import { parsePinyinReading } from "../src/lib/languages/zh";

const args = new Map<string, string>();
for (let i = 3; i < process.argv.length; i += 2) args.set(process.argv[i]!.replace(/^--/, ""), process.argv[i + 1] ?? "");
const opt = (name: string, fallback?: string): string => {
  const v = args.get(name) ?? fallback;
  if (v === undefined) throw new Error(`--${name} is required`);
  return v;
};
const corpusById = (id: string): Corpus => {
  const c = CORPORA.find((x) => x.id === id);
  if (!c) throw new Error(`unknown corpus "${id}"`);
  return c;
};
const save = (file: string, doc: unknown) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(doc, null, 2)}\n`);
};
const load = <T>(file: string): T => JSON.parse(readFileSync(file, "utf8")) as T;
const workFile = (name: string) => path.join(opt("work"), name);

/** While trying: many speakers and words, since QA drops a part. The final set is small (E4: 4–6 voices, plus the two held out). */
const TRY: BalanceOptions = { women: 10, men: 10, perCell: 8, perWord: 12, level: false };
const TRY_SHORT: BalanceOptions = { women: 12, men: 12, perCell: 8, perWord: 12, level: false };
/** More speakers than the gate asks for: a reader takes out about a fifth of the sentences afterwards. */
const FINAL: BalanceOptions = { women: 6, men: 6, perCell: 6, perWord: 4, level: true };
/** A whole utterance offered as one trial (the stop rule's fallback). */
const SHORT_UTTERANCE = { minSec: 0.8, maxSec: 6, units: { ko: 32, zh: 20, en: 16 } as Record<string, number> };

function tar(argv: string[], input?: string): string {
  const r = spawnSync("tar", argv, { encoding: "utf8", input, maxBuffer: 1024 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`tar ${argv.slice(0, 3).join(" ")}: ${(r.stderr ?? "").slice(-500)}`);
  return r.stdout;
}

async function hashes(file: string): Promise<{ bytes: number; sha256: string; md5: string }> {
  const sha = createHash("sha256");
  const md5 = createHash("md5");
  for await (const chunk of createReadStream(file, { highWaterMark: 8 * 1024 * 1024 })) {
    sha.update(chunk as Buffer);
    md5.update(chunk as Buffer);
  }
  return { bytes: statSync(file).size, sha256: sha.digest("hex"), md5: md5.digest("hex") };
}

async function headers(url: string): Promise<{ url: string; status: number | string; contentLength: string | null; lastModified: string | null; etag: string | null }> {
  try {
    const r = await fetch(url, { method: "HEAD", redirect: "follow", signal: AbortSignal.timeout(30_000) });
    return { url, status: r.status, contentLength: r.headers.get("content-length"), lastModified: r.headers.get("last-modified"), etag: r.headers.get("etag") };
  } catch (e) {
    return { url, status: String((e as Error).message ?? e), contentLength: null, lastModified: null, etag: null };
  }
}

function resolve() {
  const r = resolveRun({ lang: opt("lang"), mode: opt("mode"), corpus: opt("corpus", "") }, CORPORA, existsSync);
  if ("problems" in r) {
    for (const p of r.problems) console.error(`::error::${p}`);
    process.exit(1);
  }
  console.log(`CORPUS=${r.corpus.id}`);
  console.log(`PAGE=${r.corpus.page}`);
  console.log(`CHECKSUMS=${r.corpus.checksums ?? ""}`);
}

/** The pinned size, or before there is a pin what the first server that answers announces. */
async function room() {
  const c = corpusById(opt("corpus"));
  let bytes = 0;
  for (const a of c.archives) {
    let announced: number | null = a.pin?.bytes ?? null;
    for (const url of archiveUrls(a)) announced ??= Number((await headers(url)).contentLength) || null;
    if (announced === null) console.log(`${a.name}: no server announces a size`);
    bytes += announced ?? 0;
  }
  const free = Number(opt("free-kb")) * 1024;
  const need = bytes + 9e9; // the recordings taken out of it and the recognisers
  console.log(`archives ${(bytes / 1e9).toFixed(1)} GB, needed ${(need / 1e9).toFixed(1)} GB, free ${(free / 1e9).toFixed(1)} GB`);
  if (!(free > need)) {
    console.error(`::error::not enough disk for ${c.id}`);
    process.exit(1);
  }
}

async function probe() {
  const c = corpusById(opt("corpus"));
  const dir = opt("dir");
  const out = opt("out");
  mkdirSync(out, { recursive: true });
  const text = pageText(readFileSync(path.join(dir, "page.html"), "utf8"));
  writeFileSync(path.join(out, "source-page.txt"), `${c.page}\n\n${text}\n`);
  const sums = existsSync(path.join(dir, "md5sum.txt")) ? readFileSync(path.join(dir, "md5sum.txt"), "utf8") : null;
  const archives = [];
  for (const a of c.archives) {
    const file = path.join(dir, a.name);
    const h = await hashes(file);
    const members = tar(["-tzf", file]).split("\n").filter(Boolean);
    const licenceFiles = members.filter(isLicenceFile).slice(0, 20);
    const texts: { file: string; licenceLines: string[] }[] = [];
    licenceFiles.forEach((m, i) => {
      const body = tar(["-xzOf", file, "--occurrence=1", m]);
      const name = `${a.name}.${i + 1}.${path.basename(m)}`;
      writeFileSync(path.join(out, name.endsWith(".txt") ? name : `${name}.txt`), body);
      texts.push({ file: m, licenceLines: licenceLines(body) });
    });
    const heads = await Promise.all(archiveUrls(a).map(headers));
    const published = sums === null ? null : publishedMd5(sums, a.name);
    archives.push({
      name: a.name, ...h, lastModified: heads.find((x) => x.lastModified)?.lastModified ?? null, servers: heads,
      publishedMd5: published, publishedMd5Matches: published === null ? null : published === h.md5,
      committedPin: a.pin, pinMatches: a.pin === null ? null : a.pin.bytes === h.bytes && a.pin.sha256 === h.sha256,
      members: members.length, shape: memberShapes(members), licenceFiles: texts,
    });
  }
  const doc = {
    corpus: c.id, page: c.page, pageLicenceLines: licenceLines(text), pageSaysWhatWeRecorded: text.includes(c.pageQuote), recordedQuote: c.pageQuote, checksumsPublished: c.checksums ?? "none on the source page", archives,
    note: "An archive with no licence file says nothing about its licence: then only the source page does.",
  };
  save(path.join(out, "probe.json"), doc);
  console.log(JSON.stringify(doc, null, 2));
  for (const a of archives) console.log(`\npin for scripts/lib/ear/corpora.json, ${a.name}:\n${JSON.stringify({ bytes: a.bytes, sha256: a.sha256, lastModified: a.lastModified, from: `probe run ${process.env.GITHUB_RUN_ID ?? "(local)"}` })}`);
  const bad = archives.filter((a) => a.publishedMd5Matches === false || a.pinMatches === false);
  if (bad.length > 0 || !doc.pageSaysWhatWeRecorded) {
    for (const a of bad) console.error(`::error::${a.name}: the file does not match ${a.publishedMd5Matches === false ? "the published md5" : "the committed pin"}`);
    if (!doc.pageSaysWhatWeRecorded) console.error(`::error::the source page no longer says "${c.pageQuote}": read source-page.txt before anything else`);
    process.exit(1);
  }
}

async function verify() {
  const c = corpusById(opt("corpus"));
  let ok = true;
  for (const a of c.archives) {
    const h = await hashes(path.join(opt("dir"), a.name));
    const good = a.pin !== null && h.bytes === a.pin.bytes && h.sha256 === a.pin.sha256;
    console.log(`${good ? "ok  " : "FAIL"} ${a.name} ${h.bytes} ${h.sha256}`);
    if (!good) ok = false;
  }
  if (!ok) {
    console.error("::error::an archive differs from its pin: the source changed or the transfer is damaged; nothing was extracted");
    process.exit(1);
  }
}

function index() {
  const c = corpusById(opt("corpus"));
  if (c.reader === null) throw new Error(`${c.id} has no reader`);
  const files: MetaFile[] = [];
  const walk = (root: string, archive: string) => {
    for (const e of readdirSync(root, { recursive: true, withFileTypes: true })) {
      if (!e.isFile()) continue;
      const abs = path.join(e.parentPath, e.name);
      files.push({ archive, member: path.relative(root, abs).split(path.sep).join("/"), text: readFileSync(abs, "utf8") });
    }
  };
  for (const a of c.archives) {
    const root = workFile(`meta/${a.name}`);
    mkdirSync(root, { recursive: true });
    // A pattern that matches nothing in one of several archives is not an error; an empty index is.
    spawnSync("tar", ["-xzf", path.join(opt("dir"), a.name), "-C", root, "--wildcards", ...META_PATTERNS[c.reader]], { stdio: "ignore" });
    walk(root, a.name);
  }
  // LibriSpeech repeats SPEAKERS.TXT in each archive; the readers take the union.
  const utterances = readCorpus(c.reader, files);
  if (utterances.length === 0) throw new Error(`${c.id}: no sentence was read; the archive layout changed`);
  save(workFile("index.json"), utterances);
  const speakers = new Map(utterances.map((u) => [u.speaker, u.sex] as const));
  const women = [...speakers.values()].filter((s) => s === "f").length;
  console.log(`${utterances.length} sentences, ${speakers.size} speakers (${women} women, ${speakers.size - women} men), ${new Set(utterances.map((u) => u.text)).size} distinct texts`);
}

type LexemeDoc = { lexemes: { surface: string; lemma: string; lookupForm: string; partOfSpeech: string; reading?: { pinyin?: string } }[] };

function coverage() {
  const lex = readJson("content/ko/lexicon/lexemes.json") as LexemeDoc;
  const morph = readJson("content/ko/lexicon/derived/morphology.json") as { verbs: { lemma: string; rows: { mot: string }[] }[] };
  const lemmas = new Set(lex.lexemes.map((l) => l.lemma));
  const measure = koreanCoverage({
    surfaces: lex.lexemes.flatMap((l) => [l.surface, l.lemma, l.lookupForm]),
    verbLemmas: lex.lexemes.filter((l) => l.partOfSpeech === "verb" || l.partOfSpeech === "adjective").map((l) => l.lemma),
    forms: morph.verbs.filter((v) => lemmas.has(v.lemma)).flatMap((v) => v.rows.map((r) => r.mot)).filter((m) => /^[가-힣 ]+$/.test(m)),
  });
  const texts = [...new Set(load<IndexedUtterance[]>(workFile("index.json")).map((u) => u.text))].sort();
  const rows = texts.map((text) => ({ text, ...measure(text) }));
  const doc = { courseWords: lex.lexemes.length, ...summariseCoverage(rows) };
  save(workFile("coverage.json"), doc);
  console.log(JSON.stringify(doc, null, 2));
  for (const r of rows.sort((a, b) => b.strict - a.strict || b.byToken - a.byToken).slice(0, 15)) console.log(`${r.strict.toFixed(2)} ${r.byToken.toFixed(2)} ${r.upper.toFixed(2)} ${r.text}`);
}

function mandarinWords(): MandarinWords {
  const out = new Map<string, Syllable[]>();
  for (const l of (readJson("content/zh/lexicon/lexemes.json") as LexemeDoc).lexemes) {
    const chars = [...l.surface];
    const reading = l.reading?.pinyin ? parsePinyinReading(l.reading.pinyin) : null;
    if (reading && chars.length >= 2 && chars.length <= 4 && chars.length === reading.length && chars.every((ch) => /\p{Script=Han}/u.test(ch))) out.set(l.surface, reading.map((s) => ({ base: s.base.replace(/ü/g, "v"), tone: s.tone })));
  }
  return out;
}

/** The words of the fit sentences, each with its wrong option. The options that are words come from the whole corpus. */
function pairedOf(lang: string, all: readonly IndexedUtterance[]): { paired: Paired[]; unfit: Record<string, number> } {
  const unfit: Record<string, number> = {};
  const names = lang === "ko" ? koreanNames(all.map((u) => u.text)) : undefined;
  // What a reader of an earlier run refused is not offered again.
  const readList = `content/${lang}/ear/sentences.json`;
  const refused = new Set(existsSync(readList) ? load<{ sentences: { text: string; use: boolean | null }[] }>(readList).sentences.filter((s) => s.use === false).map((s) => s.text) : []);
  const fit = all.filter((u) => {
    const why = refused.has(u.text) ? "refused by a reader" : unfitSentence(lang, u, names);
    if (why !== null) unfit[why] = (unfit[why] ?? 0) + 1;
    return why === null;
  });
  const byId = new Map(fit.map((u) => [u.id, u] as const));
  const kind = unitKind(lang);
  const absent = (c: Candidate, o: { word: string; said?: string }) => optionAbsent(byId.get(c.utterance)!, o, kind);
  let candidates: Candidate[];
  let realWord: (s: { word: string }) => string | null;
  if (lang === "ko") {
    const spoken = new Set(all.flatMap((u) => u.text.split(/\s+/u)));
    candidates = fit.flatMap((u) => {
      const words = u.text.split(/\s+/u);
      const at = new Map<number, number>(); // first syllable → index of the word
      words.reduce((n, w, i) => (at.set(n, i), n + [...w].length), 0);
      return koreanCandidates(u).filter((c) => !isKoreanName(c.word, words[at.get(c.from)! + 1] ?? null, names!));
    });
    realWord = (s) => (spoken.has(s.word) ? s.word : null);
  } else if (lang === "zh") {
    const words = mandarinWords();
    const syllables = syllablesOf(all.map((u) => u.units ?? []));
    const byPinyin = new Map([...words].sort(([a], [b]) => (a < b ? 1 : -1)).map(([w, syl]) => [syl.map((x) => `${x.base}${x.tone}`).join(" "), w] as const));
    candidates = fit.flatMap((u) => mandarinCandidates(u, words, syllables));
    realWord = (s) => byPinyin.get(s.word) ?? null;
  } else {
    candidates = fit.flatMap((u) => englishCandidates(u));
    realWord = (s) => s.word;
  }
  return { paired: withPartners(candidates.filter((c) => !unfitSpelling(c.word)), { realWord, absent, unfit: unfitSpelling, pinyin: lang === "zh" }), unfit };
}
const unitKind = (lang: string): UnitKind => (lang === "ko" || lang === "zh" ? "characters" : "words");

type Requests = { words: Paired[]; utterances: Paired[]; supply: Record<string, unknown> };

function select() {
  const lang = opt("lang");
  const all = load<IndexedUtterance[]>(workFile("index.json"));
  const byId = new Map(all.map((u) => [u.id, u] as const));
  const kind = unitKind(lang);
  const { paired, unfit } = pairedOf(lang, all);
  // Speakers who may be minors are tried besides the adults, so that the report can do without them if the gate allows.
  const minors = new Set(all.filter((u) => u.mayBeMinor).map((u) => u.speaker));
  const pick = (own: readonly Paired[], how: BalanceOptions) => [...balance(own.filter((c) => !minors.has(c.speaker)), how), ...balance(own.filter((c) => minors.has(c.speaker)), how)];
  const requests: Requests = { words: [], utterances: [], supply: {} };
  for (const spec of contrastsOf(lang)) {
    const own = paired.filter((c) => c.contrast === spec.id);
    // Sentence starts and real-word options first, inside balance().
    const words = pick(own, TRY);
    const short = own.filter((c) => {
      const units = unitsOf(byId.get(c.utterance)!.text, kind);
      const text = kind === "words" ? ` ${units.join(" ")} ` : units.join("");
      const mark = (w: string) => (kind === "words" ? ` ${w} ` : w);
      return !c.needsPause && units.length <= (SHORT_UTTERANCE.units[lang] ?? 16) && text.split(mark(c.word)).length === 2;
    });
    const utterances = pick(short, TRY_SHORT);
    requests.words.push(...words);
    requests.utterances.push(...utterances);
    requests.supply[spec.id] = {
      candidates: own.length, withoutPause: own.filter((c) => !c.needsPause).length, inShortSentences: short.length, speakers: new Set(own.map((c) => c.speaker)).size,
      words: Object.fromEntries(spec.categories.map((k) => [k, new Set(own.filter((c) => c.category === k).map((c) => c.word)).size])),
      realOptionWords: new Set(own.filter((c) => c.foil.real).map((c) => c.word)).size, toTry: words.length, sentencesToTry: utterances.length,
    };
  }
  requests.supply.sentences = { all: all.length, unfit };
  save(workFile("requests.json"), requests);
  console.log(JSON.stringify(requests.supply, null, 2));
  const needed = new Set([...requests.words, ...requests.utterances].map((c) => c.utterance));
  const members = new Map<string, string[]>();
  for (const id of needed) {
    const u = byId.get(id)!;
    members.set(u.archive, [...(members.get(u.archive) ?? []), u.member]);
  }
  for (const [archive, list] of members) writeFileSync(workFile(`members-${archive}.txt`), `${list.sort().join("\n")}\n`);
  console.log(`${needed.size} recordings needed`);
  if (needed.size === 0) throw new Error("no contrast word was found in the transcripts");
}

const soundOf = (u: IndexedUtterance) => workFile(`src/${u.archive}/${u.member}`);

function timesPlan() {
  const lang = opt("lang");
  const byId = new Map(load<IndexedUtterance[]>(workFile("index.json")).map((u) => [u.id, u] as const));
  const requests = load<Requests>(workFile("requests.json"));
  // Whole sentences are timed as well: the app marks the place to listen at.
  const ids = [...new Set([...requests.words, ...requests.utterances].map((c) => c.utterance))].sort();
  save(workFile("times-plan.json"), { language: lang, items: ids.map((id) => ({ id, path: path.resolve(soundOf(byId.get(id)!)) })) });
  console.log(`${ids.length} sentences to time`);
}

type Clip = Paired & { key: string; file: string; durationSec: number; bytes: number; /** Whole sentences: where the asked syllable is heard, in seconds of the clip. */ heardAt?: { from: number; to: number } };
type CutDoc = { clips: Clip[]; notCut: Record<string, Record<string, number>>; technical: Record<string, Record<string, number>>; attempted: Record<string, number> };

const count = (into: Record<string, Record<string, number>>, contrast: string, why: string) => {
  const row = (into[contrast] ??= {});
  row[why] = (row[why] ?? 0) + 1;
};
const bySaidOrText = (readings: HanziReadings | null) => (a: string, b: string) => {
  if (a === b) return true;
  if (readings === null) return false;
  const x = readings.get(a);
  const y = readings.get(b);
  return x !== undefined && y !== undefined && [...x].some((r) => y.has(r));
};
function readingsFor(lang: string, all: readonly IndexedUtterance[]): HanziReadings | null {
  return lang === "zh" ? collectReadings(all.map((u) => u.units ?? []), mandarinWords()) : null;
}

/** One clip through the existing recipe: loudness, Opus limiter, short-word padding, 24 kHz mono Opus, no metadata. */
function encode(source: string, window: { start: number; end: number }, text: string, out: string): void {
  const engines = loadEngines();
  const pipelineVersion = 4;
  const length = window.end - window.start;
  const recipe = encodeFilter({ pipelineVersion, codec: "opus", segments: [{ voiceId: "human", speaker: null, text }] }, engines.loudness);
  const filter = [`atrim=start=${window.start.toFixed(3)}:end=${window.end.toFixed(3)}`, "asetpts=PTS-STARTPTS", "afade=t=in:d=0.005", `afade=t=out:st=${Math.max(0, length - 0.01).toFixed(3)}:d=0.01`, recipe].filter(Boolean).join(",");
  const options = encodeOptions("opus", { sampleRateHz: engines.encoding.sampleRateHz, channels: 1, mp3Kbps: engines.encoding.mp3Kbps, opusKbps: opusKbpsOf(engines.encoding) });
  const r = spawnSync("ffmpeg", ["-v", "error", "-nostdin", "-y", "-i", source, "-af", filter, "-fflags", "+bitexact", "-flags:a", "+bitexact", ...options.split(" "), out], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${(r.stderr ?? "").slice(-300)}`);
}

function cut() {
  const lang = opt("lang");
  const stage = opt("stage");
  const plugin = buildPlugin(lang);
  const band: [number, number] = [plugin.charsPerSecBand.min, plugin.charsPerSecBand.max];
  const all = load<IndexedUtterance[]>(workFile("index.json"));
  const byId = new Map(all.map((u) => [u.id, u] as const));
  const readings = readingsFor(lang, all);
  const same = bySaidOrText(readings);
  const times = load<{ words: Record<string, HeardWord[]> }>(workFile("times.json")).words;
  const requests = load<Requests>(workFile("requests.json"))[stage === "words" ? "words" : "utterances"];
  const outDir = workFile(`clips-${stage}`);
  mkdirSync(outDir, { recursive: true });
  const doc: CutDoc = { clips: [], notCut: {}, technical: {}, attempted: {} };
  // One decode per sentence, however many words it gives.
  const cache = new Map<string, { samples: Float32Array; rate: number; levels: ReturnType<typeof levelsOf> }>();
  for (const c of [...requests].sort((a, b) => (a.utterance < b.utterance ? -1 : 1))) {
    const u = byId.get(c.utterance)!;
    const source = soundOf(u);
    let sound = cache.get(u.id);
    if (!sound) {
      cache.clear();
      const d = decodeMonoF32(source);
      sound = { samples: d.samples, rate: d.sampleRate, levels: levelsOf(frameLevels(d.samples, d.sampleRate)) };
      cache.set(u.id, sound);
    }
    const length = sound.samples.length / sound.rate;
    let window = { start: 0, end: length };
    let heardAt: Clip["heardAt"];
    if (stage === "words") {
      const span = spanTimes(unitsOf(u.text, unitKind(lang)), times[u.id] ?? [], c.from, c.to, unitKind(lang), same);
      if ("problem" in span) {
        count(doc.notCut, c.contrast, span.problem);
        continue;
      }
      const w = cutWindow(span, sound.levels);
      if ("problem" in w) {
        count(doc.notCut, c.contrast, w.problem);
        continue;
      }
      if (c.needsPause && w.pauseBeforeSec < CUT.pauseSec) {
        count(doc.notCut, c.contrast, "no pause before the word: it is not said as written");
        continue;
      }
      window = w;
    } else {
      window = speechWindow(sound.levels) ?? window;
      const said = window.end - window.start;
      if (said < SHORT_UTTERANCE.minSec || said > SHORT_UTTERANCE.maxSec) {
        count(doc.notCut, c.contrast, "the sentence is not 0.8 to 6 s long");
        continue;
      }
      const span = spanTimes(unitsOf(u.text, unitKind(lang)), times[u.id] ?? [], c.from, c.to, unitKind(lang), same);
      if ("problem" in span) {
        count(doc.notCut, c.contrast, `no place to mark: ${span.problem}`);
        continue;
      }
      heardAt = syllablePlace(span, { at: c.at, of: c.to - c.from }, window);
    }
    // From here on a failure is a failure of QA: it counts for the stop rule.
    doc.attempted[c.contrast] = (doc.attempted[c.contrast] ?? 0) + 1;
    if (snrDb(sound.levels) < CUT.minSnrDb) {
      count(doc.technical, c.contrast, "noisy recording");
      continue;
    }
    if (scanClipping(sound.samples.subarray(Math.floor(window.start * sound.rate), Math.ceil(window.end * sound.rate)), sound.rate).runs > 0) {
      count(doc.technical, c.contrast, "clipped in the recording");
      continue;
    }
    const text = stage === "words" ? c.word : u.text;
    const key = stableHash(`${stage} ${c.id}`).slice(0, 20);
    const file = path.join(outDir, `${key}.opus`);
    encode(source, window, text, file);
    const qa = technicalQa(file, text, lang, band);
    if (qa.technical === "fail") {
      for (const issue of qa.technicalIssues) count(doc.technical, c.contrast, issue.replace(/-?\d+(\.\d+)?/g, "#").slice(0, 80));
      continue;
    }
    doc.clips.push({ ...c, key, file: path.basename(file), durationSec: qa.durationSec, bytes: qa.bytes, ...(heardAt ? { heardAt } : {}) });
  }
  save(workFile(`cut-${stage}.json`), doc);
  save(workFile(`asr-plan-${stage}.json`), { language: lang, normalization: plugin.normalizeForAsr, clips: doc.clips.map((c) => ({ clipId: c.id, assetKey: c.key, codec: "opus", text: stage === "words" ? c.word : byId.get(c.utterance)!.text })) });
  console.log(JSON.stringify({ stage, tried: requests.length, attempted: doc.attempted, notCut: doc.notCut, technical: doc.technical, toTheRecogniser: doc.clips.length }, null, 2));
}

type AsrResult = { text: string; wer: number; model?: string };
type Judged = { passed: Clip[]; attempted: Record<string, number>; failed: Record<string, Record<string, number>>; model: string };
/** A whole utterance passes with this share of wrong characters or words at most (the audit's review level is of this order). */
const UTTERANCE_MAX_ERROR = 0.2;
const WORD_MAX_ERROR = 0.34;

function judge() {
  const lang = opt("lang");
  const stage = opt("stage");
  const doc = load<CutDoc>(workFile(`cut-${stage}.json`));
  const asr = load<Record<string, AsrResult>>(workFile(`asr-${stage}.json`));
  const all = load<IndexedUtterance[]>(workFile("index.json"));
  const byId = new Map(all.map((u) => [u.id, u] as const));
  const readings = readingsFor(lang, all);
  const kind = unitKind(lang);
  const out: Judged = { passed: [], attempted: doc.attempted, failed: structuredClone(doc.technical), model: Object.values(asr)[0]?.model ?? "none" };
  for (const c of doc.clips) {
    const heard = asr[c.id] ?? { text: "", wer: 1 };
    const units = unitsOf(heard.text, kind);
    let why: string | null = null;
    if (units.length === 0) why = "the recogniser heard nothing";
    else if (stage === "utterances") {
      const target = unitsOf(byId.get(c.utterance)!.text, kind);
      if (!spanHeard(target, units, c.from, c.to, bySaidOrText(readings))) why = "the recogniser did not hear the word in the sentence";
      else if (lang !== "zh" && heard.wer > UTTERANCE_MAX_ERROR) why = "the recogniser heard another sentence";
    } else {
      const wanted = unitsOf(c.word, kind);
      const joined = kind === "words" ? units.join(" ") : units.join("");
      const ok = lang === "zh" ? mandarinHeard({ said: c.said!, at: c.at }, joined, readings!) : lang === "ko" ? koreanHeardSide(c.contrast, c.word, joined) && heard.wer <= WORD_MAX_ERROR : englishHeard(c.word, joined);
      if (units.length !== wanted.length) why = "the recogniser heard more or less than the word (cut or overlap)";
      else if (joined === c.foil.word) why = "the recogniser heard the other word of the pair";
      else if (!ok) why = "the recogniser heard another word";
    }
    if (why === null) out.passed.push(c);
    else count(out.failed, c.contrast, why);
  }
  save(workFile(`judged-${stage}.json`), out);
  const total = (r: Judged): StageResult => ({ attempted: Object.values(r.attempted).reduce((a, b) => a + b, 0), passed: r.passed.length });
  const words = total(stage === "words" ? out : load<Judged>(workFile("judged-words.json")));
  const decision = stopRule(words, stage === "words" ? null : total(out));
  save(workFile("decision.json"), { decision, words, utterances: stage === "words" ? null : total(out) });
  console.error(JSON.stringify({ stage, decision, attempted: out.attempted, passed: out.passed.length, failed: out.failed }, null, 2));
  console.log(`NEXT=${stage === "words" && decision.use === "undecided" && words.attempted > 0 ? "utterances" : "report"}`);
}

type LanguageReport = {
  corpus: { id: string; name: string; page: string; licence: string; archives: { name: string; bytes: number; sha256: string }[] };
  recognisers: { times: string; check: string; note: string };
  trial: string;
  reason: string;
  go: boolean | null;
  contrasts: unknown[];
  coverage?: CoverageSummary & { courseWords: number };
};

function recognisers(times: string, check: string): LanguageReport["recognisers"] {
  const family = (m: string) => (/whisper/i.test(m) ? "whisper" : m.split(":")[0]!);
  return { times, check, note: family(times) === family(check) ? "the same model family finds the word and checks it: a weaker check than two independent recognisers" : "two independent recognisers" };
}

/** What a licence asks to travel with the clips: its address, and for Apache-2.0 a copy (section 4a). */
const LICENCE_URL: Readonly<Record<string, string>> = { "CC-BY-4.0": "https://creativecommons.org/licenses/by/4.0/", "Apache-2.0": "https://www.apache.org/licenses/LICENSE-2.0" };

function report() {
  const lang = opt("lang");
  const c = corpusById(opt("corpus"));
  const out = opt("out");
  const { decision, words, utterances } = load<{ decision: ReturnType<typeof stopRule>; words: StageResult; utterances: StageResult | null }>(workFile("decision.json"));
  const stage = decision.use === "utterances" ? "utterances" : "words";
  const judged = load<Judged>(workFile(`judged-${stage}.json`));
  const cutDoc = load<CutDoc>(workFile(`cut-${stage}.json`));
  mkdirSync(path.join(out, "clips"), { recursive: true });
  const list: unknown[] = [];
  const all = load<IndexedUtterance[]>(workFile("index.json"));
  const byId = new Map(all.map((u) => [u.id, u] as const));
  const minors = new Set(all.filter((u) => u.mayBeMinor).map((u) => u.speaker));
  let passing = 0;
  const contrasts = contrastsOf(lang).map((spec) => {
    const survivors = judged.passed.filter((x) => x.contrast === spec.id);
    // The option was chosen with the sentence in view and stays; it is checked once more on what is really published.
    const usable = decision.use === "synthetic" || decision.use === "undecided" ? [] : survivors.filter((x) => optionAbsent(byId.get(x.utterance)!, x.foil, unitKind(lang)));
    let chosen = balance(usable.filter((x) => !minors.has(x.speaker)), FINAL);
    let problems = gateProblems(tally(spec.id, chosen), chosen);
    if (problems.length > 0 && usable.some((x) => minors.has(x.speaker))) {
      chosen = balance(usable, { ...FINAL, last: minors });
      problems = gateProblems(tally(spec.id, chosen), chosen);
    }
    const t = tally(spec.id, chosen);
    if (problems.length === 0) passing += 1;
    const held = holdOut(chosen);
    for (const x of chosen) {
      copyFileSync(workFile(`clips-${stage}/${x.file}`), path.join(out, "clips", x.file));
      list.push({ contrast: spec.id, category: x.category, word: x.word, ...(x.said ? { said: x.said } : {}), foil: x.foil, voice: x.speaker, sex: x.sex, file: x.file, ...(stage === "utterances" ? { sentence: byId.get(x.utterance)!.text, heardAt: x.heardAt } : {}), durationSec: x.durationSec, bytes: x.bytes, heldOut: held.speakers.includes(x.speaker) ? "voice" : held.words.includes(x.word) ? "word" : null });
    }
    const attempted = judged.attempted[spec.id] ?? 0;
    return {
      id: spec.id, meets: problems.length === 0, missing: problems, ...{ items: t.items, clips: t.clips, speakers: t.speakers, women: t.women, men: t.men },
      // realOption: the wrong option is a word; swappedOption: only a spelling (the screen asks for the spelling, not the word).
      byCategory: Object.fromEntries(spec.categories.map((k) => {
        const own = chosen.filter((x) => x.category === k);
        const items = new Set(own.map((x) => x.word));
        const real = new Set(own.filter((x) => x.foil.real).map((x) => x.word));
        return [k, { items: items.size, realOption: real.size, swappedOption: items.size - real.size, clips: own.length, speakers: new Set(own.map((x) => x.speaker)).size }];
      })),
      ...(minors.size > 0 ? { speakersWhoMayBeMinors: new Set(chosen.filter((x) => minors.has(x.speaker)).map((x) => x.speaker)).size } : {}),
      qa: { attempted, passed: survivors.length, passRate: attempted === 0 ? null : Number((survivors.length / attempted).toFixed(3)), failed: judged.failed[spec.id] ?? {}, notCut: cutDoc.notCut[spec.id] ?? {} },
      bytes: chosen.reduce((s, x) => s + x.bytes, 0), heldOut: { voices: held.speakers.length, words: held.words.length },
    };
  });
  const languageReport: LanguageReport = {
    corpus: { id: c.id, name: c.name, page: c.page, licence: c.licence, archives: c.archives.map((a) => ({ name: a.name, bytes: a.pin!.bytes, sha256: a.pin!.sha256 })) },
    recognisers: recognisers(load<{ model: string }>(workFile("times.json")).model, judged.model),
    trial: decision.use, reason: decision.reason, go: goDecision(lang, passing), contrasts,
    ...(existsSync(workFile("coverage.json")) ? { coverage: load(workFile("coverage.json")) } : {}),
  };
  const committed = "content/reports/ear-source.json";
  const previous = existsSync(committed) ? (load<{ languages: Record<string, unknown> }>(committed).languages ?? {}) : {};
  const languages = Object.fromEntries(Object.entries({ ...previous, [lang]: languageReport }).sort(([a], [b]) => (a < b ? -1 : 1)));
  save(path.join(out, committed), {
    format: "ear-source", version: 1,
    note: "P5g session A. An item is a distinct word on one side of a contrast, a clip one recording of it. The recogniser check is a technical signal, not a listening test: its language model favours real words. Speakers are counted, never named.",
    languages,
  });
  save(path.join(out, "clips.json"), { language: lang, trial: decision.use, stages: { words, utterances }, clips: list });
  writeFileSync(path.join(out, "ATTRIBUTION.txt"), `${c.attribution}\nSource: ${c.page}\nLicence: ${c.licence}, ${LICENCE_URL[c.licence]}\n\nChanges: single words or short sentences were cut out of the recordings, brought to one loudness and re-encoded as Opus.\n`);
  if (c.licence === "Apache-2.0") copyFileSync(path.join(import.meta.dir, "lib/ear/LICENSE-2.0.txt"), path.join(out, "LICENSE-2.0.txt"));
  console.log(JSON.stringify(languageReport, null, 2));
}

const commands: Record<string, () => void | Promise<void>> = {
  resolve, room, probe, verify, index, coverage, select, "times-plan": timesPlan, cut, judge, report,
  urls: () => {
    for (const a of corpusById(opt("corpus")).archives) console.log([a.name, ...archiveUrls(a)].join("\t"));
  },
};
const command = commands[process.argv[2] ?? ""];
if (!command) {
  console.error(`usage: ear-source.ts ${Object.keys(commands).join("|")} --…`);
  process.exit(2);
}
await command();
