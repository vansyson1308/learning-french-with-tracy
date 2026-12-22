/** Portuguese (Brazil) rules (P1b): Latin defaults + o/a/os/as article cue. */
import { articleTable, latinRules } from "./base";
import type { LanguageRules, NegationRules } from "./types";

/**
 * QC 2026-11-05 §1.2: "não" (and nunca) stands before the verb and negates the rest of its clause ("não quero café").
 * A comma or a conjunction (mas, porém, porque, e, ou, quando, se) ends the clause; "não tem problema", "não há
 * problema", "não faz mal" and "não há de quê" negate nothing.
 */
const NEGATION: NegationRules = {
  unit: "word",
  before: { negators: ["não", "nunca"], reach: "clause" },
  idioms: ["não há problema", "não tem problema", "não faz mal", "não há de quê", "não tem de quê"],
  clauseBreaks: ["mas", "porém", "porque", "e", "ou", "quando", "se"],
};

const AGREEMENT: LanguageRules["agreement"] = {
  words: ["sim", "claro", "tá", "ok", "tudo bem", "está bem", "tá bom", "com certeza", "combinado", "legal", "quero", "obrigado", "obrigada"],
  but: ["mas", "só que"],
  around: ["desculpa", "desculpe", "sinto muito", "infelizmente"],
  days: ["amanhã", "hoje", "nesse dia"],
  refusals: ["não posso", "não posso ir", "não vou poder", "não vou poder ir", "não quero", "não quero ir", "não vou", "não dá", "não vai dar", "não tenho tempo", "não estou livre", "não consigo", "não é possível", "é impossível", "impossível", "não vou conseguir"],
  excuses: ["trabalho", "vou trabalhar", "tenho que trabalhar", "preciso trabalhar", "estou ocupado", "estou ocupada", "já tenho compromisso", "tenho um compromisso", "estou doente", "já tenho planos", "tenho outro compromisso", "já comi"],
};

export const pt: LanguageRules = latinRules(
  { code: "pt", ttsLocale: "pt-BR", recognitionLocale: "pt-BR" },
  { ...articleTable(["o", "a", "os", "as"]), agreement: AGREEMENT, negation: NEGATION, beforeNoun: { clear: ["um", "uma", "uns", "umas", "ao", "à", "aos", "às", "do", "da", "dos", "das", "no", "na", "nos", "nas", "pelo", "pela"], unclear: ["o", "a", "os", "as"] } }
);
