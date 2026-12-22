/**
 * Portuguese (Brazil) rules (P1b; P3d pt): Latin defaults + o/a/os/as article cue, plus what the pt-vi course
 * promises (content/pt/VARIETY.md):
 *  - spoken and written grading spell standalone digits 0–100 as Brazilian words ("8" = "oito", "21" = "vinte e um");
 *  - clock times read as spoken, with the feminine hour ("2:30", "2h30" → "duas e meia"; "22 horas" → "vinte e duas
 *    horas"; ":00" drops; "9h" → "9 horas"), and so do amounts ("R$ 5,50" → "5 reais e 50"; "R$ 1" → "um real");
 *  - the number words of Portugal are the same numbers for a speech answer (dezasseis, catorze);
 *  - a typed word of Portugal counts against a key that has the Brazilian word (alignAnswerToKey).
 * Dictation and conjugation stay on the strict form, which spells and rewrites nothing.
 */
import { articleTable, foldSpokenLatin, latinRules } from "./base";
import type { LanguageRules, NegationRules } from "./types";

const UNITS = ["zero", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove"];
const TEENS = ["dez", "onze", "doze", "treze", "quatorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove"];
const TENS = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];

/** Cardinal 0–100 in Brazilian spelling ("quatorze", "vinte e um", "cem"); masculine where the number has two forms. */
export function portugueseNumber(value: number): string {
  if (!Number.isInteger(value) || value < 0 || value > 100) throw new RangeError(`portugueseNumber: ${value} is outside 0–100`);
  if (value === 100) return "cem";
  if (value < 10) return UNITS[value];
  if (value < 20) return TEENS[value - 10];
  const unit = value % 10;
  const tens = TENS[Math.floor(value / 10)];
  return unit === 0 ? tens : `${tens} e ${UNITS[unit]}`;
}

/** Standalone digit tokens 0–100 become Portuguese words ("8" → "oito"); every other token is unchanged. */
export function spellPortugueseDigits(token: string): string {
  if (!/^\d{1,3}$/.test(token)) return token;
  const value = Number(token);
  return value > 100 ? token : portugueseNumber(value);
}

/** An hour, which is feminine: uma, duas, vinte e uma, vinte e duas; the others stay digits for the speller. */
function hourWord(hour: string): string {
  const h = Number(hour);
  return h % 10 === 1 && h !== 11 ? portugueseNumber(h).replace(/um$/, "uma") : h % 10 === 2 && h !== 12 ? portugueseNumber(h).replace(/dois$/, "duas") : `${h}`;
}

/** One clock time in spoken order. */
function clockTime(hour: string, minute: string): string {
  const m = Number(minute);
  if (m === 0) return hourWord(hour);
  return `${hourWord(hour)} e ${m === 30 ? "meia" : m}`;
}

function amount(reais: string, centavos: string | undefined): string {
  const whole = Number(reais) === 1 ? "um real" : `${reais} reais`;
  return centavos === undefined || centavos === "00" ? whole : `${whole} e ${Number(centavos)}`;
}

/** The recognizer's number formats, rewritten in spoken word order before folding. */
function spokenNumberFormats(text: string): string {
  return text
    .replace(/R\$\s*(\d{1,3})(?:,(\d{2}))?(?!\d)/g, (_, r: string, c: string | undefined) => amount(r, c))
    .replace(/\b(\d{1,3}),(\d{2})\s*(?:reais|real)\b/gi, (_, r: string, c: string) => amount(r, c))
    .replace(/\b([01]?\d|2[0-4])(?::|h\s?)([0-5]\d)(?!\d)(?:\s*h\b)?/g, (_, h: string, m: string) => clockTime(h, m))
    .replace(/\b([01]?\d|2[0-4])\s*(?:h|horas?)\b/gi, (_, h: string) => `${hourWord(h)} ${Number(h) === 1 ? "hora" : "horas"}`);
}

/** Portugal's spellings of three numbers; catorze is used in both countries. */
const NUMBER_SPELLINGS: Readonly<Record<string, string>> = { dezasseis: "dezesseis", dezassete: "dezessete", dezanove: "dezenove", catorze: "quatorze" };

function foldSpokenPortuguese(text: string): string {
  return foldSpokenLatin(spokenNumberFormats(text)).replace(/\b(?:dezasseis|dezassete|dezanove|catorze)\b/g, (w) => NUMBER_SPELLINGS[w]);
}

type Gender = "m" | "f";
/** Portugal's word, the Brazilian word the course teaches, and their genders where they differ. Lenient form: no accents. */
type PortugalPair = readonly [portugal: string, brazil: string, genders?: readonly [portugal: Gender, brazil: Gender]];

/** Words of one meaning in both countries (content/pt/VARIETY.md), so free writing may use them too. */
const PORTUGAL_WORDS: readonly PortugalPair[] = [
  ["autocarro", "onibus"],
  ["autocarros", "onibus"],
  ["comboio", "trem"],
  ["comboios", "trens"],
  ["telemovel", "celular"],
  ["telemoveis", "celulares"],
  ["pequeno-almoco", "cafe da manha"],
  ["pequeno almoco", "cafe da manha"],
  ["casa de banho", "banheiro", ["f", "m"]],
  ["casas de banho", "banheiros", ["f", "m"]],
  ["sumo", "suco"],
  ["sumos", "sucos"],
  ["frigorifico", "geladeira", ["m", "f"]],
  ["frigorificos", "geladeiras", ["m", "f"]],
  ["chavena", "xicara"],
  ["chavenas", "xicaras"],
  ["paragem", "ponto de onibus", ["f", "m"]],
  ["paragem de autocarro", "ponto de onibus", ["f", "m"]],
  ["paragens", "pontos de onibus", ["f", "m"]],
  ["talho", "acougue"],
  ["talhos", "acougues"],
  ["desporto", "esporte"],
  ["desportos", "esportes"],
  ["equipa", "equipe"],
  ["equipas", "equipes"],
  ["registo", "registro"],
  ["registos", "registros"],
  ["rececao", "recepcao"],
  ["vietname", "vietna"],
  ["dezasseis", "dezesseis"],
  ["dezassete", "dezessete"],
  ["dezanove", "dezenove"],
  ["catorze", "quatorze"],
];
/**
 * Words with another meaning in Brazil too: "gelado" (ice-cold), "bilhete" (a metro ticket), "renda" (income), "rapariga" (offensive in much of
 * Brazil). They count only as a typed answer to a key with the Brazilian word.
 */
const PORTUGAL_TYPED_ONLY: readonly PortugalPair[] = [
  ["gelado", "sorvete"],
  ["gelados", "sorvetes"],
  ["bilhete", "passagem", ["m", "f"]],
  ["bilhetes", "passagens", ["m", "f"]],
  ["ementa", "cardapio", ["f", "m"]],
  ["empregado de mesa", "garcom"],
  ["empregado", "garcom"],
  ["renda", "aluguel", ["f", "m"]],
  ["rapariga", "moca"],
  ["raparigas", "mocas"],
];

const longestFirst = (pairs: readonly PortugalPair[]) => [...pairs].sort((a, b) => b[0].length - a[0].length);
const TYPED = longestFirst([...PORTUGAL_WORDS, ...PORTUGAL_TYPED_ONLY]);
const WRITTEN = longestFirst(PORTUGAL_WORDS);

/** [Portugal, Brazil] of every pair, for the tests. */
export const portuguesePortugalWords = (): [string, string][] => TYPED.map(([portugal, brazil]) => [portugal, brazil]);

/** Determiners and joined prepositions, masculine to feminine, in the lenient form ("a" is also à: see alignWith). */
const MASCULINE_TO_FEMININE: Readonly<Record<string, string>> = {
  o: "a", os: "as", um: "uma", do: "da", dos: "das", no: "na", nos: "nas", num: "numa", pelo: "pela", pelos: "pelas",
  meu: "minha", meus: "minhas", seu: "sua", seus: "suas", nosso: "nossa", este: "esta", esse: "essa", aquele: "aquela", outro: "outra", dois: "duas",
};
const FEMININE_TO_MASCULINE: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(MASCULINE_TO_FEMININE).map(([m, f]) => [f, m]));

const hasWord = (text: string, word: string) => ` ${text} `.includes(` ${word} `);

/** `answer` with Portugal's words rewritten to the Brazilian words the key has; both in the lenient form. */
function alignWith(pairs: readonly PortugalPair[], answer: string, key: string): string {
  return pairs.reduce((text, [portugal, brazil, genders]) => {
    if (!hasWord(key, brazil) || !hasWord(text, portugal)) return text;
    return text.replace(new RegExp(`(^| )(?:([a-z]+) )?${portugal}(?= |$)`, "g"), (whole, space: string, before: string | undefined) => {
      if (before === undefined) return `${space}${brazil}`;
      if (genders === undefined) return `${space}${before} ${brazil}`;
      const [own, other] = genders[0] === "f" ? [FEMININE_TO_MASCULINE, MASCULINE_TO_FEMININE] : [MASCULINE_TO_FEMININE, FEMININE_TO_MASCULINE];
      // The article of the wrong gender ("o casa de banho") is a mistake in both countries: the answer stays as it is.
      if (other[before] !== undefined || (genders[0] === "f" && before === "ao")) return whole;
      if (before === "a" && hasWord(key, `ao ${brazil}`)) return `${space}ao ${brazil}`;
      if (before === "ao") return `${space}a ${brazil}`;
      return `${space}${own[before] ?? before} ${brazil}`;
    });
  }, answer);
}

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

/** A word as it stands inside a sentence and at its start. */
const bothCases = (words: string): string[] => words.split(" ").flatMap((w) => [w, `${w[0].toUpperCase()}${w.slice(1)}`]);

/**
 * languages/other-person.ts: "Meu irmão mora em Huế" is not about the speaker. The part opens with a person and a
 * third-person verb and runs to the end of the sentence or to a first-person verb or "eu"; a person who only goes
 * along ("Moro com meu irmão em Huế") has no such verb. Professions are left out: "sou professora" is the speaker.
 */
const OTHER_PERSON: LanguageRules["otherPerson"] = {
  possessives: bothCases("meu minha meus minhas nosso nossa nossos nossas"),
  people: bothCases(
    "pai mãe pais irmão irmã irmãos irmãs filho filha filhos filhas avô avó avós marido esposa mulher namorado namorada tio tia primo prima " +
      "amigo amiga amigos amigas colega colegas vizinho vizinha chefe família ele ela eles elas"
  ),
  attributes: ["também", "não"],
  topics: (
    "é são está estão tem têm mora moram vive vivem trabalha trabalham estuda estudam fala falam gosta gostam quer querem vai vão faz fazem " +
    "come comem bebe bebem joga jogam veio vieram nasceu chega chegam"
  ).split(" ").concat("se chama", "se chamam"),
  subjects: ["que"],
  returns: ["eu", "sou", "estou", "tenho", "moro", "vivo", "falo", "gosto", "quero", "vou", "faço"],
  clauseEnd: ",",
  copula: "é|são",
  addressing: "[Vv]ocê|[Ss]enhora?",
};

export const pt: LanguageRules = latinRules(
  { code: "pt", ttsLocale: "pt-BR", recognitionLocale: "pt-BR" },
  {
    ...articleTable(["o", "a", "os", "as"]),
    negation: NEGATION,
    numberToWords: portugueseNumber,
    spellDigits: spellPortugueseDigits,
    foldSpoken: foldSpokenPortuguese,
    alignAnswerToKey: (answer, key) => alignWith(TYPED, answer, key),
    alignWrittenToKey: (answer, key) => alignWith(WRITTEN, answer, key),
    yesNo: { yes: ["sim"], no: ["não"] },
    otherPerson: OTHER_PERSON,
    grammarLabels: {
      persons: { "pre:1s": "eu", "pre:2s": "tu", "pre:3s": "você, ele, ela", "pre:1p": "nós", "pre:3p": "vocês, eles, elas" },
      presentTense: "presente",
      articleGenders: { o: "masculine", os: "masculine", um: "masculine", a: "feminine", as: "feminine", uma: "feminine" },
    },
  }
);
