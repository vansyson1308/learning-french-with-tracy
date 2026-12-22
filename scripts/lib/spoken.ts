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

/**
 * Vietnamese words of the Portuguese course, as a Brazilian would write what they hear. A voice spells the letters
 * Portuguese lacks: "phở" was heard as "pega a letra um EDF" (U+1EDF) in run 51098032742.
 */
const VIETNAMESE_IN_PORTUGUESE: Record<string, string> = { phở: "fâ", Huế: "Huê", Tết: "Têt" };

/** The text a voice says. Every language but German and Portuguese is said as written. */
export function spokenText(lang: string, text: string): string {
  if (lang === "pt") return text.normalize("NFC").replace(/\p{L}+/gu, (w) => VIETNAMESE_IN_PORTUGUESE[w] ?? w);
  return text; // German joins with phase-5/de-spoken-numbers, with its clips
}

const VIETNAMESE_ONLY = /[\u1EA0-\u1EF9ăđơư]/iu;

/** Problems of a text for a voice that cannot read digits (Parler), or that spells the letters of Vietnamese (all but Vietnamese voices). */
export function unspeakable(voiceId: string, spoken: string): string | null {
  if (!voiceId.includes("vi_VN") && !voiceId.includes("-vi-") && VIETNAMESE_ONLY.test(spoken)) return `${voiceId} spells Vietnamese letters: "${spoken}" (scripts/lib/spoken.ts)`;
  return voiceId.startsWith("parler-") && /\d/.test(spoken) ? `${voiceId} cannot read digits: "${spoken}" (scripts/lib/spoken.ts)` : null;
}
