/**
 * English contrast words (P5g session A): a small pronunciation lookup of our own, minimal pairs only. Corpora of
 * English prose give no pronunciations, and the spelling does not (live /lɪv/ or /laɪv/, read /iː/ or /ɛ/), so a word is
 * a candidate only when it is in this list, and words with two readings or a weak form that swallows the contrast
 * (his, has, had, than, them, it, at) are left out.
 */

import type { Candidate, ContrastId, Utterance } from "./types";

type Pairs = { contrast: ContrastId; categories: readonly [string, string]; pairs: readonly (readonly [string, string])[] };

const LOOKUP: readonly Pairs[] = [
  {
    contrast: "en.ih-ee", categories: ["ih", "ee"],
    pairs: [["ship", "sheep"], ["sit", "seat"], ["fill", "feel"], ["filled", "field"], ["hit", "heat"], ["bit", "beat"], ["rich", "reach"], ["hill", "heel"], ["ill", "eel"], ["slip", "sleep"], ["dip", "deep"], ["lip", "leap"], ["still", "steel"], ["grin", "green"], ["sick", "seek"], ["pick", "peak"], ["mill", "meal"], ["kin", "keen"], ["wick", "week"], ["chip", "cheap"], ["bin", "bean"], ["sin", "seen"], ["pit", "peat"], ["skim", "scheme"], ["risen", "reason"], ["did", "deed"], ["knit", "neat"]],
  },
  {
    contrast: "en.th-t", categories: ["th", "t"],
    pairs: [["thin", "tin"], ["three", "tree"], ["thought", "taught"], ["thank", "tank"], ["thick", "tick"], ["thrust", "trust"], ["thread", "tread"], ["threw", "true"], ["through", "true"], ["theme", "team"], ["thigh", "tie"], ["thorn", "torn"], ["thrill", "trill"]],
  },
  {
    contrast: "en.ae-e", categories: ["ae", "e"],
    pairs: [["man", "men"], ["bad", "bed"], ["sad", "said"], ["sat", "set"], ["pan", "pen"], ["land", "lend"], ["sand", "send"], ["band", "bend"], ["bat", "bet"], ["pat", "pet"], ["gas", "guess"], ["lad", "led"], ["marry", "merry"], ["track", "trek"], ["flash", "flesh"], ["bag", "beg"], ["dad", "dead"], ["tan", "ten"], ["mat", "met"], ["cattle", "kettle"]],
  },
  {
    contrast: "en.final-voicing", categories: ["voiced", "voiceless"],
    pairs: [["bed", "bet"], ["bad", "bat"], ["side", "sight"], ["ride", "right"], ["ride", "write"], ["wide", "white"], ["road", "wrote"], ["seed", "seat"], ["god", "got"], ["bag", "back"], ["leave", "leaf"], ["save", "safe"], ["prize", "price"], ["eyes", "ice"], ["knees", "niece"], ["plays", "place"], ["raise", "race"], ["rise", "rice"], ["peas", "peace"], ["said", "set"], ["led", "let"], ["need", "neat"], ["hid", "hit"], ["bid", "bit"], ["cold", "colt"], ["send", "sent"], ["build", "built"], ["spend", "spent"], ["lend", "lent"]],
  },
];

/** Final /t d/ change before a vowel (flap, linking) and before "you/your" (palatalised): keep them before a consonant or the end. */
const finalChanged = (next: string | null) => next !== null && (/^[aeiouh]/.test(next) || /^(y|one|once)/.test(next));

export function englishCandidates(u: Utterance): Candidate[] {
  const words = u.text.toLowerCase().split(/\s+/u).filter((w) => w.length > 0);
  const out: Candidate[] = [];
  words.forEach((word, i) => {
    for (const table of LOOKUP) {
      table.pairs.forEach((pair, n) => {
        const side = pair.indexOf(word);
        if (side < 0) return;
        if (table.contrast === "en.final-voicing" && finalChanged(words[i + 1] ?? null)) return;
        const id = `${table.contrast}|${u.id}|${i}`;
        const frame = `${pair[0]}/${pair[1]}`;
        if (out.some((c) => c.id === id)) return; // ride/right and ride/write: the first pair stands for the word
        out.push({ id, contrast: table.contrast, category: table.categories[side]!, utterance: u.id, speaker: u.speaker, sex: u.sex, word, from: i, to: i + 1, at: 0, frame, whole: `${n}:${frame}`, needsPause: false });
      });
    }
  });
  return out;
}

/** Spelled otherwise, said the same: the recogniser picks one of the spellings. */
const HOMOPHONES: readonly (readonly string[])[] = [
  ["right", "write", "rite"], ["week", "weak"], ["meet", "meat"], ["peak", "peek"], ["heel", "heal"], ["steel", "steal"], ["road", "rode", "rowed"], ["led", "lead"], ["seen", "scene"], ["need", "knead"],
  ["knit", "nit"], ["sight", "site", "cite"], ["beat", "beet"], ["threw", "through", "thru"], ["peace", "piece"],
  ["raise", "rays"], ["ten", "10"], ["three", "3"], ["sent", "cent", "scent"], ["team", "teem"],
];

/** The recogniser wrote the word itself or a homophone of it (never the other word of the pair). */
export function englishHeard(word: string, heard: string): boolean {
  const text = heard.toLowerCase().replace(/[^a-z0-9' ]/g, "").trim();
  return text === word || HOMOPHONES.some((group) => group.includes(word) && group.includes(text));
}
