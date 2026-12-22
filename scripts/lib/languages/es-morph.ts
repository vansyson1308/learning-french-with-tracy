/**
 * P5c: the plural and feminine forms of Spanish nouns and adjectives, for reading the learner's own texts. The spelling
 * rules are regular: -s after a vowel, -es after a consonant, -ces for -z, and the written accent goes or comes so that
 * the stress stays (autobús → autobuses, joven → jóvenes). Forms no rule gives are listed.
 */
const PLAIN: Record<string, string> = { á: "a", é: "e", í: "i", ó: "o", ú: "u" };
const ACUTE: Record<string, string> = { a: "á", e: "é", i: "í", o: "ó", u: "ú" };

const LISTED: Record<string, string[]> = {
  bueno: ["buen"],
  malo: ["mal"],
  grande: ["gran"],
  primero: ["primer"],
  tercero: ["tercer"],
  mucho: ["mucha", "muchos", "muchas"],
  cuánto: ["cuánta", "cuántos", "cuántas"],
  zapatos: ["zapato"],
  hermanos: ["hermano"],
  profesor: ["profesora", "profesoras"],
  doctor: ["doctora", "doctoras"],
  director: ["directora", "directoras"],
  capitán: ["capitana", "capitanas"],
  juez: ["jueza", "juezas"],
};

export function spanishPlural(word: string): string | null {
  // An accented i or u beside another vowel marks two syllables, not the stress of the last one: país → países.
  const accentGoes = word.replace(/(?<![aeo])([áéíóú])(?=[ns]$)/, (v) => PLAIN[v]!);
  if (/[aeiouáéóú]$/.test(word)) return `${word}s`;
  if (/z$/.test(word)) return `${word.slice(0, -1)}ces`;
  if (accentGoes !== word) return `${accentGoes}es`;
  const syllables = word.match(/[aeiouáéíóú]+/g)?.length ?? 0;
  // lunes, viernes, cumpleaños: the same in the plural.
  if (/s$/.test(word) && syllables > 1 && !/í[s]$/.test(word)) return null;
  if (/n$/.test(word) && syllables > 1 && !/[áéíóú]/.test(word)) {
    const at = [...word.matchAll(/[aeiou](?=[^aeiou]+[aeiou][^aeiou]*$)/g)].pop()?.index;
    return at === undefined ? `${word}es` : `${word.slice(0, at)}${ACUTE[word[at]!]!}${word.slice(at + 1)}es`;
  }
  return /[lrdnsyj]$/.test(word) ? `${word}es` : null;
}

/** Comparatives have no feminine: mejor, mayor, superior. */
const NO_FEMININE = /(?:ior|^mejor|^peor|^mayor|^menor)$/;

export function spanishForms(lemma: string, partOfSpeech: string): string[] {
  const word = lemma.toLowerCase();
  const out = [...(LISTED[word] ?? [])];
  // Pronouns joined to the infinitive: buscarlo, levantarse.
  if (partOfSpeech === "verb" && /[aeií]r$/.test(word)) out.push(...["me", "te", "se", "lo", "la", "le", "nos", "los", "las", "les"].map((p) => word + p));
  if (partOfSpeech !== "noun" && partOfSpeech !== "adjective") return out;
  const plural = spanishPlural(word);
  if (plural !== null) out.push(plural);
  if (partOfSpeech === "adjective") {
    const stem = /o$/.test(word) ? word.slice(0, -1) : /(?:or|és|ón|án|ín|español)$/.test(word) && !NO_FEMININE.test(word) ? word.replace(/[áéíó](?=[ns]$)/, (v) => PLAIN[v]!) : null;
    if (stem !== null) out.push(`${stem}a`, `${stem}as`);
  }
  return out;
}
