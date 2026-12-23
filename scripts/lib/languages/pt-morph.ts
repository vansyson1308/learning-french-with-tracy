/**
 * P5c: Portuguese forms the regular story endings do not reach, for reading the learner's own texts: words in -l, the
 * feminine of people in -or, a few listed adjectives, and the infinitive before a joined pronoun (comprá-lo, fazê-lo).
 */
const LISTED: Record<string, string[]> = {
  bom: ["boa", "bons", "boas"],
  mau: ["má", "maus", "más"],
  europeu: ["europeia", "europeus", "europeias"],
  mão: ["mãos"],
  // Written as they are said in Brazil.
  para: ["pra", "pro"],
  estar: ["tô", "tá", "tava"],
};
const PEOPLE_IN_OR = /(?:d|t|ss|nh)or$/;
/** Things, and people whose feminine is an entry of its own. */
const NO_FEMININE = /^(?:professor|senhor|elevador|cobertor|computador|carregador|retrovisor|motor|setor|valor|liquidificador|ventilador|despertador)$/;

export function portuguesePluralInL(word: string): string | null {
  const stem = word.slice(0, -2);
  // The accent is written when another syllable has the stress: fácil → fáceis, but gentil → gentis.
  const stressedEarlier = /[áéíóúâêô]/.test(stem);
  if (/al$/.test(word)) return `${stem}ais`;
  if (/el$/.test(word)) return `${stem}${stressedEarlier ? "eis" : "éis"}`;
  if (/il$/.test(word)) return `${stem}${stressedEarlier ? "eis" : "is"}`;
  if (/ol$/.test(word)) return `${stem}óis`;
  return /ul$/.test(word) ? `${stem}uis` : null;
}

export function portugueseForms(lemma: string, partOfSpeech: string): string[] {
  const word = lemma.toLowerCase();
  const out = [...(LISTED[word] ?? [])];
  // Only -lo, -la, -los, -las drop the r; the hyphen parts the text into two words.
  if (partOfSpeech === "verb") {
    if (/ar$/.test(word)) out.push(`${word.slice(0, -2)}á`);
    // "Bebê" is the baby: beber keeps only its other forms.
    if (/er$/.test(word) && word !== "beber") out.push(`${word.slice(0, -2)}ê`);
  }
  if (partOfSpeech !== "noun" && partOfSpeech !== "adjective") return out;
  const plural = portuguesePluralInL(word);
  if (plural !== null) out.push(plural);
  if (partOfSpeech === "noun" && PEOPLE_IN_OR.test(word) && !NO_FEMININE.test(word)) out.push(`${word}a`, `${word}as`);
  return out;
}
