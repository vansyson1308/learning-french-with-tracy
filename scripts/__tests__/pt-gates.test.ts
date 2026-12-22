/** Portuguese course gates and build plugin (P3d pt): each rule fires on a bad pack and stays quiet on a good one. */
import { describe, expect, test } from "bun:test";

import type { PackSource } from "../../content/schema";
import { buildPlugin } from "../lib/languages";
import { PT_PARADIGM } from "../lib/languages/pt";
import { NASAL_CONCEPT, portugueseCourseErrors, scenarioRegisterErrors, targetTextErrors } from "../lib/languages/pt-gates";

const noun = (id: string, surface: string, gender: string) => ({ id: `pt:w:${id}`, surface, partOfSpeech: "noun", gender });
const lexicon = [
  noun("livro", "o livro", "masculine"),
  noun("casa", "a casa", "feminine"),
  noun("problema", "o problema", "masculine"),
  noun("pe", "o pé", "masculine"),
  noun("oculos", "os óculos", "masculine"),
  noun("costas", "as costas", "feminine"),
  noun("janeiro", "janeiro", "masculine"),
  noun("portugal", "Portugal", "masculine"),
  noun("estudante", "o estudante", "masculine"),
  noun("sabado", "o sábado", "masculine"),
  noun("avo", "a avó", "feminine"),
  noun("cafe-da-manha", "o café da manhã", "masculine"),
  { id: "pt:w:oi", surface: "oi", partOfSpeech: "interjection" },
];
const plurals = { "pt:w:livro": "os livros", "pt:w:casa": "as casas", "pt:w:avo": "as avós", "pt:w:oculos": "—", "pt:w:costas": "—", "pt:w:janeiro": "—", "pt:w:portugal": "—" };
const ok = { lexicon, plurals };
const ex = (id: string, extra: Record<string, unknown>) => ({ type: "typeAnswer", id, mode: "produceTarget", prompt: "x", answer: "y", ...extra });

function pack(opts: { words: string[]; exercises?: unknown[]; flow?: unknown[] }): PackSource {
  const lesson = { id: "pt-vi:u0-l0", exercises: opts.exercises ?? [], ...(opts.flow ? { flow: opts.flow } : {}) };
  const unit = { id: "pt-vi:unit-1", words: opts.words.map((t) => ({ target: t, native: "n", emoji: "e" })), lessons: [lesson] };
  return { id: "pt-vi", sections: [{ id: "pt-vi:section-1", units: [unit] }] } as unknown as PackSource;
}
const drill = [ex("d0", { answer: "mão mau pão pau lã lá mundo mudo" })];
const drillFlow = (n: number) => [{ concept: NASAL_CONCEPT }, ...Array.from({ length: n }, (_, i) => ({ exercise: `d${i}` }))];
const clean = (over: Partial<Parameters<typeof pack>[0]>) => pack({ words: [], exercises: drill, flow: drillFlow(6), ...over });
const rules = (errors: string[]) => errors.map((e) => e.split(": ")[1]);
const said = (s: string) => rules(portugueseCourseErrors(clean({ exercises: [...drill, ex("e1", { answer: s })] }), ok));

describe("Portuguese course gates", () => {
  test("a clean pack passes; months, Portugal and plural-only nouns included", () => {
    expect(portugueseCourseErrors(clean({ words: ["o livro", "a casa", "os óculos", "as costas", "janeiro", "Portugal", "oi"] }), ok)).toEqual([]);
  });

  test("a taught noun needs the article of its gender and a plural with its article", () => {
    const lex = (surface: string, gender: string) => ({ ...ok, lexicon: [noun("x", surface, gender)], plurals: { "pt:w:x": "os livros" } });
    expect(rules(portugueseCourseErrors(clean({ words: ["livro"] }), lex("livro", "masculine")))).toEqual(["noun-article"]);
    expect(rules(portugueseCourseErrors(clean({ words: ["a livro"] }), lex("a livro", "masculine")))).toEqual(["noun-article"]);
    expect(rules(portugueseCourseErrors(clean({ words: ["o livro"] }), { ...ok, plurals: {} }))).toEqual(["noun-plural"]);
    expect(rules(portugueseCourseErrors(clean({ words: ["o livro"] }), { ...ok, plurals: { "pt:w:livro": "as livros" } }))).toEqual(["noun-plural"]);
  });

  test("a preposition joins the article after it", () => {
    for (const s of ["A chave de a casa.", "Estou em o parque.", "Vou a o banco.", "Passo por a rua.", "O livro de ele.", "Moro em este prédio."]) expect([s, said(s)]).toEqual([s, ["contraction"]]);
    for (const s of ["A chave da casa.", "Estou no parque.", "Vou ao banco.", "O livro dele.", "Moro em um prédio.", "Gosto de estudar."]) expect([s, said(s)]).toEqual([s, []]);
  });

  test("an article agrees with a noun of the lexicon", () => {
    for (const s of ["A livro é bom.", "Um casa.", "Tenho uma problema.", "Moro no casa.", "O avó."]) expect([s, said(s)]).toEqual([s, ["article-gender"]]);
    for (const s of ["Vou a pé.", "A estudante estuda.", "O problema é grande.", "O café da manhã.", "Eu a vejo.", "Visito os avós.", "De segunda a sábado."]) expect([s, said(s)]).toEqual([s, []]);
  });

  test("countries: o Brasil and o Vietnã keep their article, Portugal has none", () => {
    for (const s of ["Moro em Brasil.", "Sou de Vietnã.", "Moro no Portugal."]) expect([s, said(s)]).toEqual([s, ["country-article"]]);
    for (const s of ["Moro no Brasil.", "Sou do Vietnã.", "Moro em Portugal.", "Sou de Portugal."]) expect([s, said(s)]).toEqual([s, []]);
  });

  test("gostar takes de", () => {
    for (const s of ["Eu gosto café.", "Você gosta música?", "Gosto muito o Brasil."]) expect([s, said(s)]).toEqual([s, ["gostar-de"]]);
    for (const s of ["Eu gosto de café.", "Gosto muito do Brasil.", "Você gosta?", "Não gosto disso.", "Gosto dela.", "Gosta de dançar.", "Eu gosto, sim."]) expect([s, said(s)]).toEqual([s, []]);
  });

  test("the nasal-vowel card needs its practice and four pairs after it", () => {
    expect(rules(portugueseCourseErrors(pack({ words: [] }), ok))).toEqual(["nasal-vowels"]);
    expect(rules(portugueseCourseErrors(pack({ words: [], exercises: drill, flow: drillFlow(3) }), ok))).toEqual(["nasal-vowels"]);
    expect(rules(portugueseCourseErrors(pack({ words: [], exercises: [ex("d0", { answer: "mão mau sim não" })], flow: drillFlow(6) }), ok))).toEqual(["nasal-vowels"]);
  });

  test("targetTextErrors checks one free string (stories, readings)", () => {
    expect(targetTextErrors("Ela mora em a casa.", ok)).toHaveLength(1);
    expect(targetTextErrors("Ela mora na casa.", ok)).toEqual([]);
  });
});

describe("Portuguese scenario register", () => {
  const node = (text: string) => ({ kind: "partner", text });
  const mixed = (...lines: string[]) => scenarioRegisterErrors([{ id: "s1", nodes: Object.fromEntries(lines.map((l, i) => [`n${i}`, node(l)])) }]).length;
  test("a scenario keeps você, tu or o senhor", () => {
    expect(mixed("Você quer café?", "E tu, moras aqui?")).toBe(1);
    expect(mixed("O senhor quer café?", "Você mora aqui?")).toBe(1);
    expect(mixed("O senhor quer café?", "A senhora mora aqui?")).toBe(0);
    expect(mixed("Você quer café?", "Oi, tudo bem?")).toBe(0);
  });
});

describe("Portuguese build plugin", () => {
  const plugin = buildPlugin("pt");
  const table = (lemma: string, group: string, cells: string) => {
    const errors: string[] = [];
    PT_PARADIGM.groupRules!({ lemma, group, cells: Object.fromEntries(cells.split(" ").map((c, i) => [PT_PARADIGM.cellIds[i], c])) }, (m) => errors.push(m));
    return errors;
  };

  test("runtime rules, Brazilian locales and the article table", () => {
    expect(plugin.rules.code).toBe("pt");
    expect(plugin.recognitionLocale).toBe("pt-BR");
    expect(plugin.articleRules?.gender).toEqual({ o: "masculine", a: "feminine", os: "masculine", as: "feminine", um: "masculine", uma: "feminine", uns: "masculine", umas: "feminine" });
    expect(plugin.normalizeForAsr.metric).toBe("wer");
  });

  test("a surface that only looks like article + word stays whole", () => {
    expect(plugin.splitSurfaceArticle("a gente")).toEqual({ article: null, rest: "a gente" });
    expect(plugin.splitSurfaceArticle("a pé")).toEqual({ article: null, rest: "a pé" });
    expect(plugin.splitSurfaceArticle("a casa")).toEqual({ article: "a", rest: "casa" });
    expect(plugin.genderEvidenceInText("Vou a pé.", "pé")).toEqual([]);
    expect(plugin.genderEvidenceInText("O pé dói.", "pé")).toEqual(["masculine"]);
  });

  test("regular paradigms, with the spelling that keeps the sound", () => {
    expect(table("falar", "ar-regular", "falar falo falas fala falamos falais falam falei falou falando")).toEqual([]);
    expect(table("ficar", "ar-regular", "ficar fico ficas fica ficamos ficais ficam fiquei ficou ficando")).toEqual([]);
    expect(table("pagar", "ar-regular", "pagar pago pagas paga pagamos pagais pagam paguei pagou pagando")).toEqual([]);
    expect(table("começar", "ar-regular", "começar começo começas começa começamos começais começam comecei começou começando")).toEqual([]);
    expect(table("comer", "er-regular", "comer como comes come comemos comeis comem comi comeu comendo")).toEqual([]);
    expect(table("conhecer", "er-regular", "conhecer conheço conheces conhece conhecemos conheceis conhecem conheci conheceu conhecendo")).toEqual([]);
    expect(table("abrir", "ir-regular", "abrir abro abres abre abrimos abris abrem abri abriu abrindo")).toEqual([]);
    expect(table("comer", "er-regular", "comer como comes coma comemos comeis comem comi comeu comendo")).toHaveLength(1);
    expect(table("dormir", "irregular", "dormir durmo dormes dorme dormimos dormis dormem dormi dormiu dormindo")).toEqual([]);
  });

  test("every cell is evidenced by the person and the number of the row", () => {
    const by = PT_PARADIGM.cellEvidencedBy;
    expect(by("pre:1s", "ind:pre:1")).toBe(true);
    expect(by("pre:1s", "ind:pas:1")).toBe(false);
    expect(by("pas:3s", "ind:pas:3")).toBe(true);
    expect(by("ger", "ger")).toBe(true);
    expect(by("inf", "inf")).toBe(true);
  });

  test("the committed morphology evidences a whole table", () => {
    const rows = PT_PARADIGM.loadEvidence()!.find((v) => v.lemma === "ser")!.rows;
    for (const [cell, form] of [["pre:1s", "sou"], ["pre:3s", "é"], ["pas:1s", "fui"], ["pas:3s", "foi"], ["ger", "sendo"]] as const)
      expect(rows.some((r) => r.mot === form && r.infoVer.split(",").some((a) => PT_PARADIGM.cellEvidencedBy(cell, a)))).toBe(true);
  });
});
