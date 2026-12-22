/** P5c: the compiled written forms of each lexicon (src/content/forms) and the Korean stems behind the ending rules. */
import { describe, expect, test } from "bun:test";
import { readdirSync } from "fs";

import { isKoreanPredicateForm } from "../../src/lib/languages/ko-reading";
import type { LanguageForms } from "../../src/lib/own-text/forms";
import { FORMS_LOADERS } from "../../src/content/forms/loaders";
import { compileForms, FORMS_ARTIFACT_ROOT } from "../lib/forms";
import { germanPluralForms, germanPluralNote } from "../lib/languages/de-morph";
import { spanishForms, spanishPlural } from "../lib/languages/es-morph";
import { koreanStems } from "../lib/languages/ko-stems";
import { readJson } from "../lib/pipeline";

const LANGUAGES = ["de", "en", "es", "fr", "it", "ja", "ko", "pt", "zh"];
const formsOf = (lang: string) => readJson(`${FORMS_ARTIFACT_ROOT}/${lang}.json`) as LanguageForms;
const has = (lang: string, id: string, form: string) => (formsOf(lang).forms[`${lang}:w:${id}`] ?? "").split(" ").includes(form);

describe("written forms", () => {
  test("one file and one loader per language with a lexicon, and nothing else", async () => {
    expect(readdirSync(FORMS_ARTIFACT_ROOT).sort()).toEqual([...LANGUAGES.map((l) => `${l}.json`), "loaders.ts"].sort());
    expect(Object.keys(FORMS_LOADERS).sort()).toEqual(LANGUAGES);
    expect((await FORMS_LOADERS.es!()).language).toBe("es");
  });

  test.each(LANGUAGES)("%s: every entry exists, forms are lower case, sorted and free of the separator", (lang) => {
    const ids = new Set((readJson(`src/content/lexicon/${lang}-index.json`) as { entries: { id: string }[] }).entries.map((e) => e.id));
    const data = formsOf(lang);
    expect(data.functionWords.length).toBeGreaterThan(0);
    for (const [id, joined] of Object.entries(data.forms)) {
      expect(ids.has(id)).toBe(true);
      const list = joined.split(" ");
      expect(list.every((f) => f !== "" && f === f.toLowerCase())).toBe(true);
      expect(list).toEqual([...new Set(list)].sort());
    }
    for (const id of Object.keys(data.stems ?? {})) expect(ids.has(id)).toBe(true);
    expect(compileForms(lang)).toEqual(data);
  });

  test.each(LANGUAGES)("%s: only verbs and adjectives have the forms of a predicate", (lang) => {
    const pos = new Map((readJson(`src/content/lexicon/${lang}-index.json`) as { entries: { id: string; pos: string }[] }).entries.map((e) => [e.id, e.pos]));
    const { forms, stems } = formsOf(lang);
    const inflects = (id: string) => pos.get(id) === "verb" || pos.get(id) === "adjective";
    // Another word has its plural, case and article forms or other spellings; a conjugation has many more.
    expect(Object.entries(forms).filter(([id, list]) => !inflects(id) && list.split(" ").length > 6).map(([id]) => id)).toEqual([]);
    expect(Object.keys(stems ?? {}).filter((id) => !inflects(id))).toEqual([]);
    if (lang !== "ja") return;
    expect(has("ja", "arigatougozaimasu", "ありがとうございました")).toBe(true);
    const verbal = /(?:ます|ません|(?<!ござい|し)ました|たい|ない|なければ|ながら|ましょう)$/;
    expect(Object.entries(forms).filter(([id, list]) => !inflects(id) && list.split(" ").some((f) => verbal.test(f))).map(([id]) => id)).toEqual([]);
  });

  test("irregular forms and plurals that no rule gives", () => {
    for (const [lang, id, form] of [
      ["en", "go", "went"],
      ["en", "child", "children"],
      ["es", "ir", "fuimos"],
      ["fr", "aller", "allons"],
      ["de", "haus", "häuser"],
      ["de", "sein", "war"],
      ["it", "uomo", "uomini"],
      ["ja", "yomu", "読みました"],
    ] as const) expect([lang, form, has(lang, id, form)]).toEqual([lang, form, true]);
  });

  test("Spanish plurals and feminines keep the stress where it was", () => {
    for (const [word, plural] of [["casa", "casas"], ["lápiz", "lápices"], ["autobús", "autobuses"], ["jardín", "jardines"], ["país", "países"], ["joven", "jóvenes"], ["examen", "exámenes"], ["crimen", "crímenes"], ["tren", "trenes"], ["mes", "meses"], ["lunes", null], ["ley", "leyes"], ["menú", "menús"], ["internet", null]] as const) {
      expect([word, spanishPlural(word)]).toEqual([word, plural]);
    }
    expect(spanishForms("bueno", "adjective").sort()).toEqual(["buen", "buena", "buenas", "buenos"]);
    expect(spanishForms("mejor", "adjective")).toEqual(["mejores"]);
    expect(spanishForms("inglés", "adjective").sort()).toEqual(["inglesa", "inglesas", "ingleses"]);
  });

  test("German plurals the list leaves out: umlauts and foreign words", () => {
    expect(germanPluralForms("Maus", germanPluralNote("Maus")!)).toEqual(["Mäuse", "Mäusen"]);
    expect(germanPluralForms("Wort", germanPluralNote("Wort")!)).toEqual(["Wörter", "Wörtern"]);
    expect(germanPluralForms("Thema", germanPluralNote("Thema")!)).toEqual(["Themen"]);
    expect(germanPluralNote("Lampe")).toBeUndefined();
  });

  test("the forms of all languages together stay small", () => {
    const bytes = LANGUAGES.reduce((n, l) => n + JSON.stringify(formsOf(l)).length, 0);
    expect(bytes).toBeLessThan(700_000);
  });
});

describe("Korean predicates against the kaikki tables", () => {
  const { verbs } = readJson("content/ko/lexicon/derived/morphology.json") as { verbs: { lemma: string; rows: { mot: string }[] }[] };
  test("the rules read at least 97 % of the forms of the verbs both sides have", () => {
    const entries = (readJson("src/content/lexicon/ko-index.json") as { entries: { id: string; lemma: string }[] }).entries;
    const { stems } = formsOf("ko");
    const missed: string[] = [];
    let n = 0;
    for (const { lemma, rows } of verbs) {
      const id = entries.find((e) => e.lemma === lemma)?.id;
      const s = id === undefined ? undefined : stems?.[id];
      if (s === undefined) continue;
      for (const { mot } of rows) {
        if (!/^[가-힣]+$/.test(mot)) continue;
        n += 1;
        if (!isKoreanPredicateForm(mot, s)) missed.push(`${lemma}:${mot}`);
      }
    }
    expect(n).toBeGreaterThan(2000);
    // What is left is 걷다 "to roll up" (걷어), a word we do not have; ours is 걷다 "to walk" (걸어).
    expect([...new Set(missed.map((m) => m.split(":")[0]))]).toEqual(["걷다"]);
    expect(missed.length / n).toBeLessThan(0.03);
  });

  test("irregular stems, and what is no predicate", () => {
    expect(koreanStems("춥다")).toBe("춥|추우|추워");
    expect(koreanStems("모르다")).toBe("모르|모르|몰라");
    expect(koreanStems("학교")).toBeNull();
    for (const [form, lemma] of [["몰라요", "모르다"], ["만드세요", "만들다"], ["하셨습니다", "하다"], ["되었다", "되다"], ["삶", "살다"], ["더운", "덥다"], ["읽으시느냐", "읽다"]]) {
      expect([form, isKoreanPredicateForm(form!, koreanStems(lemma!)!)]).toEqual([form, true]);
    }
    for (const [form, lemma] of [["나아요", "나다"], ["가방", "가다"], ["하늘", "하다"], ["사람", "살다"]]) {
      expect([form, isKoreanPredicateForm(form!, koreanStems(lemma!)!)]).toEqual([form, false]);
    }
  });
});
