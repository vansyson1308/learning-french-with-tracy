/** P5c: the compiled written forms of a language's words (src/content/forms/<lang>.json, scripts/lib/forms.ts). */
export type LanguageForms = {
  version: 1;
  language: string;
  /** Small words that are no entry of the lexicon (articles, clitics, particles): never counted, never a card. */
  functionWords: string[];
  /** Lexeme id → its other written forms, lower case, separated by spaces. */
  forms: Record<string, string>;
  /** Plural and agreement endings to take off a noun or adjective: [regular expression, replacement]. */
  endings?: [string, string][];
  /** Korean: lexeme id → "stem before a consonant | stem before a vowel | 아/어 form". */
  stems?: Record<string, string>;
};
