/**
 * P5c: the written forms of the lexicon's words, one file per target language (src/content/forms/<lang>.json), for
 * reading a text the learner brings. The lexicon index and database hold only dictionary forms; a text has "went",
 * "Häuser", "食べました". The forms come from committed data only: the kaikki (fr: Lexique 4) verb tables, the
 * authored plural and irregular lists, the English and Korean spelling rules and the reviewed story mappings. A form
 * goes to every word that has it; nothing here picks one of two.
 *
 * One file per target serves its courses in every native language, and the app loads it only when a text is opened.
 */
import { existsSync } from "fs";

import type { RichLexicon } from "../../content/schema";
import type { LanguageForms } from "../../src/lib/own-text/forms";
import { buildPlugin } from "./languages";
import type { IrregularVerb } from "./languages/en-morph";
import { loadRichLexicon } from "./lexicon";
import { canonicalJson, readJson, safeResolve } from "./pipeline";
import { ENDINGS, loadStories, tokenKey } from "./stories";

export const FORMS_ARTIFACT_ROOT = "src/content/forms";

type Row = { mot: string; infoVer: string };
type Morphology = { verbs: { lemma: string; rows: Row[] }[]; adjectives?: { lemma: string; rows: Row[] }[] };

const optional = <T>(rel: string): T | null => (existsSync(safeResolve(rel)) ? (readJson(rel) as T) : null);

function morphologyOf(lang: string): Morphology {
  return (
    optional<Morphology>(`content/${lang}/lexicon/derived/morphology.json`) ??
    optional<Morphology>(`content/${lang}/lexicon/derived/verb-morphology.json`) ?? { verbs: [] }
  );
}

/** Forms of every word of the lexicon other than its dictionary form, lower case, one word each. */
export function formsOf(lang: string, lexicon: RichLexicon): Record<string, string[]> {
  const morphology = morphologyOf(lang);
  const rowsByLemma = new Map<string, Row[]>();
  for (const { lemma, rows } of [...morphology.verbs, ...(morphology.adjectives ?? [])]) rowsByLemma.set(tokenKey(lemma), [...(rowsByLemma.get(tokenKey(lemma)) ?? []), ...rows]);
  const plurals = optional<{ plurals: Record<string, string> }>(`content/${lang}/lexicon/noun-plurals.json`)?.plurals ?? {};
  const irregular = optional<{ verbs?: Record<string, IrregularVerb>; adjectives?: Record<string, Record<string, string>> }>(`content/${lang}/lexicon/irregular-forms.json`);
  const mapped = new Map<string, string[]>();
  for (const [form, to] of Object.entries(loadStories(lang)?.tokenMap ?? {})) if (to !== "function" && to !== "name") mapped.set(to, [...(mapped.get(to) ?? []), form]);
  const written = buildPlugin(lang).writtenForms;

  const out: Record<string, string[]> = {};
  for (const lex of lexicon.lexemes) {
    const forms: string[] = [...(mapped.get(lex.id) ?? [])];
    if (!/\s/.test(lex.lemma)) {
      const inflects = lex.partOfSpeech === "verb" || lex.partOfSpeech === "adjective";
      const rows = inflects ? (rowsByLemma.get(tokenKey(lex.lemma)) ?? []) : [];
      const more = written?.({ lemma: lex.lemma, partOfSpeech: lex.partOfSpeech, rows, rowsOf: (lemma) => rowsByLemma.get(tokenKey(lemma)) ?? [], kana: lex.reading?.kana, plural: plurals[lex.id], irregularVerb: irregular?.verbs?.[lex.id] });
      forms.push(...(more ?? rows.map((r) => r.mot)));
      forms.push(...Object.values(irregular?.adjectives?.[lex.id] ?? {}));
    }
    const own = new Set([tokenKey(lex.lemma), tokenKey(lex.lookupForm)]);
    const kept = [...new Set(forms.flatMap((f) => f.split(/,\s*/)).map((f) => tokenKey(f.trim())))].filter((f) => f.length > 0 && !/\s/.test(f) && f !== "-" && !own.has(f));
    if (kept.length > 0) out[lex.id] = kept.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  }
  return out;
}

export function compileForms(lang: string): LanguageForms {
  const lexicon = loadRichLexicon(lang);
  const plugin = buildPlugin(lang);
  const verbForms = new Set(plugin.verbFunctionWords ?? []);
  const doc: LanguageForms = {
    version: 1,
    language: lang,
    functionWords: [...new Set((loadStories(lang)?.functionWords ?? []).map(tokenKey))].filter((w) => !verbForms.has(w)).sort(),
    forms: Object.fromEntries(Object.entries(formsOf(lang, lexicon)).map(([id, list]) => [id, list.join(" ")])),
  };
  if (plugin.script === "latin") doc.endings = (plugin.storyEndings ?? ENDINGS).map(([re, to]) => [re.source, to]);
  const stemsOf = plugin.predicateStems;
  if (stemsOf) {
    doc.stems = Object.fromEntries(
      lexicon.lexemes.flatMap((l) => {
        const stems = l.partOfSpeech === "verb" || l.partOfSpeech === "adjective" ? stemsOf(l.lemma) : null;
        return stems === null ? [] : [[l.id, stems]];
      })
    );
  }
  return doc;
}

/** One file per target with a lexicon, and the module that loads one of them on demand. */
export function compileFormsFiles(targets: string[]): { relPath: string; contents: string }[] {
  const langs = targets.filter((lang) => existsSync(safeResolve(`content/${lang}/lexicon/lexemes.json`))).sort();
  if (langs.length === 0) return [];
  const files = langs.map((lang) => ({ relPath: `${FORMS_ARTIFACT_ROOT}/${lang}.json`, contents: `${canonicalJson(compileForms(lang))}\n` }));
  const loaders = [
    "// Generated by scripts/compile-content.ts — do not edit.",
    "// One dynamic import per language: a separate chunk on web, evaluated on first use on native.",
    'import type { LanguageForms } from "../../lib/own-text/forms";',
    "",
    "export const FORMS_LOADERS: Record<string, () => Promise<LanguageForms>> = {",
    ...langs.map((lang) => `  ${lang}: () => import("./${lang}.json").then((m) => (m.default ?? m) as unknown as LanguageForms),`),
    "};",
    "",
  ].join("\n");
  return [...files, { relPath: `${FORMS_ARTIFACT_ROOT}/loaders.ts`, contents: loaders }];
}
