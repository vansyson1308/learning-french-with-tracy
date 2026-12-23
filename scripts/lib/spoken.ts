/**
 * What a voice is given to say, where that differs from what the learner sees.
 *
 * The German Parler voices cannot read digits: in run 41364808723 all 35 German
 * clips with a number came out as made-up words ("im 3. Stock" was heard as
 * "im The Main Deint Stock", "der ICE" as "der Issen"). Numbers are therefore written as words before
 * synthesis. The text on the screen stays as it is.
 *
 * The asset key hashes the spoken text, so only the clips this file changes get
 * a new key. A text that still holds a digit afterwards stops the plan.
 */

const UNITS = ["null", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf", "dreizehn", "vierzehn", "fünfzehn", "sechzehn", "siebzehn", "achtzehn", "neunzehn"];
const TENS = ["", "", "zwanzig", "dreißig", "vierzig", "fünfzig", "sechzig", "siebzig", "achtzig", "neunzig"];

/** 0 to 999,999. `bare`: "ein" instead of "eins", as before a noun or inside a number. */
export function germanNumber(n: number, bare = false): string {
  if (!Number.isInteger(n) || n < 0 || n > 999_999) throw new Error(`no German number word for ${n}`);
  if (n === 1) return bare ? "ein" : "eins";
  if (n < 20) return UNITS[n]!;
  if (n < 100) return `${n % 10 === 0 ? "" : `${germanNumber(n % 10, true)}und`}${TENS[Math.floor(n / 10)]}`;
  const [size, word] = n < 1000 ? [100, "hundert"] : [1000, "tausend"];
  return `${germanNumber(Math.floor(n / size), true)}${word}${n % size === 0 ? "" : germanNumber(n % size)}`;
}

/** The stem of an ordinal: "dritt", "zwanzigst". The ending follows the case. */
function germanOrdinal(n: number): string {
  const irregular: Record<number, string> = { 1: "erst", 3: "dritt", 7: "siebt", 8: "acht" };
  return irregular[n] ?? `${germanNumber(n)}${n < 20 ? "t" : "st"}`;
}

const DATIVE = "im|am|vom|zum|beim|dem|den";
const NOMINATIVE = "der|die|das";

/**
 * Words the German voice says wrong as they are written, and a spelling it says right. Tried on 2026-12-22 with the
 * pinned model, three to six takes each, judged by the recogniser: as written 1 of 31 right ("Computer" was heard as
 * "Kredit", "Vietnam" as "Bernau"), respelled 32 of 33.
 */
const GERMAN_SOUNDS: readonly [RegExp, string][] = [
  [/Computer/gu, "Kompjuter"],
  [/Internet/gu, "Internett"],
  [/Vietnam/gu, "Vi-etnam"],
  [/Fußball/gu, "Fuhsball"],
  [/Chef/gu, "Scheff"],
];

/** The same for a word that is a clip by itself. */
const GERMAN_SINGLE_WORDS: Record<string, string> = { für: "führ", gegen: "gegen.", allein: "allein.", durch: "durch.", holen: "hohlen" };

function spokenGerman(text: string): string {
  if (text in GERMAN_SINGLE_WORDS) return GERMAN_SINGLE_WORDS[text]!;
  return GERMAN_SOUNDS.reduce((s, [word, sound]) => s.replace(word, sound), text)
    // Quotation marks came out as made-up words in 8 of 11 clips of run 51149953631: „Drucken“ was heard as "Thurundurins Papris".
    .replace(/[„“”"]/gu, "")
    .replace(/(?<!\p{L})ICE(?!\p{L})/gu, "Ih Zeh Eh")
    .replace(/(\d{1,2})[.:](\d{2}) Uhr/gu, (_, h, m) => `${germanNumber(Number(h), true)} Uhr${Number(m) === 0 ? "" : ` ${germanNumber(Number(m))}`}`)
    // An ordinal needs its article, which also tells the ending. "Das ist die 5. Und deiner?" would go wrong; no text has it.
    .replace(new RegExp(`(?<!\\p{L})(${DATIVE}|${NOMINATIVE}) (\\d{1,3})\\. (?=\\p{Lu})`, "giu"), (_, article: string, n) => `${article} ${germanOrdinal(Number(n))}${new RegExp(`^(${DATIVE})$`, "i").test(article) ? "en" : "e"} `)
    // A year is read in hundreds: neunzehnhundertneunzig.
    .replace(/(?<![\d.,])1([1-9])(\d{2})(?![\d.,]?\d)/gu, (_, h, rest) => `${germanNumber(10 + Number(h))}hundert${Number(rest) === 0 ? "" : germanNumber(Number(rest))}`)
    .replace(/(?<![\d.,])(\d{1,6})(?![\d.,]?\d)( Uhr| Euro)?/gu, (_, n, noun?: string) => `${germanNumber(Number(n), noun !== undefined)}${noun ?? ""}`);
}

/**
 * Vietnamese words of the Portuguese course, as a Brazilian would write what they hear. A voice spells the letters
 * Portuguese lacks: "phở" was heard as "pega a letra um EDF" (U+1EDF) in run 51098032742.
 */
const VIETNAMESE_IN_PORTUGUESE: Record<string, string> = { phở: "fâ", Huế: "Huê", Tết: "Têt" };

/** The text a voice says. Every language but German and Portuguese is said as written. */
export function spokenText(lang: string, text: string): string {
  if (lang === "pt") return text.normalize("NFC").replace(/\p{L}+/gu, (w) => VIETNAMESE_IN_PORTUGUESE[w] ?? w);
  return lang === "de" ? spokenGerman(text) : text;
}

const VIETNAMESE_ONLY = /[\u1EA0-\u1EF9ăđơư]/iu;

/** Problems of a text for a voice that cannot read digits (Parler), or that spells the letters of Vietnamese (all but Vietnamese voices). */
export function unspeakable(voiceId: string, spoken: string): string | null {
  if (!voiceId.includes("vi_VN") && !voiceId.includes("-vi-") && VIETNAMESE_ONLY.test(spoken)) return `${voiceId} spells Vietnamese letters: "${spoken}" (scripts/lib/spoken.ts)`;
  return voiceId.startsWith("parler-") && /\d/.test(spoken) ? `${voiceId} cannot read digits: "${spoken}" (scripts/lib/spoken.ts)` : null;
}
