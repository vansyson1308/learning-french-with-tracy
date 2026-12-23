/**
 * P5e: the grammar rule files. What `content:validate` enforces is repeated here per language with its numbers, plus the
 * other half: that the detectors do find the mistakes a beginner makes (wrong options, swapped, missing and extra
 * tiles, reviewed wrong answers), and that none of them speaks about an answer the course accepts.
 */
import { describe, expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "fs";

import { answerForms } from "../../src/lib/grammar/answers";
import { compileRuleSet, detectRules, type RuleTag } from "../../src/lib/grammar/detect";
import { checkAnswer, type Answer } from "../../src/lib/grading";
import { languageRules } from "../../src/lib/languages";
import type { Exercise } from "../../src/lib/types";
import { falseTags, loadTaxonomy, renderTaxonomy, rightAnswers, taxonomyErrors, tilesOf, validateGrammar, type TaxonomyFile } from "../lib/grammar";
import { readJson } from "../lib/pipeline";
import { HAND, neighbours } from "./helpers-grammar-neighbours";

/** Language → its courses, and floors just under what was measured on 2026-12-22 (right sentences; tagged wrong answers), so lost coverage
 * shows. de, ja, ko and zh went down on the same day: the tags that left were on answers that are right in some reading (パンで食べます, 今天是冷); pt followed for the same reason (Vou a trabalho). */
const COURSES: Record<string, { courseIds: string[]; right: number; tagged: number }> = {
  de: { courseIds: ["de-vi"], right: 4900, tagged: 195 },
  en: { courseIds: ["en-vi"], right: 4200, tagged: 140 },
  es: { courseIds: ["es-vi"], right: 4300, tagged: 65 },
  fr: { courseIds: ["fr-en", "fr-vi"], right: 1180, tagged: 85 },
  it: { courseIds: ["it-vi"], right: 3100, tagged: 240 },
  ja: { courseIds: ["ja-vi"], right: 4000, tagged: 115 },
  ko: { courseIds: ["ko-vi"], right: 13000, tagged: 205 },
  pt: { courseIds: ["pt-vi"], right: 10800, tagged: 130 },
  zh: { courseIds: ["zh-vi"], right: 4300, tagged: 95 },
};

const conceptsOf = (lang: string) => new Set((readJson(`content/${lang}/pedagogy/concepts.json`) as { concepts: { id: string }[] }).concepts.map((c) => c.id));

/** Wrong answers a learner can really give: every wrong option, one tile wrong, missing or out of place. */
function wrongAnswers(e: Exercise): Answer[] {
  const others = (n: number, correct: number) => Array.from({ length: n }, (_, i) => i).filter((i) => i !== correct);
  if (e.type === "fillBlank") return others(e.options.length, e.correct);
  if (e.type === "select") return others(e.options.length, e.correct);
  if (e.type === "articleSelect") return others(e.articles.length, e.correct);
  if (e.type !== "wordBank") return [];
  const right = e.answer.map((t) => e.tokens.indexOf(t));
  const spare = e.tokens.map((_, i) => i).filter((i) => !right.includes(i));
  const out: number[][] = [];
  right.forEach((_, p) => {
    for (const x of spare) out.push(right.map((r, i) => (i === p ? x : r)));
    out.push(right.filter((_r, i) => i !== p));
    if (p + 1 < right.length) out.push(right.map((r, i) => (i === p ? right[p + 1]! : i === p + 1 ? right[p]! : r)));
  });
  return out;
}

for (const [lang, { courseIds, right: least, tagged }] of Object.entries(COURSES)) {
  describe(`grammar rules: ${lang}`, () => {
    const file = loadTaxonomy(lang);
    const right = rightAnswers(lang, courseIds);
    const rules = languageRules(lang);
    const set = compileRuleSet(file);

    test("6 to 10 rules on concepts of the course; no right sentence beside another gives a tag; every example does", () => {
      expect(file.rules.length).toBeGreaterThanOrEqual(6);
      expect(file.rules.length).toBeLessThanOrEqual(10);
      expect(right.sentences.length).toBeGreaterThanOrEqual(least);
      expect(taxonomyErrors(file, conceptsOf(lang), right, rules)).toEqual([]);
    }, 60_000);

    test("finds mistakes made of the course's own options and tiles, and stays silent where the grader accepts", () => {
      const seen: RuleTag[] = [];
      for (const e of right.items) {
        for (const answer of wrongAnswers(e)) {
          const tags = answerForms(e, answer).flatMap((f) => detectRules(set, f.answer, f.keys, rules));
          if (tags.length === 0) continue;
          if (checkAnswer(e, answer, courseIds[0]!)) throw new Error(`${e.id}: an accepted answer is tagged ${tags[0]!.ruleId}`);
          seen.push(...tags);
        }
      }
      expect(seen.length).toBeGreaterThanOrEqual(tagged);
    }, 60_000);

    // Every pair is already compared above; this goes the way an answer goes in the app (closest keys first).
    test("an accepted answer has no tag beside the other accepted answers of its item", () => {
      for (const group of right.groups) for (const said of group.slice(0, 40)) expect(detectRules(set, said, group.filter((k) => k !== said), rules)).toEqual([]);
    }, 60_000);
  });
}

describe("the check itself", () => {
  const base = () => structuredClone(loadTaxonomy("en")) as TaxonomyFile;
  // A few sentences are enough to see the check refuse; the whole course is checked above.
  const sentences = ["I have a cat.", "I have the cat.", "She is a nurse."];
  const right = { groups: sentences.map((x) => [x]), sentences, items: [] };
  const rules = languageRules("en");
  const errorsOf = (file: TaxonomyFile) => taxonomyErrors(file, conceptsOf("en"), right, rules);

  test("a detector that calls a right sentence wrong is refused", () => {
    const file = base();
    file.rules[0]!.detect.push({ pair: "a>the|the>a" });
    expect(errorsOf(file).some((e) => e.includes("calls a right sentence wrong"))).toBe(true);
    expect(falseTags(compileRuleSet(file), ["I have a cat.", "I have the cat."], rules).length).toBe(2);
  });

  test("an unknown concept, a repeated id and an example that breaks no rule are refused", () => {
    const file = base();
    file.rules[1]!.concept = "en:concept:none";
    file.rules[2]!.id = file.rules[3]!.id;
    file.rules[4]!.examples[0]!.wrong = file.rules[4]!.examples[0]!.right;
    const errors = errorsOf(file).join("\n");
    expect(errors).toContain("is no concept");
    expect(errors).toContain("appears twice");
    expect(errors).toContain("breaks no rule");
  });

  test("the authored files are canonical, and the compiler's own entry point reads them", () => {
    for (const lang of Object.keys(COURSES)) expect(readFileSync(`content/${lang}/grammar/taxonomy.json`, "utf8")).toBe(renderTaxonomy(loadTaxonomy(lang)));
    expect(validateGrammar([{ lang: "fr", courseIds: COURSES.fr!.courseIds }, { lang: "pt", courseIds: ["pt-vi"] }])).toEqual([]);
  }, 60_000);
});

test("reviewed Korean answers: what a reviewer accepted has no tag beside the course's own keys", () => {
  const dir = "content/ko/_drafts/review/answers";
  const items = new Map(rightAnswers("ko", ["ko-vi"]).items.map((e) => [e.id, e]));
  const set = compileRuleSet(loadTaxonomy("ko"));
  const rules = languageRules("ko");
  let accepted = 0;
  const tagged: string[] = [];
  for (const name of existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".jsonl")) : []) {
    for (const line of readFileSync(`${dir}/${name}`, "utf8").split("\n").filter(Boolean)) {
      const a = JSON.parse(line) as { id: string; say?: string; expect: unknown };
      const e = items.get(a.id);
      if (e === undefined || a.expect !== true || typeof a.say !== "string") continue;
      const keys = e.type === "typeAnswer" && e.mode === "produceTarget" ? [e.answer, ...(e.alternatives ?? [])] : e.type === "wordBank" && e.direction === "nativeToTarget" ? [e.answer, ...(e.alternatives ?? [])].map((t) => t.join(" ")) : [];
      if (keys.length === 0) continue;
      accepted++;
      if (detectRules(set, a.say, keys, rules).length > 0) tagged.push(`${a.id}: ${a.say}`);
    }
  }
  expect(accepted).toBeGreaterThan(100);
  expect(tagged).toEqual([]);
});

describe("examples as tiles", () => {
  for (const lang of ["ja", "ko", "zh"]) {
    test(`${lang}: the tiles build the right sentence, the grader accepts it, and what they build wrong is the shown mistake`, () => {
      const file = loadTaxonomy(lang);
      const rules = languageRules(lang);
      const set = compileRuleSet(file);
      for (const example of file.rules.flatMap((r) => r.examples)) {
        const made = tilesOf(set, example, rules)!;
        const exercise: Exercise = { type: "wordBank", id: "x", direction: "nativeToTarget", prompt: example.native.vi, ...made };
        const pick = (tokens: string[]) => tokens.map((t) => made.tokens.indexOf(t));
        for (const sequence of [made.answer, ...(made.alternatives ?? [])]) expect(checkAnswer(exercise, pick(sequence), `${lang}-vi`)).toBe(true);
        expect(new Set(made.tokens).size).toBe(made.tokens.length);
        expect(made.tokens.length - made.answer.length).toBeLessThanOrEqual(1);
      }
    });
  }

  test("a sentence without a cut, or with one that spells something else, has none", () => {
    const file = loadTaxonomy("ja");
    const set = compileRuleSet(file);
    const example = file.rules[0]!.examples[0]!;
    expect(tilesOf(set, { ...example, tiles: undefined }, languageRules("ja"))).toBeNull();
    expect(tilesOf(set, { ...example, tiles: ["パン", "食べます"] }, languageRules("ja"))).toBeNull();
  });
});

/**
 * Sentences of the three reviews of 2026-12-22 (plan/reports/P5e-findings-{cjk,eu}.jsonl). SILENT: the answer is right in
 * some reading, or wrong for a reason the rule does not explain. NAMED: the mistake each rule is there for.
 */
const SILENT: Record<string, [said: string, key: string][]> = {
  en: [["Bus number ten go to the airport.", "Bus number ten goes to the airport."], ["Room 12 cost fifty dollars.", "Room 12 costs fifty dollars."], ["The train at nine leave from here.", "The train at nine leaves from here."], ["How is long the movie?", "How long is the movie?"], ["How are old you?", "How old are you?"], ["I very much like tea.", "I like tea very much."]],
  de: [["Ich spiele mit der Kindern.", "Ich spiele mit den Kindern."], ["Ich gebe der Kindern Milch.", "Ich gebe den Kindern Milch."], ["Ich gehe in der Park.", "Ich gehe in den Park."], ["Er muss arbeiten heute.", "Er muss heute arbeiten."], ["Ich danke den Kinder.", "Ich danke den Kindern."]],
  es: [["Voy a el banco.", "Voy al banco."], ["La casa de el padre es grande.", "La casa del padre es grande."], ["A las ocho cena con mi familia.", "A las ocho cenas con mi familia."], ["A las dos come en casa.", "A las dos comes en casa."], ["La niña tiene fría.", "La niña tiene frío."], ["Yo hablé español.", "Yo hablo español."], ["Él habló español.", "Él habla español."], ["Ella compra pan.", "Ella compró pan."], ["El bebo come pan.", "El bebé come pan."], ["La fiesta está en mi casa.", "La fiesta es en mi casa."], ["Me gustó el café.", "Me gusta el café."], ["Me gustó la música.", "Me gustan las músicas."]],
  it: [["Alle otto prende il treno.", "Alle otto prendi il treno."], ["La bambina ha fredda.", "La bambina ha freddo."], ["Ho una amica.", "Ho un'amica."], ["Tu sei da Roma.", "Tu sei di Roma."], ["Sei stanco.", "Sei stanchi."], ["Lei parlò italiano.", "Lei parla italiano."]],
  ja: [["日本語で話します。", "日本語を話します。"], ["ひらがなで読みます。", "ひらがなを読みます。"], ["ひらがなで書きます。", "ひらがなを書きます。"], ["テレビで見ます。", "テレビを見ます。"], ["あの人は有名人です。", "あの人は有名な人です。"], ["ここは有名店です。", "ここは有名な店です。"], ["これは日本車です。", "これは日本の車です。"], ["ここは母国です。", "ここは母の国です。"], ["これは会社電話です。", "これは会社の電話です。"], ["車の会社です。", "会社の車です。"], ["大きいのです。", "大きいです。"], ["赤いのです。", "赤いです。"], ["窓が開いてあります。", "窓が開いています。"], ["兄は結婚してあります。", "兄は結婚しています。"], ["子供が二人あります。", "子供が二人います。"], ["私には子供が二人あります。", "私には子供が二人います。"], ["タクシーがいます。", "タクシーがあります。"], ["明日には行きます。", "明日は行きます。"], ["今日は7時で帰ります。", "今日は7時に帰ります。"], ["昨日のパンを食べます。", "昨日のパンを食べました。"], ["昨日から風邪です。", "昨日から風邪でした。"], ["会社で会議があります。", "会社に会議があります。"]],
  pt: [["Hoje não posso, trabalho.", "Hoje não posso trabalhar."], ["É uma, senhor.", "É um senhor."], ["Não é meu, mãe.", "Não é minha mãe."], ["Eu não, professor.", "Eu não sou professor."], ["Este cozinha bem.", "Esta cozinha bem."], ["À noite está aberto.", "A noite está aberta."], ["Eu saí às oito.", "Eu saio às oito."], ["Ela o ajuda.", "Ela a ajuda."], ["Nos pedem ajuda.", "Nós pedimos ajuda."], ["O homem dá pão.", "O homem do pão."], ["Antes de o trem sair, eu como.", "Antes do trem sair, eu como."], ["Vou no mercado.", "Vou ao mercado."], ["A gente vai ao cinema.", "Nós vamos ao cinema."], ["Tu fala português.", "Você fala português."]],
  zh: [["我昨天不上班。", "我昨天没上班。"], ["昨天我不在家。", "昨天我没在家。"], ["昨天我不能去。", "昨天我没能去。"], ["今天热。", "今天很热。"], ["他不是高。", "他不高。"], ["今天冷比较。", "今天比较冷。"], ["这个贵比较。", "这个比较贵。"], ["几点现在？", "现在几点？"], ["星期一今天。", "今天星期一。"], ["会议是晚上。", "会议在晚上。"], ["我买一件裙子。", "我买一条裙子。"], ["你知道这是什么吗？", "你知道这是什么？"], ["我工作在工厂。", "我在工厂工作。"], ["我休息在家。", "我在家休息。"], ["我有二百块。", "我有两百块。"]],
  ko: [["저는 버스에 타요.", "저는 버스를 타요."], ["차에 타요.", "차를 타요."], ["책에 써요.", "책을 써요."], ["빵이 먹고 싶어요.", "빵을 먹고 싶어요."], ["지금 먹는 빵이 맛있어요.", "지금 먹은 빵이 맛있어요."], ["읽는 책이에요.", "읽은 책이에요."], ["세 분이에요.", "삼 분이에요."], ["이 병 주세요.", "한 병 주세요."], ["어제부터 집에 있어요.", "어제부터 집에 있었어요."], ["회사에 일찍 와요.", "회사에서 일찍 와요."], ["저는 좋아 안 해요.", "저는 안 좋아해요."]],
};
const NAMED: Record<string, [said: string, key: string, rule: string][]> = {
  en: [["She working now.", "She is working now.", "be-needed"], ["I work in night.", "I work at night.", "time-in-on-at"], ["I am eat rice every day.", "I eat rice every day.", "no-be-with-verb"]],
  de: [["Den Hund ist klein.", "Der Hund ist klein.", "accusative"], ["Ich nach Berlin gefahren.", "Ich bin nach Berlin gefahren.", "perfekt"], ["Wir ins Kino gegangen.", "Wir sind ins Kino gegangen.", "perfekt"], ["Er kann spielen Fußball.", "Er kann Fußball spielen.", "modal-verb-last"]],
  es: [["Voy la playa.", "Voy a la playa.", "ir-a-infinitive"], ["Me gustan bailar.", "Me gusta bailar.", "gustar"], ["Ella vivo en Madrid.", "Ella vive en Madrid.", "verb-person"]],
  it: [["Ho due problema.", "Ho due problemi.", "plural-after-number"], ["Ho sei libro.", "Ho sei libri.", "plural-after-number"], ["Lei lavoro a Roma.", "Lei lavora a Roma.", "verb-person"]],
  fr: [["Nous allez au cinéma.", "Nous allons au cinéma.", "etre-avoir"], ["Je me appelle Lan.", "Je m'appelle Lan.", "elision"], ["Je suis besoin de toi.", "J'ai besoin de toi.", "avoir-age"]],
  ja: [["水に飲みます。", "水を飲みます。", "object-wo"], ["パンが食べます。", "パンを食べます。", "object-wo"], ["工場に働きます。", "工場で働きます。", "place-de-ni"], ["部屋に子供があります。", "部屋に子供がいます。", "aru-iru"], ["日本で住んでいます。", "日本に住んでいます。", "place-de-ni"], ["昨日は寒いです。", "昨日は寒かったです。", "past-ending"]],
  pt: [["Eu quero uma suco.", "Eu quero um suco.", "article-gender"], ["As lojas estão fechado.", "As lojas estão fechadas.", "adjective-agreement"], ["Trabalho oito hora.", "Trabalho oito horas.", "plural-after-number"], ["Eu estudando português.", "Eu estou estudando português.", "be-needed"], ["Eu sou com sede.", "Eu estou com sede.", "ser-estar"], ["Eu estou sede.", "Eu estou com sede.", "ter-age"], ["A gente moramos aqui.", "A gente mora aqui.", "verb-person"], ["Eu quero bebo água.", "Eu quero beber água.", "second-verb"], ["Vou praia.", "Vou à praia.", "contractions"], ["Ela gosta muito futebol.", "Ela gosta muito de futebol.", "gostar-de"]],
  zh: [["他高。", "他很高。", "hen-adjective"], ["我忙。", "我很忙。", "hen-adjective"], ["他是非常高。", "他非常高。", "hen-adjective"], ["他高很。", "他很高。", "hen-adjective"], ["我有两十块。", "我有二十块。", "er-liang"], ["这个比那个是贵。", "这个比那个贵。", "bi-comparison"]],
  ko: [["어제 머리가 아파요.", "어제 머리가 아팠어요.", "past-ending"], ["의사 아니예요.", "의사 아니에요.", "copula-shape"], ["지금 이 시예요.", "지금 두 시예요.", "native-sino-numbers"]],
};
describe("sentences the reviewers found", () => {
  for (const lang of Object.keys(COURSES)) {
    test(lang, () => {
      const set = compileRuleSet(loadTaxonomy(lang));
      const tags = (said: string, key: string) => detectRules(set, said, [key], languageRules(lang)).map((t) => t.ruleId);
      for (const [said, key] of SILENT[lang] ?? []) expect([said, ...tags(said, key)]).toEqual([said]);
      for (const [said, key, rule] of NAMED[lang] ?? []) expect([said, ...tags(said, key)]).toEqual([said, `${lang}:rule:${rule}`]);
    });
  }
});

/** An independent reader's right sentences, each beside the course answer it is close to. "!" marks the rare ones still called wrong. */
test("pt: the audit's right sentences", () => {
  const set = compileRuleSet(loadTaxonomy("pt"));
  const lines = readFileSync("scripts/__tests__/fixtures/pt-grammar-audit.txt", "utf8").split("\n").filter((l) => l !== "" && !l.startsWith("#"));
  expect(lines.length).toBe(351);
  const called = lines.filter((line) => {
    const [said, key] = line.replace(/^!/, "").split("|") as [string, string];
    return detectRules(set, said, [key], languageRules("pt")).length > 0;
  });
  expect(called).toEqual(lines.filter((l) => l.startsWith("!")));
});

/** More than two words apart (one in a short sentence) is no slip beside that sentence, and there are millions of such pairs. */
const NOT_NEAR = (shared: number, size: number) => size - shared > (size > 4 ? 2 : 1);

describe("right neighbours: the course's own words in the slots of every rule's right side", () => {
  for (const [lang, { courseIds }] of Object.entries(COURSES)) {
    test(`${lang}: no right sentence is called wrong beside another`, () => {
      const set = compileRuleSet(loadTaxonomy(lang));
      const rules = languageRules(lang);
      const built = neighbours(lang);
      expect(built.length).toBeGreaterThan(1000);
      expect(HAND[lang]!.length).toBeGreaterThanOrEqual(15);
      expect(HAND[lang]!.flatMap(([said, key]) => detectRules(set, said, [key], rules).map((t) => `${t.ruleId}: ${said} | ${key}`))).toEqual([]);
      expect(falseTags(set, [...new Set([...built, ...rightAnswers(lang, courseIds).sentences])], rules, NOT_NEAR)).toEqual([]);
    }, 60_000);
  }

  test("a detector that only knows the reviewer's sentence is found out", () => {
    const loose = compileRuleSet({ ...loadTaxonomy("ja"), rules: [{ id: "ja:rule:x", detect: [{ pair: "ます>ました", before: ".*昨日(?!から|の).*", after: "$" }] }] });
    const found = falseTags(loose, neighbours("ja"), languageRules("ja"), NOT_NEAR).map((t) => t.said);
    expect(found).toContain("昨日買ったパンを食べます。");
  }, 60_000);
});
