/**
 * P5g session A: shared shapes of the human-speech source pipeline (scripts/ear-source.ts, dispatched by
 * .github/workflows/human-speech-source.yml). The modules beside this file are pure; everything that touches a corpus,
 * ffmpeg or a recogniser is in scripts/ear-source.ts.
 */

export type Sex = "f" | "m";

/** One recorded sentence. `speaker` is our own running label, never the corpus's id; `member` stays on the runner. */
export type Utterance = {
  id: string;
  speaker: string;
  sex: Sex;
  /** What was read, as the corpus transcribes it (Chinese: hanzi only, one unit per syllable below). */
  text: string;
  /** Chinese: the units of the sentence with the pinyin the corpus heard ("ke2"); an erhua unit has two hanzi. */
  units?: { text: string; pinyin: string }[];
  /** Chinese: the corpus's accent label. */
  accent?: string;
  /** The corpus gives an age group that reaches below 18 (AISHELL-3 group B, 14 to 25): used only when adults are not enough. */
  mayBeMinor?: boolean;
};

/** The same word with ONLY the contrasting sound changed, in the spelling of the language (Chinese: numbered pinyin). */
export type Swap = { category: string; word: string };

export type ContrastId = "ko.laryngeal" | "ko.s-ss" | "ko.eo-o" | "zh.tone-2-3" | "zh.tone-1-4" | "zh.retroflex-dental" | "en.ih-ee" | "en.th-t" | "en.ae-e" | "en.final-voicing";

/** A place in a sentence where a word that carries one side of a contrast is said as it is written. */
export type Candidate = {
  /** `<contrast>|<utterance>|<from>`: unique and stable. */
  id: string;
  contrast: ContrastId;
  category: string;
  utterance: string;
  speaker: string;
  sex: Sex;
  /** The written word that is cut. */
  word: string;
  /** Chinese: the word's pinyin as said. */
  said?: string;
  /** Span of the word in the sentence's units (Korean, Chinese: syllables without spaces; English: words). */
  from: number;
  to: number;
  /** Which unit of the word carries the contrast (0 = the first). */
  at: number;
  /** The word with the sound of each other category (English: only words that exist). */
  swaps: readonly Swap[];
  /** Said as written only after a pause; the pause is measured in the recording, a candidate without one is dropped. */
  needsPause: boolean;
};

export type ContrastSpec = { id: ContrastId; lang: string; categories: readonly string[]; note: string };

export const CONTRASTS: readonly ContrastSpec[] = [
  { id: "ko.laryngeal", lang: "ko", categories: ["plain", "tense", "aspirated"], note: "ㄱㄷㅂㅈ / ㄲㄸㅃㅉ / ㅋㅌㅍㅊ at the start of a word, after silence or at the sentence start" },
  { id: "ko.s-ss", lang: "ko", categories: ["s", "ss"], note: "ㅅ / ㅆ at the start of a word" },
  { id: "ko.eo-o", lang: "ko", categories: ["eo", "o"], note: "ㅓ / ㅗ in the first syllable of a word" },
  { id: "zh.tone-2-3", lang: "zh", categories: ["tone2", "tone3"], note: "second / third tone inside a two-syllable word, no sandhi" },
  { id: "zh.tone-1-4", lang: "zh", categories: ["tone1", "tone4"], note: "first / fourth tone inside a two-syllable word" },
  { id: "zh.retroflex-dental", lang: "zh", categories: ["retroflex", "dental"], note: "zh ch sh / z c s at the start of a syllable of a two-syllable word, speakers labelled north only" },
  { id: "en.ih-ee", lang: "en", categories: ["ih", "ee"], note: "/ɪ/ / /iː/ (ship, sheep)" },
  { id: "en.th-t", lang: "en", categories: ["th", "t"], note: "/θ/ / /t/ at the start of a word" },
  { id: "en.ae-e", lang: "en", categories: ["ae", "e"], note: "/æ/ / /ɛ/" },
  { id: "en.final-voicing", lang: "en", categories: ["voiced", "voiceless"], note: "final /d z g v b/ / /t s k f p/" },
];

export const contrastsOf = (lang: string): readonly ContrastSpec[] => CONTRASTS.filter((c) => c.lang === lang);
export function contrastSpec(id: ContrastId): ContrastSpec {
  return CONTRASTS.find((c) => c.id === id)!;
}

/** The numbers of plan/prompts/P5g-ear-lab.md, session A. They only ever get stricter. */
export const EAR_GATE = { minItems: 24, minSpeakers: 6, minWomen: 2, minMen: 2, minItemsPerCategory: 6, minSpeakersPerCategory: 2, goContrasts: { ko: 3, zh: 2 } as Readonly<Record<string, number>>, stopFailRate: 0.5 } as const;
