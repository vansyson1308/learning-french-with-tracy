/** P5h: two courses must not tell the learner different things about the same characters. */
import { describe, expect, test } from "bun:test";

import { bridgeLexemes, bridgeLanguages, compileBridgeFiles, parseBridge, UNLIKE_ON_PURPOSE, unlikeDecisions, validateBridge, type BridgeFile } from "../lib/bridge";
import { loadUnihanReadings } from "../lib/hanviet";

const unihan = loadUnihanReadings();
const link = (id: string, chars: string, match: "same" | "shifted" | "false") => ({ id, chars, reading: "x y", status: "link", match, pos: "same", sense: { vi: "a" }, word: "a" });
const file = (language: string, ...entries: unknown[]) => ({ version: 1, language, from: "vi", entries }) as unknown as BridgeFile;

describe("the same characters in two courses", () => {
  test("different decisions are an error, across simplified, traditional and Japanese forms", () => {
    const errors = unlikeDecisions([file("ko", link("ko:w:a", "學校", "same")), file("zh", link("zh:w:a", "学校", "false"))], unihan);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("ko:w:a is same but zh:w:a is false");
  });

  test("equal decisions, one language, and native Japanese readings are not", () => {
    const native = { id: "ja:w:b", chars: "出口", status: "none", why: "native word" };
    expect(unlikeDecisions([file("ja", native), file("ko", link("ko:w:b", "出口", "false"))], unihan)).toEqual([]);
    expect(unlikeDecisions([file("ko", link("ko:w:a", "學校", "same")), file("zh", link("zh:w:a", "学校", "same"))], unihan)).toEqual([]);
    expect(unlikeDecisions([file("ja", link("ja:w:a", "大事", "false"), link("ja:w:c", "大事", "shifted"))], unihan)).toEqual([]);
  });

  test("every pair that is unlike on purpose still is", () => {
    const decision = new Map(
      bridgeLanguages().flatMap((l) => parseBridge(l).entries.map((e) => [e.id, e.status === "link" ? e.match : "none"] as const))
    );
    for (const pair of UNLIKE_ON_PURPOSE) {
      const [a, b] = pair.split(" ");
      expect(decision.get(a!)).toBeDefined();
      expect(decision.get(a!)).not.toBe(decision.get(b!));
    }
  });

  test("the authored files pass every rule", () => expect(validateBridge()).toEqual([]));
});

describe("Portuguese", () => {
  const entries = parseBridge("pt").entries;
  const matchOf = new Map(entries.map((e) => [e.id, e.status === "link" ? e.match : "none"]));

  test("the well-known false friends the course teaches are marked false", () => {
    for (const id of ["puxar", "parente", "livraria", "time", "lanche", "chefe", "no", "carta"]) expect([id, matchOf.get(`pt:w:${id}`)]).toEqual([id, "false"]);
  });

  test("Portugal's forms, which are never a new word, have no link", () => {
    const regional = bridgeLexemes("pt").filter((l) => "variety" in l).map((l) => l.id);
    expect(regional.length).toBeGreaterThan(0);
    expect(regional.filter((id) => matchOf.has(id))).toEqual([]);
  });
});

type Rule = { id: string; part: string; from: string; to: string; hits: number; total: number; examples: Case[]; heldOut: Case[]; exceptions: Case[] };
type Case = { id: string; from: string; to: string; char?: string; shown?: string; wrong?: string[] };
const compiled = new Map(compileBridgeFiles().map((f) => {
  const b = JSON.parse(f.contents) as { language: string; rules: Rule[]; near: Record<string, string[]>; links: Record<string, { pos: string; match: string; enId?: string }> };
  return [b.language, b] as const;
}));

describe("the sound rules say what the course gives", () => {
  test("Mandarin tones: a recount from the authored file, and a rule that leaves syllables out says so", () => {
    const pinyin = new Map(bridgeLexemes("zh").map((l) => [l.id, l.reading?.pinyin?.split(/[\s'’]+/u) ?? []]));
    const mark = (s: string, marks: string) => [...s.normalize("NFD")].find((c) => marks.includes(c)) ?? "";
    const NAMES: Record<string, string> = { "\u0300": "huyền", "\u0301": "sắc", "\u0309": "hỏi", "\u0303": "ngã", "\u0323": "nặng", "": "ngang" };
    const TONES: Record<string, string> = { "\u0304": "1", "\u0301": "2", "\u030c": "3", "\u0300": "4" };
    const seen = new Set<string>();
    const rows: { from: string; to: string; stop: boolean }[] = [];
    for (const e of parseBridge("zh").entries) {
      if (!("chars" in e) || e.chars === undefined || e.reading === undefined) continue;
      const p = pinyin.get(e.id)!;
      if (p.length !== [...e.chars].length) continue;
      [...e.chars].forEach((c, i) => {
        const hv = e.reading!.split(" ")[i]!.toLowerCase();
        const to = TONES[mark(p[i]!, "\u0304\u0301\u030c\u0300")];
        const key = `${c} ${hv} ${p[i]}`;
        if (to === undefined || seen.has(key)) return;
        seen.add(key);
        rows.push({ from: NAMES[mark(hv, "\u0300\u0301\u0309\u0303\u0323")]!, to, stop: /(c|ch|t|p)$/.test(hv) });
      });
    }
    const rules = compiled.get("zh")!.rules;
    expect(rules.length).toBeGreaterThanOrEqual(4);
    for (const r of rules) {
      const all = rows.filter((x) => x.from === r.from);
      const spoken = r.part === "toneOpen" ? all.filter((x) => !x.stop) : all;
      expect(`${r.id} ${r.hits}/${r.total}`).toBe(`${r.id} ${spoken.filter((x) => x.to === r.to).length}/${spoken.length}`);
      expect(r.part).toBe(all.some((x) => x.stop) ? "toneOpen" : "tone");
    }
  });

  test("a wrong reading breaks the rule, and the character sounds as asked in the shown word", () => {
    const kana = new Map(bridgeLexemes("ja").map((l) => [l.id, l.reading?.kana ?? ""]));
    for (const r of compiled.get("ja")!.rules) {
      for (const c of [...r.examples, ...r.heldOut]) {
        if (c.shown === undefined) continue;
        expect(`${c.id} ${kana.get(c.id)}`).toContain(c.to);
        if (r.to !== "ん" && !r.to.startsWith("う")) for (const w of c.wrong ?? []) expect(r.to.split(", ")).not.toContain([...w].pop()!);
      }
    }
  });
});

describe("words of two courses that are the same word", () => {
  test("through English only with the same part of speech: die Idee is not idear", () => {
    for (const lang of ["de", "es", "fr", "it", "pt"]) {
      const { near, links } = compiled.get(lang)!;
      expect(Object.keys(near).length).toBeGreaterThan(0);
      for (const id of Object.keys(near)) expect(`${id} ${links[id]?.match} ${links[id]?.pos}`).toBe(`${id} same same`);
    }
  });
});
