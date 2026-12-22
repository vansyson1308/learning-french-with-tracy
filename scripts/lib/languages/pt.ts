/**
 * Portuguese build plugin (P3d pt, Brazilian model): the o/a article↔gender table, the paradigm cells the course
 * teaches (present indicative, the eu and você forms of the pretérito perfeito, the gerund of "estou falando")
 * evidenced by the committed kaikki morphology rows, the regular -ar/-er/-ir written paradigms with the spelling
 * rules that keep the sound (fiquei, paguei, comecei, conheço), and the Portuguese course gates.
 */

import { existsSync } from "fs";

import { portugueseNumber, pt as ptRules } from "../../../src/lib/languages/pt";
import { readJson, safeResolve } from "../pipeline";

import { genericPlugin } from "./generic";
import { collectTargetText } from "./it-gates";
import { FREE_TEXT_FILES, loadPortuguesePlurals, portugueseCourseErrors, scenarioRegisterErrors, targetTextErrors } from "./pt-gates";
import { portugueseForms } from "./pt-morph";
import type { ArticleRules, BuildLanguagePlugin, MorphVerb, ParadigmSpec } from "./types";

export const PT_ARTICLES: ArticleRules = {
  gender: { o: "masculine", a: "feminine", os: "masculine", as: "feminine", um: "masculine", uma: "feminine", uns: "masculine", umas: "feminine" },
  neutral: [],
  // "a pé", "a cavalo": the preposition a looks like the article, and shows no gender.
  neutralBefore: { articles: ["a"], noun: /^(?:pé|cavalo)$/i },
  wholeSurfaces: ["a gente", "a pé", "a que horas", "o que", "o de sempre"],
};

/** pre:2s (tu) is for recognition; the course speaks with você / vocês (content/pt/VARIETY.md). No cell for vós: it lives only in old texts. */
export const PT_PARADIGM_CELLS = ["inf", "pre:1s", "pre:2s", "pre:3s", "pre:1p", "pre:3p", "pas:1s", "pas:3s", "ger"] as const;

const MORPHOLOGY_SOURCE = "content/pt/lexicon/derived/morphology.json";

function cellEvidencedBy(cellId: string, atom: string): boolean {
  if (cellId === "inf" || cellId === "ger") return atom === cellId;
  const [tense, person] = cellId.split(":");
  return atom === `ind:${tense}:${person[0]}`;
}

const REGULAR: Readonly<Record<string, readonly string[]>> = {
  "ar-regular": ["o", "as", "a", "amos", "am", "ei", "ou", "ando"],
  "er-regular": ["o", "es", "e", "emos", "em", "i", "eu", "endo"],
  "ir-regular": ["o", "es", "e", "imos", "em", "i", "iu", "indo"],
};

/** The stem's last letter before an ending, spelled so that the sound stays: ficar → fiquei, conhecer → conheço. */
function spelledStem(stem: string, ending: string, group: string): string {
  if (group === "ar-regular") return /^[ei]/.test(ending) ? stem.replace(/ç$/, "c").replace(/c$/, (c) => (stem.endsWith("ç") ? c : "qu")).replace(/g$/, "gu") : stem;
  return /^[oa]/.test(ending) ? stem.replace(/gu$/, "g").replace(/c$/, "ç").replace(/g$/, (g) => (stem.endsWith("gu") ? g : "j")) : stem;
}

function groupRules(table: { lemma: string; group: string; cells: Record<string, string> }, err: (m: string) => void) {
  const endings = REGULAR[table.group];
  if (endings === undefined) return;
  const stem = table.lemma.slice(0, -2);
  PT_PARADIGM_CELLS.slice(1).forEach((cell, i) => {
    const form = table.cells[cell];
    const expected = `${spelledStem(stem, endings[i], table.group)}${endings[i]}`;
    if (form !== undefined && form !== expected) err(`${table.lemma}: ${table.group} ${cell} must be "${expected}", got "${form}"`);
  });
}

export const PT_PARADIGM: ParadigmSpec = {
  cellIds: PT_PARADIGM_CELLS,
  groups: ["ar-regular", "er-regular", "ir-regular", "irregular"],
  evidenceSource: "kaikki-en",
  loadEvidence(): MorphVerb[] | null {
    if (!existsSync(safeResolve(MORPHOLOGY_SOURCE))) return null;
    return (readJson(MORPHOLOGY_SOURCE) as { verbs: MorphVerb[] }).verbs;
  },
  cellEvidencedBy,
  groupRules,
};

/** High-frequency Portuguese function words (writing plausibility floor); reviewed list. */
export const PT_FUNCTION_WORDS: readonly string[] = (
  "eu tu você ele ela nós vocês eles elas gente me te se nos lhe lhes mim comigo o a os as um uma uns umas " +
  "de do da dos das em no na nos nas num numa ao aos à às por pelo pela pelos pelas para pra com sem sobre entre até desde " +
  "dele dela deles delas neste nesta nesse nessa deste desta desse dessa disso isso isto aquilo este esta esse essa aquele aquela " +
  "meu minha meus minhas seu sua seus suas nosso nossa nossos nossas teu tua " +
  "que quem qual quais como onde quando quanto quanta quantos quantas porque e ou mas se também não sim né muito mais menos já ainda aqui aí ali lá hoje amanhã ontem " +
  "sou é somos são estou está estamos estão tá tenho tem temos têm vou vai vamos vão foi fui há " +
  "oi olá bom boa dia tarde noite tchau obrigado obrigada favor senhor senhora"
).split(" ");

export const pt: BuildLanguagePlugin = genericPlugin(
  { code: "pt", recognitionLocale: "pt-BR", ttsLocale: "pt-BR", script: "latin", flagAsset: "br" },
  {
    rules: ptRules,
    articleRules: PT_ARTICLES,
    // The tilde and the accents stay: avó / avô and mão / mau differ. Only the lenient comparison folds them.
    normalizeForAsr: { ligatures: {}, apostropheSplit: true, wordChars: "a-z\\u00e0-\\u00ff0-9", whisperLanguage: "pt", metric: "wer" },
    paradigm: PT_PARADIGM,
    functionWords: PT_FUNCTION_WORDS,
    numberWords: portugueseNumber,
    targetLanguageName: "Portuguese",
    writtenForms: ({ lemma, partOfSpeech, rows }) => [...rows.map((r) => r.mot), ...portugueseForms(lemma, partOfSpeech)],
    // Plural and agreement endings; any other stem change goes in a story's tokenMap.
    storyHyphens: true,
    storyEndings: [
      [/ões$/, "ão"],
      [/ães$/, "ão"],
      [/ãos$/, "ão"],
      [/éis$/, "el"],
      [/ais$/, "al"],
      [/ens$/, "em"],
      [/ns$/, "m"],
      [/res$/, "r"],
      [/zes$/, "z"],
      [/s$/, ""],
      [/as$/, "o"],
      [/a$/, "o"],
      [/a$/, ""],
    ],
    courseErrors: (pack) => {
      const rel = "content/pt/lexicon/lexemes.json";
      const lexicon = existsSync(safeResolve(rel)) ? (readJson(rel) as { lexemes: { id: string; surface: string; legacySurfaces?: string[]; partOfSpeech: string; gender?: string | null }[] }).lexemes : [];
      const scenariosRel = "content/pt/interaction/scenarios.json";
      const used = new Set(pack.sections.flatMap((s) => s.units.flatMap((u) => u.lessons.flatMap((l) => l.exercises))).flatMap((e) => (e.type === "interactionScenario" ? [e.scenarioId] : [])));
      const scenarios = existsSync(safeResolve(scenariosRel))
        ? (readJson(scenariosRel) as { scenarios: Parameters<typeof scenarioRegisterErrors>[0] }).scenarios.filter((s) => used.has(s.id))
        : [];
      const freeText = FREE_TEXT_FILES.filter((file) => existsSync(safeResolve(file))).flatMap((file) => collectTargetText(readJson(file)).map((text) => ({ file, text })));
      return [
        ...portugueseCourseErrors(pack, { lexicon, plurals: loadPortuguesePlurals() }),
        ...scenarioRegisterErrors(scenarios).map((m) => `${pack.id}: ${m}`),
        ...freeText.flatMap(({ file, text }) => targetTextErrors(text, { lexicon }).map((m) => `${pack.id}: ${m} (${file})`)),
      ];
    },
  }
);
