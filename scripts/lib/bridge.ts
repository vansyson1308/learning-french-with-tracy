/**
 * P5h: the bridge between languages. One authored file per target language, content/bridge/<lang>.json, says for each
 * course word which word the learner already has: the Vietnamese word with the same Han compound (ja, zh, ko; `from: vi`)
 * or an English word (de, es, fr, it, pt; `from: en`), and whether its meaning can be trusted.
 *
 *   match  same     guessing the everyday sense of the known word gives the meaning taught
 *          shifted  the guess helps, the note says what differs
 *                   (also when the course word keeps the known sense beside the one taught: 出口 is an exit and export)
 *          false    the guess misleads; the runtime shows such a link only with a sentence (EVIDENCE E11)
 *
 * No link comes from string similarity: every line is a reviewed decision. ja, zh and ko decide EVERY lexeme (a `none`
 * line says why), so the coverage check can demand 0 missing; for the `en` files a word without a line has no link.
 * The rules (scripts/lib/bridge-rules.ts) and the word pairs of two courses (`near`) are computed here, never authored.
 */
import { existsSync, readFileSync } from "fs";

import { z } from "zod";

import { bridgeRules, type BridgeRule } from "./bridge-rules";
import { hanChars, type UnihanReadings } from "./hanviet-unihan";
import { loadUnihanReadings, viReadingKeys, foldViSyllable } from "./hanviet";
import { canonicalJson, readJson, safeResolve, type CompiledFile } from "./pipeline";

export const BRIDGE_DIR = "content/bridge";
export const BRIDGE_ARTIFACT_ROOT = "src/content/bridge";
export const HAN_BRIDGES = ["ja", "ko", "zh"] as const;
export const ENGLISH_BRIDGES = ["de", "es", "fr", "it", "pt"] as const;
export type BridgeLang = (typeof HAN_BRIDGES)[number] | (typeof ENGLISH_BRIDGES)[number];

const NOTE_MAX = 110;
const SENSE_MAX_WORDS = 8;

const vi = (max: number) => z.strictObject({ vi: z.string().min(1).max(max) });
const link = { status: z.literal("link"), match: z.enum(["same", "shifted", "false"]), pos: z.enum(["same", "different"]), sense: vi(80), note: vi(NOTE_MAX).optional() };
const HanLink = z.strictObject({ id: z.string(), chars: z.string().min(1), reading: z.string().min(1), ...link, word: z.string().min(1) });
const HanNone = z.strictObject({ id: z.string(), chars: z.string().min(1).optional(), reading: z.string().min(1).optional(), status: z.literal("none"), why: z.string().min(3) });
/** `ask: false`: the course sentence uses the word in an idiom, so no guess is asked with it. */
const EnglishLink = z.strictObject({ id: z.string(), ...link, enId: z.string().startsWith("en:w:"), ask: z.literal(false).optional() });

const HanFile = z.strictObject({ version: z.literal(1), language: z.enum(HAN_BRIDGES), from: z.literal("vi"), entries: z.array(z.union([HanLink, HanNone])) });
const EnglishFile = z.strictObject({ version: z.literal(1), language: z.enum(ENGLISH_BRIDGES), from: z.literal("en"), entries: z.array(EnglishLink) });
export type HanEntry = z.infer<typeof HanLink> | z.infer<typeof HanNone>;
export type EnglishEntry = z.infer<typeof EnglishLink>;
export type BridgeFile = z.infer<typeof HanFile> | z.infer<typeof EnglishFile>;

export type BridgeLexeme = {
  id: string;
  surface: string;
  partOfSpeech?: string;
  glosses?: Record<string, string>;
  reading?: { kana?: string; pinyin?: string; traditional?: string };
};

const rel = (lang: string) => `${BRIDGE_DIR}/${lang}.json`;
const isHan = (lang: string): lang is (typeof HAN_BRIDGES)[number] => (HAN_BRIDGES as readonly string[]).includes(lang);

export function bridgeLexemes(lang: string): BridgeLexeme[] {
  const path = `content/${lang}/lexicon/lexemes.json`;
  return existsSync(safeResolve(path)) ? (readJson(path) as { lexemes: BridgeLexeme[] }).lexemes : [];
}

export function renderBridgeFile(file: BridgeFile): string {
  return `${canonicalJson(file)}\n`;
}

/** Every rule of one file (pure): coverage, order, readings, notes. */
export function bridgeFileErrors(file: BridgeFile, lexemes: readonly BridgeLexeme[], english: ReadonlySet<string>, unihan: UnihanReadings): string[] {
  const where = `bridge (${file.language})`;
  const errors: string[] = [];
  const order = new Map(lexemes.map((l, i) => [l.id, i]));
  let last = -1;
  const seen = new Set<string>();
  for (const e of file.entries as (HanEntry | EnglishEntry)[]) {
    const at = order.get(e.id);
    if (at === undefined) {
      errors.push(`${where}: ${e.id} is no lexeme`);
      continue;
    }
    if (seen.has(e.id)) errors.push(`${where}: ${e.id} appears twice`);
    else if (at < last) errors.push(`${where}: ${e.id} is out of lexicon order`);
    seen.add(e.id);
    last = Math.max(last, at);
    if (e.status === "link") {
      if ((e.match !== "same" || e.pos !== "same") && e.note === undefined) errors.push(`${where}: ${e.id}: a ${e.match} link with ${e.pos} part of speech needs a note`);
      if (e.sense.vi.split(/\s+/).length > SENSE_MAX_WORDS) errors.push(`${where}: ${e.id}: the sense has more than ${SENSE_MAX_WORDS} words`);
      if ("enId" in e && !english.has(e.enId)) errors.push(`${where}: ${e.id}: ${e.enId} is no English lexeme`);
    }
    if ("chars" in e && e.chars !== undefined && e.reading !== undefined) {
      const chars = [...e.chars];
      const syllables = e.reading.split(" ");
      if (hanChars(e.chars).length !== chars.length) errors.push(`${where}: ${e.id}: ${e.chars} must be Han characters only`);
      else if (chars.length !== syllables.length) errors.push(`${where}: ${e.id}: ${syllables.length} syllable(s) for ${chars.length} character(s)`);
      else if (e.status === "link") {
        // Unihan has no Vietnamese reading for many basic characters; where it has one, a link must agree with it.
        chars.forEach((c, i) => {
          const keys = viReadingKeys(c, unihan);
          if (keys !== null && keys.size > 0 && !keys.has(foldViSyllable(syllables[i]!)) && !READING_EXCEPTIONS.has(`${c}${syllables[i]}`)) {
            errors.push(`${where}: ${e.id}: Unihan has no reading ${syllables[i]} for ${c}`);
          }
        });
      }
    }
  }
  if (isHan(file.language)) {
    const missing = lexemes.filter((l) => !seen.has(l.id) && needsDecision(file.language, l.surface));
    if (missing.length > 0) errors.push(`${where}: ${missing.length} lexeme(s) without a decision, first ${missing[0]!.id}`);
  }
  return errors;
}

/** Standard Hán-Việt readings (thời gian, bảo hiểm, trụ sở …) that Unihan 17.0.0 lacks, as character + syllable. */
export const READING_EXCEPTIONS: ReadonlySet<string> = new Set(
  (
    "長trưởng 长trưởng 時thời 时thời 行hành 強cưỡng 楽nhạc 樂nhạc 乐nhạc 住trụ 所sở 予dự 絡lạc 寧ninh 主chủ 美mỹ 警cảnh 女nữ 計kế 寄ký " +
    "幸hạnh 使sử 少thiếu 年niên 檢kiểm 检kiểm 複phức 台đài 子tử 希hy 兴hứng 易dị 思tứ 别biệt 惯quán 址chỉ 要yêu 输du 帽mạo 署thự"
  ).split(" ")
);

/** Whether a word must have a decision: two or more Han characters, or for Korean two or more syllables (its Hanja is not written). */
export function needsDecision(lang: string, surface: string): boolean {
  return lang === "ko" ? (surface.match(/[가-힣]/gu) ?? []).length >= 2 : hanChars(surface).length >= 2;
}

export function bridgeLanguages(): BridgeLang[] {
  return [...HAN_BRIDGES, ...ENGLISH_BRIDGES].filter((l) => existsSync(safeResolve(rel(l)))).sort();
}

export function parseBridge(lang: BridgeLang): BridgeFile {
  return (isHan(lang) ? HanFile : EnglishFile).parse(readJson(rel(lang))) as BridgeFile;
}

export function validateBridge(): string[] {
  const langs = bridgeLanguages();
  if (langs.length === 0) return [];
  const english = new Set(bridgeLexemes("en").map((l) => l.id));
  const unihan = loadUnihanReadings();
  const errors: string[] = [];
  const files: BridgeFile[] = [];
  for (const lang of langs) {
    const raw = readFileSync(safeResolve(rel(lang)), "utf8").replace(/\r\n/g, "\n");
    const parsed = (isHan(lang) ? HanFile : EnglishFile).safeParse(JSON.parse(raw));
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      errors.push(`bridge (${lang}): ${issue?.path.join(".")} — ${issue?.message}`);
      continue;
    }
    const file = parsed.data as BridgeFile;
    if (file.language !== lang) errors.push(`bridge (${lang}): the file says language ${file.language}`);
    if (renderBridgeFile(file) !== raw) errors.push(`bridge (${lang}): ${rel(lang)} is not canonical JSON`);
    errors.push(...bridgeFileErrors(file, bridgeLexemes(lang), english, unihan));
    files.push(file);
  }
  errors.push(...unlikeDecisions(files, unihan));
  return errors;
}

/** Same characters, different words of the learner's: each was read and is meant. `<id> <id>`, sorted. */
export const UNLIKE_ON_PURPOSE: ReadonlySet<string> = new Set([
  "ja:w:goshujin ko:w:jipju-in", // the husband of somebody else; the owner of the house
  "ko:w:chulgu zh:w:chukou", // only in Chinese does the word also mean export
  "ko:w:gyotongkadeu zh:w:jiaotong", // the card for the bus; traffic
]);

/** Two courses that decide differently for the same characters (`same`, `shifted`, `false` or none). */
export function unlikeDecisions(files: readonly BridgeFile[], unihan: UnihanReadings): string[] {
  const seen = new Map<string, { id: string; lang: string; decision: string }[]>();
  const errors: string[] = [];
  for (const file of files) {
    for (const e of file.entries as (HanEntry | EnglishEntry)[]) {
      // Without a Hán-Việt reading the word is native (出口 read でぐち): its sound leads nowhere, so it is not compared.
      if (!("chars" in e) || e.chars === undefined || e.chars.length < 2 || e.reading === undefined) continue;
      const key = [...e.chars].map((c) => canonicalChar(c, unihan)).join("");
      const mine = { id: e.id, lang: file.language, decision: e.status === "link" ? e.match : "none" };
      for (const other of seen.get(key) ?? []) {
        const pair = [other.id, mine.id].sort().join(" ");
        if (other.lang !== mine.lang && other.decision !== mine.decision && !UNLIKE_ON_PURPOSE.has(pair)) {
          errors.push(`bridge: ${other.id} is ${other.decision} but ${mine.id} is ${mine.decision}, for the same characters ${e.chars}`);
        }
      }
      seen.set(key, [...(seen.get(key) ?? []), mine]);
    }
  }
  return errors;
}

// ---------------------------------------------------------------------------
// Words of two courses that are the same word
// ---------------------------------------------------------------------------

/** One representative of a character and its traditional / simplified / shinjitai forms. */
export function canonicalChar(ch: string, unihan: UnihanReadings): string {
  const seen = new Set([ch]);
  const queue = [ch];
  while (queue.length > 0) {
    const c = queue.pop()!;
    for (const v of unihan.chars[c]?.variants ?? "") {
      if (seen.has(v)) continue;
      seen.add(v);
      queue.push(v);
    }
  }
  return [...seen].sort()[0]!;
}

/** Vietnamese glosses as comparable senses: "học sinh, sinh viên" → two. Parentheses and "(…)" remarks do not count. */
export function glossSenses(gloss: string | undefined): string[] {
  return (gloss ?? "")
    .toLowerCase()
    .normalize("NFC")
    .replace(/\([^)]*\)/g, " ")
    .split(/[,;/]|\bhoặc\b/u)
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter((s) => s.length > 0);
}

type Side = { lang: BridgeLang; file: BridgeFile; lexemes: BridgeLexeme[] };

/**
 * lexeme id → ids of the same word in the other languages. Han courses: the same characters AND a shared Vietnamese
 * gloss (both glosses are reviewed). English bridges: the English word of a `same` link with the same part of speech, and
 * the words of the other courses with such a link to that English word (die Idee is not idear, "nghĩ ra").
 */
export function nearWords(sides: readonly Side[], unihan: UnihanReadings): Map<string, string[]> {
  const groups = new Map<string, { id: string; lang: string; senses: string[] | null }[]>();
  const add = (key: string, row: { id: string; lang: string; senses: string[] | null }) => groups.set(key, [...(groups.get(key) ?? []), row]);
  for (const { lang, file, lexemes } of sides) {
    const byId = new Map(lexemes.map((l) => [l.id, l]));
    for (const e of file.entries as (HanEntry | EnglishEntry)[]) {
      if ("enId" in e) {
        if (e.match === "same" && e.pos === "same") add(`en ${e.enId}`, { id: e.id, lang, senses: null });
      } else if (e.chars !== undefined) {
        const key = [...e.chars].map((c) => canonicalChar(c, unihan)).join("");
        add(`han ${key}`, { id: e.id, lang, senses: glossSenses(byId.get(e.id)?.glosses?.vi) });
      }
    }
  }
  const out = new Map<string, string[]>();
  for (const [key, rows] of groups) {
    for (const a of rows) {
      const near = rows.filter((b) => b.lang !== a.lang && (a.senses === null || (b.senses ?? []).some((s) => a.senses!.includes(s)))).map((b) => b.id);
      if (key.startsWith("en ")) near.push(key.slice(3));
      if (near.length > 0) out.set(a.id, [...new Set([...(out.get(a.id) ?? []), ...near])].sort());
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Compilation
// ---------------------------------------------------------------------------

export type CompiledBridge = {
  generator: string;
  language: string;
  from: "vi" | "en";
  links: Record<string, { match: string; pos: string; word: string; enId?: string; reading?: string; chars?: string; sense: string; note?: string; ask?: false }>;
  near: Record<string, string[]>;
  rules: BridgeRule[];
};

export function compileBridge(side: Side, english: readonly BridgeLexeme[], near: Map<string, string[]>, unihan: UnihanReadings): CompiledBridge {
  const en = new Map(english.map((l) => [l.id, l.surface]));
  const links: CompiledBridge["links"] = {};
  for (const e of side.file.entries as (HanEntry | EnglishEntry)[]) {
    if (e.status !== "link") continue;
    links[e.id] = {
      match: e.match,
      pos: e.pos,
      ...("enId" in e ? { word: en.get(e.enId)!, enId: e.enId } : { word: e.word, reading: e.reading, chars: e.chars }),
      sense: e.sense.vi,
      ...(e.note !== undefined ? { note: e.note.vi } : {}),
      ...("ask" in e && e.ask === false ? { ask: false as const } : {}),
    };
  }
  return {
    generator: "scripts/compile-content.ts",
    language: side.lang,
    from: side.file.from,
    links,
    near: Object.fromEntries(side.lexemes.flatMap((l) => (near.has(l.id) ? [[l.id, near.get(l.id)!]] : []))),
    rules: bridgeRules(side.file, side.lexemes, unihan),
  };
}

export function compileBridgeFiles(): CompiledFile[] {
  const langs = bridgeLanguages();
  if (langs.length === 0) return [];
  const unihan = loadUnihanReadings();
  const english = bridgeLexemes("en");
  const sides = langs.map((lang) => ({ lang, file: parseBridge(lang), lexemes: bridgeLexemes(lang) }));
  const near = nearWords(sides, unihan);
  return sides.map((side) => ({ relPath: `${BRIDGE_ARTIFACT_ROOT}/${side.lang}.json`, contents: `${canonicalJson(compileBridge(side, english, near, unihan))}\n` }));
}
