/**
 * P5g: bring the recordings of a human-speech-source.yml run into the app.
 *
 *   gh run download <run id> -n human-speech-<lang> -D <new empty folder>
 *   bun scripts/ear-import.ts sentences --lang ko --from <folder>   lists the sentences to read
 *   (read content/ko/ear/sentences.json and set every `use`)
 *   bun scripts/ear-import.ts apply --lang ko --from <folder> [--dry-run]
 *   bun run content:compile
 *
 * `--root` is for tests: everything is written below it instead of the repository.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "fs";
import path from "path";

import { ALLOWED_LICENSES } from "../content/schema";

import { writeLanguageBaseline } from "./lib/audio";
import { loadAudioBudget, measureAudioSizes, writeAudioSizeReport } from "./lib/audio-size";
import { CORPORA, type Corpus } from "./lib/ear/corpora";
import { ArtifactSchema, corpusSource, planImport, readingList, SentencesSchema, SourceReportSchema } from "./lib/ear-import";
import { clipsPath, contrastsPath, earAssetsDir, earClipFile, earDir, EarContrastsSchema } from "./lib/ear-lab";
import { canonicalJson } from "./lib/pipeline";

const REPO = path.resolve(import.meta.dir, "..");
const REPORT = "content/reports/ear-source.json";
const REGISTRY = "content/sources/registry.json";

export type RunOptions = { command: string; lang: string; from: string; root?: string; dryRun?: boolean; corpora?: readonly Corpus[]; today?: string };

export function run({ command, lang, from, root = REPO, dryRun = false, corpora = CORPORA, today = new Date().toISOString().slice(0, 10) }: RunOptions): string[] {
  const at = (rel: string) => path.join(root, rel);
  const load = (file: string): unknown => JSON.parse(readFileSync(file, "utf8"));
  const write = (rel: string, doc: unknown) => {
    mkdirSync(path.dirname(at(rel)), { recursive: true });
    writeFileSync(at(rel), `${canonicalJson(doc)}\n`);
  };
  if (!/^[a-z]{2}$/.test(lang)) throw new Error("--lang must be a language code");
  const artifact = ArtifactSchema.parse(load(path.join(from, "clips.json")));
  const sentencesRel = `${earDir(lang)}/sentences.json`;
  const sentences = existsSync(at(sentencesRel)) ? SentencesSchema.parse(load(at(sentencesRel))) : null;

  if (command === "sentences") {
    const list = readingList(lang, artifact, sentences);
    if (list.sentences.length === 0) return ["the clips are single words: there is no sentence to read"];
    write(sentencesRel, list);
    return [`${sentencesRel}: ${list.sentences.length} sentences, ${list.sentences.filter((s) => s.use === null).length} to read`];
  }
  if (command !== "apply") throw new Error("usage: ear-import.ts sentences|apply --lang ko --from <folder> [--dry-run]");

  const source = SourceReportSchema.parse(load(path.join(from, REPORT)));
  const report = source.languages[lang];
  const corpus = corpora.find((c) => c.id === report?.corpus.id);
  const plan = planImport({
    lang, artifact, sentences, corpus, contrasts: EarContrastsSchema.parse(load(at(contrastsPath(lang)))), allowedLicences: ALLOWED_LICENSES,
    read: (file) => (existsSync(path.join(from, "clips", file)) ? readFileSync(path.join(from, "clips", file)) : null),
  });
  if (plan.problems.length > 0) throw new Error(plan.problems.slice(0, 20).join("\n"));
  if (plan.clips.clips.length === 0) throw new Error(`no contrast has enough clips:\n${plan.leftOut.map((x) => `${x.contrast}: ${x.missing.join(", ")}`).join("\n")}`);

  const added = plan.files.reduce((n, f) => n + f.data.length, 0);
  const audio = at("assets/audio");
  const now = existsSync(audio) ? (measureAudioSizes(audio).find((s) => s.language === lang)?.bytes ?? 0) : 0;
  const replaced = existsSync(at(clipsPath(lang))) ? (load(at(clipsPath(lang))) as { clips: { bytes: number }[] }).clips.reduce((n, c) => n + c.bytes, 0) : 0;
  const cap = loadAudioBudget().perLanguageBytes;
  if (now - replaced + added > cap) throw new Error(`${lang} would have ${((now - replaced + added) / 1e6).toFixed(2)} MB of audio, over its ${cap / 1e6} MB`);

  const lines = [
    `${plan.clips.clips.length} clips of ${new Set(plan.clips.clips.map((c) => c.contrast)).size} contrast(s), ${(added / 1e6).toFixed(2)} MB; ${plan.unfit} clip(s) left out with an unfit sentence, ${plan.notUsed} whose sentence is in a probe or names the word twice`,
    ...plan.leftOut.map((x) => `left out ${x.contrast}: ${x.missing.join(", ")}`),
  ];
  if (dryRun) return [...lines, "dry run: nothing written"];

  rmSync(at(earAssetsDir(lang)), { recursive: true, force: true });
  mkdirSync(at(earAssetsDir(lang)), { recursive: true });
  for (const { key, data } of plan.files) writeFileSync(at(earClipFile(lang, key)), data);
  write(clipsPath(lang), plan.clips);
  const committed = existsSync(at(REPORT)) ? (load(at(REPORT)) as { languages: Record<string, unknown> }) : null;
  write(REPORT, { ...(load(path.join(from, REPORT)) as object), languages: Object.fromEntries(Object.entries({ ...committed?.languages, [lang]: report }).sort(([a], [b]) => (a < b ? -1 : 1))) });
  const registry = load(at(REGISTRY)) as { sources: { id: string; retrievedAt: string }[] };
  const entry = corpusSource(corpus!, lang, artifact.trial, today);
  const index = registry.sources.findIndex((s) => s.id === entry.id);
  if (index >= 0) registry.sources[index] = entry;
  else registry.sources.push(entry);
  write(REGISTRY, registry);
  if (root === REPO) {
    writeLanguageBaseline(lang);
    writeAudioSizeReport();
  }
  return [...lines, "next: bun run content:compile, bun run audio:check, bun scripts/golden.ts --update --reason \"…\""];
}

if (import.meta.main) {
  const opt = (name: string) => {
    const i = process.argv.indexOf(`--${name}`);
    return i >= 0 ? process.argv[i + 1] : undefined;
  };
  const [lang, from] = [opt("lang"), opt("from")];
  try {
    if (!lang || !from) throw new Error("usage: ear-import.ts sentences|apply --lang ko --from <folder> [--dry-run]");
    for (const line of run({ command: process.argv[2] ?? "", lang, from, root: opt("root"), dryRun: process.argv.includes("--dry-run") })) console.log(line);
  } catch (error) {
    console.error(`ERROR ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
