/**
 * P5g "ear lab": shapes shared by the engine, the compiled content and the screens. The engine is pure and knows no
 * language: a contrast is a set of categories and a set of clips, each with the one other spelling it is asked against.
 */

export type EarOption = {
  category: string;
  /** The spelling on the button (Korean 방, English "ship", Chinese 白, Japanese ビル). */
  word: string;
  /** Pinyin or kana under the word, when the word alone does not show the sound. */
  reading?: string;
};

export type EarClip = EarOption & {
  key: string;
  foil: EarOption & { /** The other spelling is a word of the language too. */ real: boolean };
  voice: string;
  sex: "f" | "m";
  /** Kept out of the diagnostic, of training and of feedback; only the probes play it. */
  heldOut?: "voice" | "word";
  /** Sentence clips: what is said, with the asked word replaced by a blank. */
  sentence?: string;
  durationSec: number;
};

export type EarContrast = {
  id: string;
  /** "Âm căng, âm thường, âm bật hơi" in the learner's language. */
  name: string;
  categories: { id: string; label: string }[];
  /** One screen: where tongue and breath go, against sounds the learner has. */
  explain: { intro: string; points: { category: string; text: string }[]; listenFor: string };
  synthetic: boolean;
  /** What a held-out clip is new in; the result screen says exactly this and no more. */
  probe: { voices: ("f" | "m")[]; words: boolean };
  clips: EarClip[];
};

export type EarTrial = { clip: EarClip; options: [EarOption, EarOption]; answer: 0 | 1 };
