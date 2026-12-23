/**
 * Portuguese (Brazil) rules (P1b; P3d pt): Latin defaults + o/a/os/as article cue, plus what the pt-vi course
 * promises (content/pt/VARIETY.md):
 *  - spoken and written grading spell standalone digits 0–100 as Brazilian words ("8" = "oito", "21" = "vinte e um");
 *  - clock times read as spoken, with the feminine hour ("2:30", "2h30" → "duas e meia"; "22 horas" → "vinte e duas
 *    horas"; ":00" drops; "9h" → "9 horas"), and so do amounts ("R$ 5,50" → "5 reais e 50"; "R$ 1" → "um real");
 *  - the number words of Portugal are the same numbers for a speech answer (dezasseis, catorze);
 *  - a typed word of Portugal counts against a key that has the Brazilian word, and a figure in a typed sentence against
 *    the number word of the key (alignAnswerToKey);
 *  - the short forms of speech are the full words (tô = estou, pra = para, num = em um);
 *  - "1 kg" is read as "1 quilo" in a transcript.
 * Dictation and conjugation stay on the strict form, which spells and rewrites nothing.
 */
import { articleTable, foldSpokenLatin, latinRules, normalizeLenientLatin } from "./base";
import REPAIR_PHRASES from "./repair-phrases.json";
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

const WEEKDAY = ["", "", "segunda", "terça", "quarta", "quinta", "sexta"];

/** The recognizer's number formats, rewritten in spoken word order before folding. */
function spokenNumberFormats(text: string): string {
  return text
    .replace(/R\$\s*(\d{1,3})(?:,(\d{2}))?(?!\d)/gi, (_, r: string, c: string | undefined) => amount(r, c))
    .replace(/\b(\d{1,3}),(\d{2})\s*(?:reais|real)\b/gi, (_, r: string, c: string) => amount(r, c))
    .replace(/\b([2-6])ª(?:\s*-?\s*feira)?(?![\p{L}\d])/giu, (_, n: string) => `${WEEKDAY[Number(n)]} feira`)
    .replace(/\b([01]?\d|2[0-4])(?::|h\s?)([0-5]\d)(?!\d)(?:\s*(?:h|min)\b)?/g, (_, h: string, m: string) => clockTime(h, m))
    .replace(/\b([01]?\d|2[0-4])\s*(?:h|horas?)\b/gi, (_, h: string) => `${hourWord(h)} ${Number(h) === 1 ? "hora" : "horas"}`)
    .replace(/\b0,5\s*(?:kg|quilos?)\b/gi, "meio quilo")
    .replace(/\b(\d+|uma?|meio|dois)\s*kg\b/gi, (_, n: string) => `${n} ${/^(?:1|uma?|meio)$/i.test(n) ? "quilo" : "quilos"}`)
    .replace(/\b(\d+)\s*g\b/g, "$1 gramas");
}

/**
 * What a Brazilian says and types for the full word (tô = estou, pra = para, num = em um), with or without the accent; the
 * learner's text and the key are both rewritten. "tão" is "so" and counts as "estão" only before a gerund or a place.
 */
const SHORT_FORMS: Readonly<Record<string, string>> = {
  tô: "estou", to: "estou", tou: "estou", tá: "está", ta: "está", tamos: "estamos", tamo: "estamos",
  pra: "para", pras: "para as", pro: "para o", pros: "para os", num: "em um", numa: "em uma", dum: "de um", duma: "de uma",
  cê: "você", ce: "você", vc: "você", cês: "vocês", ces: "vocês", vcs: "vocês",
};
const isGerundOrPlace = (word: string | undefined) => word !== undefined && (/ndo$/.test(word) || ["em", "no", "na", "nos", "nas", "aqui"].includes(word));

/** The short forms of a folded text written out; `accents` false for the lenient form. */
function writeOut(folded: string, accents: boolean): string {
  const plain = (word: string) => (accents ? word : word.normalize("NFD").replace(/[\u0300-\u036f]/g, ""));
  return folded
    .replace(accents ? /(?<![^ ])d água(?![^ ])/g : /(?<![^ ])dagua(?![^ ])/g, `de ${plain("água")}`)
    .split(" ")
    .map((word, i, all) => {
      if (word === plain("tão") && isGerundOrPlace(all[i + 1])) return plain("estão");
      return Object.hasOwn(SHORT_FORMS, word) ? plain(SHORT_FORMS[word]!) : word;
    })
    .join(" ");
}

/** The lenient typed form: short forms written out, R$ 30,00 as R$ 30, and 10:00 or 10h00 as 10h (figuresToWords reads it against the key). */
function normalizeLenientPortuguese(text: string): string {
  const times = text
    .replace(/(\d),00(?!\d)/g, "$1")
    .replace(/\b([01]?\d|2[0-4])(?::|h\s?)([0-5]\d)(?!\d)(?:\s*h\b)?/gi, (_, h: string, m: string) => (m === "00" ? `${Number(h)}h` : `${Number(h)}h e ${Number(m)}`))
    .replace(/\b(\d{1,2}) h\b/gi, "$1h");
  return writeOut(normalizeLenientLatin(times), false);
}

/** Portugal's spellings of three numbers; catorze is used in both countries. */
const NUMBER_SPELLINGS: Readonly<Record<string, string>> = { dezasseis: "dezesseis", dezassete: "dezessete", dezanove: "dezenove", catorze: "quatorze" };

function foldSpokenPortuguese(text: string): string {
  return writeOut(foldSpokenLatin(spokenNumberFormats(text)), true).replace(/\b(?:dezasseis|dezassete|dezanove|catorze)\b/g, (w) => NUMBER_SPELLINGS[w]);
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
  o: "a", os: "as", um: "uma", do: "da", dos: "das", no: "na", nos: "nas", pelo: "pela", pelos: "pelas",
  meu: "minha", meus: "minhas", seu: "sua", seus: "suas", nosso: "nossa", este: "esta", esse: "essa", aquele: "aquela", outro: "outra", dois: "duas",
};
const FEMININE_TO_MASCULINE: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(MASCULINE_TO_FEMININE).map(([m, f]) => [f, m]));

const hasWord = (text: string, word: string) => ` ${text} `.includes(` ${word} `);

const NUMBER_WORD = new Set([...UNITS, "uma", "duas", ...TEENS, ...TENS, "cem", "e"].filter(Boolean).map((w) => w.normalize("NFD").replace(/[\u0300-\u036f]/g, "")));

/**
 * Figures in a typed sentence as the words of the key ("1 maçã" = "uma maçã", "R$ 10" = "dez reais"). A key that is only a
 * number asks for the word, so its figures stay. Lenient form (no accents), like alignWith.
 */
function figuresToWords(answer: string, key: string): string {
  if (!/\d/.test(answer) || /\d/.test(key) || key.split(" ").every((w) => NUMBER_WORD.has(w))) return answer;
  return answer
    .replace(/r\$ ?(\d{1,3})(?!\d)/g, (_, n: string) => (Number(n) === 1 ? "1 real" : `${n} reais`))
    .replace(/(?<![^ ])(\d{1,2})h e 30(?![^ ])/g, hasWord(key, "meia") ? "$1 e meia" : "$1 e 30")
    .replace(/(?<![^ ])(\d{1,2})h(?= e \d)/g, "$1")
    .replace(/(?<![^ ])(\d{1,2})h(?![^ ])/g, hasWord(key, "horas") ? "$1 horas" : "$1")
    .replace(/(?<![^ ])(\d{1,3})(?![^ ])/g, (digits: string) => {
      if (Number(digits) > 100) return digits;
      const word = portugueseNumber(Number(digits)).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      const feminine = word.replace(/um$/, "uma").replace(/dois$/, "duas");
      return hasWord(key, word) || !hasWord(key, feminine) ? word : feminine;
    });
}

/** "Por favor" opens or closes a request with the same meaning, so the answer has it where the key has it. Lenient form. */
function politeLikeKey(answer: string, key: string): string {
  if (key.endsWith(" por favor") && answer.startsWith("por favor ")) return `${answer.slice("por favor ".length)} por favor`;
  if (key.startsWith("por favor ") && answer.endsWith(" por favor")) return `por favor ${answer.slice(0, -" por favor".length)}`;
  return answer;
}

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
 * problema", "não faz mal" and "não há de quê" negate nothing. A transcript has no comma, so a second verb, a question
 * word, só or a polite word begins a clause too ("não entendi pode repetir", "não é sexta é quinta"), except right after
 * não, a pronoun, que or a word that makes a noun of it (ao trabalho).
 */
const NEGATION: NegationRules = {
  unit: "word",
  before: { negators: ["não", "nunca"], reach: "clause" },
  idioms: ["não há problema", "não tem problema", "não faz mal", "não há de quê", "não tem de quê"],
  clauseBreaks: ["mas", "porém", "porque", "e", "ou", "quando", "se"],
  clauseStarts: {
    words: (
      "é são sou somos era foi está estão estou estamos tá tô tenho tem temos têm quero quer queria posso pode poderia podia vou vai vamos moro mora vivo " +
      "trabalho estudo falo gosto adoro prefiro preciso custa custam fica uso vim venho nasci onde qual quanto só por desculpe desculpa obrigado obrigada tchau então repete repita"
    ).split(" "),
    notAfter: "não nunca nem me te se nos lhe que o a um uma ao do no meu seu de com em mais pra para outro por".split(" "),
  },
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

const AGREEMENT: LanguageRules["agreement"] = {
  words: ["sim", "claro", "tá", "ok", "tudo bem", "está bem", "tá bom", "com certeza", "combinado", "legal", "quero", "gostaria", "adoraria", "boa ideia", "obrigado", "obrigada"],
  but: ["mas", "só que"],
  around: ["desculpa", "desculpe", "sinto muito", "infelizmente"],
  days: ["amanhã", "hoje", "nesse dia", "agora"],
  refusals: ["não posso", "não posso ir", "não vou poder", "não vou poder ir", "não quero", "não quero ir", "não vou", "não dá", "não vai dar", "não tenho tempo", "não estou livre", "não consigo", "não é possível", "é impossível", "impossível", "não vou conseguir", "que não", "que não posso", "que não quero"],
  excuses: ["trabalho", "vou trabalhar", "tenho que trabalhar", "preciso trabalhar", "estou ocupado", "estou ocupada", "já tenho compromisso", "tenho um compromisso", "estou doente", "já tenho planos", "tenho outro compromisso", "já comi", "não", "tenho que ir embora", "preciso ir embora", "vou embora", "não posso beber", "não posso tomar", "não estou com vontade"],
};

export const pt: LanguageRules = latinRules(
  { code: "pt", ttsLocale: "pt-BR", recognitionLocale: "pt-BR" },
  {
    ...articleTable(["o", "a", "os", "as"]),
    negation: NEGATION,
    agreement: AGREEMENT,
    numberToWords: portugueseNumber,
    spellDigits: spellPortugueseDigits,
    foldSpoken: foldSpokenPortuguese,
    normalizeLenient: normalizeLenientPortuguese,
    alignAnswerToKey: (answer, key) => alignWith(TYPED, figuresToWords(politeLikeKey(answer, key), key), key),
    alignWrittenToKey: (answer, key) => alignWith(WRITTEN, answer, key),
    repair: REPAIR_PHRASES.pt,
    yesNo: { yes: ["sim"], no: ["não"] },
    otherPerson: OTHER_PERSON,
    beforeNoun: { clear: ["um", "uma", "uns", "umas", "ao", "à", "aos", "às", "do", "da", "dos", "das", "no", "na", "nos", "nas", "pelo", "pela"], unclear: ["o", "a", "os", "as"] },
    grammarLabels: {
      persons: { "pre:1s": "eu", "pre:2s": "tu", "pre:3s": "você, ele, ela", "pre:1p": "nós", "pre:3p": "vocês, eles, elas" },
      presentTense: "presente",
      articleGenders: { o: "masculine", os: "masculine", um: "masculine", a: "feminine", as: "feminine", uma: "feminine" },
    },
  }
);
