/**
 * P3e §8: the LanguageTool gate's pure parts (no server needed) and the
 * target-string collector it checks.
 */
import { describe, expect, test } from "bun:test";

import { applicable, batchIndices, checkText, touchedStrings, unallowed, unusedAllowances, type LanguageToolAllow, type LtFinding } from "../languagetool";
import { readJson } from "../lib/pipeline";
import { collectStoryStrings, collectTargetStrings, uniqueTargetStrings } from "../lib/target-strings";

const finding = (rule: string, match: string, text: string): LtFinding => ({
  rule,
  category: "X",
  message: "m",
  match,
  replacements: [],
  text,
  where: ["somewhere"],
});

const allow = (entries: LanguageToolAllow["allow"]): LanguageToolAllow => ({ version: 1, language: "es", disabledRules: [], allow: entries });

describe("LanguageTool gate", () => {
  test("sentence-start casing applies to sentences, not to vocabulary fragments", () => {
    const m = { rule: "UPPERCASE_SENTENCE_START", category: "CASING", message: "", match: "el", replacements: [] };
    expect(applicable(m, "el pan")).toBe(false);
    expect(applicable(m, "el niño come pan.")).toBe(true);
    expect(applicable({ ...m, rule: "MORFOLOGIK_RULE_ES" }, "el arból")).toBe(true);
  });

  test("an allowance covers its rule + match, optionally only inside one text", () => {
    const f = [finding("MORFOLOGIK_RULE_ES", "Minh", "Me llamo Minh."), finding("MORFOLOGIK_RULE_ES", "cafe", "el cafe"), finding("MORFOLOGIK_RULE_ES", "cafe", "un cafe solo")];
    const a = allow([
      { rule: "MORFOLOGIK_RULE_ES", match: "Minh", reason: "Vietnamese personal name" },
      { rule: "MORFOLOGIK_RULE_ES", match: "cafe", text: "el cafe", reason: "deliberate wrong option" },
    ]);
    expect(unallowed(f, a).map((x) => x.text)).toEqual(["un cafe solo"]);
  });

  test("an allowance no finding uses is reported as stale", () => {
    const a = allow([{ rule: "MAS", match: "mas", text: "nada mas", reason: "accent-free accepted answer" }]);
    expect(unusedAllowances([], a)).toHaveLength(1);
    expect(unusedAllowances([finding("MAS", "mas", "nada mas")], a)).toHaveLength(0);
  });

  test("the committed allow files give every entry a reason", () => {
    for (const [lang, language] of [["es", "es"], ["de", "de-DE"], ["fr", "fr"], ["pt", "pt-BR"]] as const) {
      const a = readJson(`content/${lang}/languagetool-allow.json`) as LanguageToolAllow;
      expect(a.language).toBe(language);
      for (const e of [...a.allow, ...a.disabledRules]) expect(e.reason.length).toBeGreaterThanOrEqual(10);
    }
  });
});

describe("target strings (es-vi)", () => {
  const all = collectTargetStrings("es-vi");
  const texts = new Set(all.map((s) => s.text));

  test("collects Spanish model text from the pack and the rich layers", () => {
    expect(texts.has("el hombre")).toBe(true);
    expect(all.some((s) => s.where.startsWith("content/es/reception/listening.json"))).toBe(true);
    expect(all.some((s) => s.where.startsWith("content/es/exam/"))).toBe(true);
    expect(all.some((s) => s.where.startsWith("content/es/lexicon/lexemes.json") && s.key === "target")).toBe(true);
  });

  test("leaves out Vietnamese text, ids and enum values", () => {
    // A Spanish sentence may carry a Vietnamese name ("Mi apellido es Nguyễn."); a Vietnamese string never passes.
    for (const s of all) {
      if (s.key !== "target") expect(s.text).not.toMatch(/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹà]/i);
      expect(s.text).not.toMatch(/^es[.:]/);
    }
    expect(texts.has("H. Máy bay")).toBe(false); // exam picture option (native text inside a bank item)
    expect(texts.has("tình bạn")).toBe(false);
    expect(texts.has("targetToNative")).toBe(false);
    expect(texts.has("es-ES")).toBe(false);
  });

  test("collects every graded story's title and sentences, and no native story text", () => {
    const stories = readJson("content/es/stories/stories.json") as { stories: { id: string; title: string; sentences: { text: string; translation: { vi: string } }[] }[] };
    const fromStories = all.filter((s) => s.where.startsWith("content/es/stories/stories.json"));
    expect(fromStories.length).toBe(stories.stories.reduce((n, s) => n + 1 + s.sentences.length, 0));
    const first = stories.stories[0];
    expect(fromStories).toContainEqual({ text: first.title, where: `content/es/stories/stories.json:${first.id}.title`, key: "title" });
    expect(fromStories).toContainEqual({ text: first.sentences[0].text, where: `content/es/stories/stories.json:${first.id}#1`, key: "text" });
    expect(texts.has(first.sentences[0].translation.vi)).toBe(false);
  });

  test("the stories scope checks the stories only (the French gate); German and French stories are collected too", () => {
    const fr = collectTargetStrings("fr-vi", "stories");
    expect(fr.length).toBeGreaterThan(0);
    expect(fr.every((s) => s.where.startsWith("content/fr/stories/stories.json:"))).toBe(true);
    expect(collectTargetStrings("de-vi").some((s) => s.where.startsWith("content/de/stories/stories.json:"))).toBe(true);
    expect(collectStoryStrings("xx")).toEqual([]);
  });

  test("a voice cast is not prose: its voice ids are never checked (CI 41418556351: parler-de-nicole)", () => {
    for (const course of ["de-vi", "fr-vi", "es-vi"]) {
      expect(collectTargetStrings(course).filter((s) => s.where.includes(".voiceCast"))).toEqual([]);
    }
  });

  test("dedupes with every location kept", () => {
    const u = uniqueTargetStrings(all);
    expect(u.length).toBeLessThan(all.length);
    expect(u.reduce((n, x) => n + x.where.length, 0)).toBe(all.length);
  });
});

describe("a stalled LanguageTool request fails instead of hanging the gate (CI 2026-10-29)", () => {
  test("checkText gives up after its timeout, with the string named", async () => {
    const server = Bun.serve({ port: 0, fetch: () => new Promise<Response>(() => {}) });
    try {
      const started = Date.now();
      await expect(checkText(`http://localhost:${server.port}`, "de-DE", "Ich heiße Minh.", [], 50)).rejects.toThrow(/failed on "Ich heiße Minh\."/);
      expect(Date.now() - started).toBeLessThan(5_000);
    } finally {
      server.stop(true);
    }
  });
});
describe("batched screening (CI 2026-10-29: German costs ~0.9 s per request)", () => {
  test("batches respect the string and character limits and keep order", () => {
    const texts = ["a".repeat(10), "b".repeat(10), "c".repeat(10), "d".repeat(10), "e".repeat(10)];
    expect(batchIndices(texts, 2, 1000)).toEqual([[0, 1], [2, 3], [4]]);
    expect(batchIndices(texts, 40, 15)).toEqual([[0], [1], [2], [3], [4]]);
    expect(batchIndices(["x".repeat(5000)], 40, 100)).toEqual([[0]]);
  });

  test("a match is mapped to every string it touches, separator included", () => {
    const texts = ["Ich bin Minh.", "Das ist Lea.", "Gut."];
    const second = texts[0].length + 2;
    expect(touchedStrings(texts, 8, 4)).toEqual([0]);
    expect(touchedStrings(texts, second, 3)).toEqual([1]);
    expect(touchedStrings(texts, second - 2, 4)).toEqual([0, 1]);
    expect(touchedStrings(texts, second + texts[1].length + 2, 0)).toEqual([2]);
  });
});