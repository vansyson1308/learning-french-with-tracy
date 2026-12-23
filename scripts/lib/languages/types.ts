/**
 * Build-time language plugin (P1c). Everything the compiler and the
 * validators need to know about a TARGET language that is not course
 * content: the runtime rules (folding, tokenising, digit spelling — the
 * same object the app ships, so build and runtime can never disagree) plus
 * build-only facts: article↔gender rules, the paradigm (grammar-table)
 * cell vocabulary and its evidence source, the ASR-normalisation spec the
 * audio audit consumes, the FTS tokenizer for the lexicon database, and
 * the function words the writing engine's plausibility floor accepts.
 *
 * One plugin per language under scripts/lib/languages/<code>.ts; unknown
 * codes get the generic Latin plugin under their own code, so no caller
 * ever branches on a language literal.
 */

import type { LanguageRules } from "../../../src/lib/languages/types";

export type ScriptKind = "latin" | "japanese" | "han" | "hangul";

/** Build-side facts the compiler bakes into course profiles (since P1b). */
export type BuildLanguage = {
  code: string;
  recognitionLocale: string;
  ttsLocale: string;
  script: ScriptKind;
  /** assets/images/flags/<flagAsset>.svg (HatScripts circle-flags, MIT). */
  flagAsset: string;
  /**
   * Verified number speller for the pack validator's number-drill rule
   * (a bare-integer prompt must key the engine's spelling). Absent until a
   * language's speller is verified — the rule then does not apply.
   */
  numberDrill?: { accepted(n: number): string[]; expected(n: number): string };
  /**
   * P4b stage 4: the reading notations a lexeme of this language must carry
   * (ja kana, zh pinyin, ko rr; the synthetic CJK test language all three,
   * one per lexeme by its pronunciation). Absent = no reading required.
   */
  readings?: readonly ("kana" | "pinyin" | "rr")[];
  /**
   * D-10 owner decision (2026-11-03): the scripts a typed item may ask for (typeAnswer.script), each with the runtime
   * plugin's in-script comparison (normalizeLenientInScript; cross-checked by test). Absent = the flag is refused.
   */
  typedScripts?: readonly "katakana"[];
  /**
   * P4d: validate speech, writing and interaction answers with the runtime plugin bound to the target's own words (the
   * dictionary tokenizer the app grades with, `lexiconBoundPlugin`) instead of Intl.Segmenter. Set for zh, whose
   * layers were authored against it, and for ja (its dictionary tokens read いますか as いま す か; the rubric finds
   * ます in the whole-utterance reading, src/lib/writing/rubric.ts). Absent = the unbound plugin (every other language).
   */
  validatedWithLexicon?: true;
};

export type ArticleGender = "masculine" | "feminine" | "neuter";

/**
 * How a language cues noun gender through articles. `null` for languages
 * without gendered articles (then every article/gender rule is skipped).
 */
export type ArticleRules = {
  /** Gendered articles → the gender they prove ("le" → masculine, "una" → feminine). */
  gender: Record<string, ArticleGender>;
  /** Elided/gender-neutral surface articles ("l'") — carry no gender evidence. */
  neutral: readonly string[];
  /**
   * Nouns a gendered-article drill must NOT be run on (French: vowel/h-initial
   * nouns elide to l'); undefined = no such restriction.
   */
  elisionSensitiveNoun?: RegExp;
  /** Articles whose drill triggers the elision rule (French: le/la). */
  elisionSensitiveArticles?: readonly string[];
  /**
   * P3a: articles that carry NO gender evidence before nouns matching the
   * pattern (Spanish "el agua": feminine nouns with a stressed initial /a/
   * take `el`). Removing evidence only — never adds a gender.
   */
  neutralBefore?: { articles: readonly string[]; noun: RegExp };
  /**
   * P4 en-vi: the language has articles but no grammatical gender (English a/an/the). The table
   * then only says which articles an articleSelect drill may offer: nouns carry no gender, and a
   * surface never loses a leading word to the splitter ("a few" stays whole).
   */
  genderless?: true;
  /**
   * P3d-pt: surfaces that open with an article's letters but not with an article (pt "a gente", the preposition of
   * "a pé", "o que"): the splitter keeps them whole.
   */
  wholeSurfaces?: readonly string[];
};

/** A paradigm-evidence row: a form with its analysis atoms (e.g. "ind:pre:1"). */
export type MorphRow = { mot: string; infoVer: string };
export type MorphVerb = { lemma: string; rows: MorphRow[] };

/**
 * The grammar-paradigm vocabulary of a language (undefined = the language
 * authors no paradigm tables; conjugationCloze exercises are then invalid).
 */
export type ParadigmSpec = {
  /** Cell ids every table must fill completely (French: inf, pre:1s … participle). */
  cellIds: readonly string[];
  /** Allowed `group` values. */
  groups: readonly string[];
  /** Registered source id whose rows evidence every cell. */
  evidenceSource: string;
  /** Load the evidence rows (committed derived data); null when not derived yet. */
  loadEvidence(): MorphVerb[] | null;
  /** Predicate: does an analysis atom evidence this cell? */
  cellEvidencedBy(cellId: string, atom: string): boolean;
  /** Extra per-group rules (e.g. the French regular -er written paradigm). */
  groupRules?(table: { lemma: string; group: string; cells: Record<string, string> }, err: (m: string) => void): void;
  /** Required `attributes` keys with their allowed values (French: auxiliary ∈ {avoir, être}). */
  attributes?: Record<string, readonly string[]>;
};

/** P4b: a plugin-declared grammar concept (see BuildLanguagePlugin.grammarConcepts). */
export type GrammarConcept = {
  id: string;
  kind: "measure-word" | "aspect-particle";
  /** The words the concept is about (zh 个 本 张 …; 了). */
  forms: readonly string[];
};

/**
 * ASR-normalisation spec (consumed by scripts/reception-asr-audit.py via
 * the generation plan, so the Python audit never re-implements language
 * rules): ligature folds, whether apostrophes split clitics, and the
 * character class kept as word characters.
 */
export type AsrNormalization = {
  ligatures: Record<string, string>;
  apostropheSplit: boolean;
  /** Regex character class (Python syntax) of word characters after lowercasing + NFC. */
  wordChars: string;
  /** Whisper language code. */
  whisperLanguage: string;
  /** P3e: "cer" for scripts without reliable word spaces (Han, kana, Hangul); absent = by language (ja/zh/ko → cer). */
  metric?: "wer" | "cer";
};

export type BuildLanguagePlugin = BuildLanguage & {
  /** The runtime rules the app ships for this language (src/lib/languages/<code>.ts). */
  rules: LanguageRules;
  articleRules: ArticleRules | null;
  /** Surface → leading article (if any) and the rest; verifies authored lookupForms. */
  splitSurfaceArticle(surface: string): { article: string | null; rest: string };
  /** Cardinal number words 0..100 for the writing floor, when a verified speller exists. */
  numberWords?(n: number): string;
  /** Gendered determiners immediately preceding a form inside a text (example evidence). */
  genderEvidenceInText(text: string, lookupForm: string): ArticleGender[];
  normalizeForAsr: AsrNormalization;
  /** Plausible transcript-chars-per-second band for synthesized clips (QA). */
  charsPerSecBand: { min: number; max: number };
  tokenize(text: string): string[];
  paradigm?: ParadigmSpec;
  /**
   * P4b: grammar concepts a language WITHOUT a verb paradigm teaches instead
   * (zh: measure words, aspect particles) — pedagogy concept ids
   * (`<lang>:concept:<slug>`) the course's concepts.json is expected to
   * author, each with the forms it is about.
   */
  grammarConcepts?: readonly GrammarConcept[];
  /** FTS5 tokenizer clause for the lexicon database, chosen by script. */
  ftsTokenizer: string;
  /** High-frequency function words the writing plausibility floor accepts (not lexicon headwords). */
  functionWords: readonly string[];
  /** Target-language name as the writing engine labels it in feedback. */
  targetLanguageName: string;
  /**
   * Language-specific course gates run by content:validate on every course
   * of the language except inherited basic packs (QC 2026-10-28: German
   * articles/plurals, dative chunks, verb-second practice).
   */
  courseErrors?(pack: import("../../../content/schema").PackSource): string[];
  /**
   * Plural / agreement endings the story resolver strips from nouns and
   * adjectives, tried in order (default: the Romance list in stories.ts).
   * Stem changes (umlaut plurals) are never guessed — tokenMap.
   */
  storyEndings?: readonly (readonly [RegExp, string])[];
  /** Stories: the words of a multi-word lexeme may be joined by hyphens (Portuguese "segunda-feira", "guarda-chuva"); default false. */
  storyHyphens?: boolean;
  /** Nouns are written with a capital letter (German): the letter chooses between a noun and another word of the same form. */
  capitalNouns?: boolean;
  /**
   * P5c: every written form of a one-word lexeme for reading the learner's own texts (scripts/lib/forms.ts), from its
   * morphology rows and authored lists. Default: the rows as they are.
   */
  writtenForms?(word: WrittenFormSource): string[];
  /** P5c: story function words that are forms of a verb in the lexicon ("was", "siamo"): a reader wants the verb. */
  verbFunctionWords?: readonly string[];
  /** P5c (ko): "stem | stem before a vowel | 아/어 form" of a predicate, or null (ko-stems.ts). */
  predicateStems?(lemma: string): string | null;
};

export type WrittenFormSource = {
  lemma: string;
  partOfSpeech: string;
  rows: { mot: string; infoVer: string }[];
  /** The stated rows of another verb: the base of a prefixed or reflexive one. */
  rowsOf(lemma: string): { mot: string; infoVer: string }[];
  /** The kana reading (ja). */
  kana?: string;
  /** The entry of the language's noun-plurals.json, in its own notation. */
  plural?: string;
  irregularVerb?: { past: string; participle: string };
};
