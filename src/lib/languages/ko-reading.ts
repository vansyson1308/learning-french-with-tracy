/**
 * P5c: Korean words in running text. A space-separated unit is a word with particles (학교에서) or a predicate stem
 * with endings (갔어요). `koreanUnit` finds which words of the lexicon a unit can be, from closed lists of particles
 * and endings; it never guesses a word that is not in the list, and it returns every word that fits (걸어요: 걷다, 걸다).
 */

/** After a noun or pronoun: plural, up to three particles, or the copula. */
const PARTICLE =
  "(?:은|는|이|가|을|를|의|에|에서|에게|에게서|한테|한테서|께|께서|도|만|과|와|랑|이랑|하고|로|으로|까지|부터|보다|처럼|마다|밖에|이나|나|라도|이라도|요|이요|조차|씩|쯤|같이)";
const COPULA =
  "(?:이다|다|입니다|입니까|이에요|예요|이었어요|였어요|이었다|였다|이었습니다|였습니다|이고|고|이지만|지만|인|인데|인데요|이라고|라고|이라서|라서|이면|면|이니까|니까|이죠|죠|이야|야|일|이세요|세요|이십니다|십니다|네요|이네요)";
export const AFTER_NOUN = new RegExp(`^(?:들|님|씨)?(?:${PARTICLE}{0,3}|${COPULA})$`);

/** Endings by the stem they go on. */
const ON_CONSONANT =
  /^(?:다|고|고요|고서|지|지만|지요|죠|지는|지도|지마|거나|거든요|게|게요|기|기가|기는|기도|기를|기만|기로|기에|기전에|기때문에|는|는다|는다고|는데|는데요|는데도|는지|는지도|네|네요|자|자마자|자고|나|나요|니|냐|습니다|습니까|습니다만|던|더라|도록|구나|군요|는군요|겠어요|겠어|겠다|겠습니다|겠습니까|겠지만|겠고|겠네요|겠지|다가|다고|다면|다는|소|든지|느냐|더니|더라고요|거라)$/;
const ON_VOWEL =
  /^(?:면|면서|면서도|면은|니까|니까요|니|러|려고|려고요|려면|려는|려|세요|셔요|시고|시는|시는데|시면|시니까|시지만|시지|시겠어요|시겠습니까|신|신다|실|실까요|십니다|십니까|십시오|셨어요|셨어|셨습니다|셨습니까|셨다|셨는데|라고|라|므로|며|시|시죠|셔서|셔도)$/;
/** After ㄹ falls away (만들다 → 만드세요, 만드는). */
const ON_DROPPED_RIEUL =
  /^(?:는|느냐|는데|는데요|는지|네|네요|니|니까|나|나요|냐|세요|셔요|시고|시는|시면|신|실|십니다|십니까|십시오|셨어요|셨습니다|셨다|시지만|셔서)$/;
const ON_AEO = /^(?:|요|서|서요|서는|도|도요|야|야지|야지요|야죠|야만|라|라고|봐|봐요|보세요|주세요|줘|줘요|주다|준|봤어요|졌어요|지다|져요|했어요|한다)$/;
const ON_PAST =
  /^(?:다|다고|다는|다면|다가|어|어요|어도|어서|었|었어요|습니다|습니까|습니다만|고|고요|지|지만|지요|죠|는데|는데요|는지|을|을까|을까요|을때|던|네|네요|나|나요|니|냐|기|기에|기때문에|음|으면|으니까|으나|거든요|구나|군요|더라|더니|느냐|겠다|겠어요|겠네요)$/;
const ON_ADNOMINAL = /^(?:|데|데요|데도|지|다|다고|다면|다는|다며|가|가요|것|거|거야|거예요|다음|후|후에|뒤에|적이)$/;
const ON_PROSPECTIVE = /^(?:|게|게요|까|까요|까봐|래|래요|지|지도|수|때|때는|때도|거야|거예요|것|수록|뿐)$/;
const ON_BIEUP = /^(?:니다|니까|니다만|시다|시오)$/;
const ON_MIEUM = new RegExp(`^${PARTICLE}{0,2}$`);

const FINAL = { nieun: 4, rieul: 8, rieulMieum: 10, mieum: 16, bieup: 17, ssangsiot: 20 } as const;
const BASE = 0xac00;

const isSyllable = (ch: string) => ch >= "가" && ch <= "힣";
const finalOf = (ch: string) => (isSyllable(ch) ? (ch.charCodeAt(0) - BASE) % 28 : -1);

/** Remainder of `unit` after `stem` whose last syllable has taken `final`, or null when it does not start that way. */
function afterFinal(unit: string, stem: string, final: number): string | null {
  const last = stem.slice(-1);
  if (finalOf(last) !== 0) return null;
  const head = stem.slice(0, -1) + String.fromCharCode(last.charCodeAt(0) + final);
  return unit.startsWith(head) ? unit.slice(head.length) : null;
}

function fits(unit: string, stem: string, ending: RegExp): boolean {
  return unit.startsWith(stem) && ending.test(unit.slice(stem.length));
}

function fitsFinal(unit: string, stem: string, final: number, ending: RegExp): boolean {
  const rest = afterFinal(unit, stem, final);
  return rest !== null && ending.test(rest);
}

/** True when `unit` is a form of the predicate with these stems ("s|u|a", scripts/lib/languages/ko-stems.ts). */
export function isKoreanPredicateForm(unit: string, stems: string): boolean {
  const [s, u, a] = stems.split("|") as [string, string, string];
  // Every form starts with all syllables of a stem but the last, which may change (모르고, 몰라).
  if (!unit.startsWith(s.slice(0, -1)) && !unit.startsWith(a.slice(0, -1))) return false;
  if (isPlainForm(unit, s, u, a)) return true;
  const open = s === u && finalOf(s.slice(-1)) === FINAL.rieul ? withoutRieul(s) : u;
  // The honorific stem 시 takes every ending again: 가시느냐, 읽으셔도.
  return unit.startsWith(open) && isPlainForm(unit, `${open}시`, `${open}시`, `${open}셔`);
}

const withoutRieul = (stem: string) => stem.slice(0, -1) + String.fromCharCode(stem.charCodeAt(stem.length - 1) - FINAL.rieul);

function isPlainForm(unit: string, s: string, u: string, a: string): boolean {
  const dropsRieul = s === u && finalOf(s.slice(-1)) === FINAL.rieul;
  const open = dropsRieul ? withoutRieul(s) : u;
  if (fits(unit, s, ON_CONSONANT) || fits(unit, u, ON_VOWEL) || fits(unit, a, ON_AEO)) return true;
  if (dropsRieul && fits(unit, open, ON_DROPPED_RIEUL)) return true;
  if (fitsFinal(unit, a, FINAL.ssangsiot, ON_PAST)) return true;
  // 하여 / 하였다, the written form of 해 / 했다.
  if (a.endsWith("해") && (fits(unit, `${s}여`, ON_AEO) || fitsFinal(unit, `${s}여`, FINAL.ssangsiot, ON_PAST))) return true;
  // 보아, 주었다, 되어: the full written forms of 봐, 줬다, 돼. A stem that never contracts (가) has none.
  if (finalOf(s.slice(-1)) === 0 && a !== s) {
    for (const full of [`${s}아`, `${s}어`]) if (fits(unit, full, ON_AEO) || fitsFinal(unit, full, FINAL.ssangsiot, ON_PAST)) return true;
  }
  if (dropsRieul && fitsFinal(unit, open, FINAL.rieulMieum, ON_MIEUM)) return true;
  return (
    fitsFinal(unit, open, FINAL.nieun, ON_ADNOMINAL) ||
    fitsFinal(unit, open, FINAL.rieul, ON_PROSPECTIVE) ||
    (dropsRieul && fits(unit, s, ON_PROSPECTIVE)) ||
    fitsFinal(unit, open, FINAL.bieup, ON_BIEUP) ||
    fitsFinal(unit, open, FINAL.mieum, ON_MIEUM)
  );
}

export type KoreanWords = {
  /** Words that take particles, by spelling. */
  nouns: ReadonlyMap<string, readonly string[]>;
  /** Of those, the spellings that are pronouns. */
  pronouns: ReadonlySet<string>;
  /** Predicates: [lexeme id, stems]. */
  predicates: readonly (readonly [string, string])[];
};

/** Pronouns that changed with their particle, and the pronoun they belong to. */
const CONTRACTED: Readonly<Record<string, string>> = { 내: "나", 내가: "나", 내게: "나", 난: "나", 제가: "저", 제게: "저" };
/** Particles that show the syllable before them to be a word of its own; copula and 요 also follow a stem. */
const CLEAR_PARTICLE = /^들?(?:(은|이|을|과|이랑|으로)|(는|가|를|와|랑)|(?:의|에|에서|에게|에게서|한테|한테서|도|만|하고|로|까지|부터|보다|처럼|마다|밖에)(?:는|도|만)?)$/;
/** Numbers and adverbs of one syllable: 오는 is "coming", hardly ever "five" with a particle. */
const NO_TOPIC = new Set([..."이사오한두세좀잘안못다또왜"]);

/** One syllable and a particle that goes with its last sound (물은, 차는; not 길는, a form of 길다). */
function standsAlone(syllable: string, rest: string): boolean {
  const m = CLEAR_PARTICLE.exec(rest);
  if (m === null || NO_TOPIC.has(syllable)) return false;
  const closed = finalOf(syllable) !== 0;
  return rest.startsWith("들") || !((m[1] !== undefined && !closed) || (m[2] !== undefined && closed));
}

/** Helper predicates of grammar, no entry of the lexicon: want to, not, cannot, stop. */
const AUXILIARIES = ["싶|싶으|싶어", "않|않으|않아", "못하|못하|못해", "말|말|말아"];
export const isKoreanAuxiliary = (unit: string) => AUXILIARIES.some((stems) => isKoreanPredicateForm(unit, stems));

/** Nouns spelt like a common form of a predicate we also have (해: the sun, or 하다). */
export const KOREAN_NOUN_OR_PREDICATE: ReadonlySet<string> = new Set(["해", "사고", "산"]);

/** Every word of the lexicon `unit` can be: predicates that fit, and the longest noun that leaves only particles. */
export function koreanUnit(unit: string, words: KoreanWords): string[] {
  const out: string[] = [];
  for (const [id, stems] of words.predicates) if (isKoreanPredicateForm(unit, stems)) out.push(id);
  const pronoun = CONTRACTED[unit];
  if (pronoun !== undefined && words.nouns.has(pronoun)) return [...words.nouns.get(pronoun)!, ...out];
  for (let len = unit.length; len >= 1; len--) {
    const noun = unit.slice(0, len);
    const rest = unit.slice(len);
    const ids = words.nouns.get(noun);
    if (ids === undefined || !AFTER_NOUN.test(rest)) continue;
    if (len === 1 && out.length > 0) {
      // 자고 is 자다, not a word 자 with the copula. 나는 and 봄에 (not 보다 + ㅁ) are the noun; 배는, 입은 can be both.
      if (!standsAlone(noun, rest)) break;
      if ((words.pronouns.has(noun) && rest !== "가") || finalOf(noun) === FINAL.mieum) return [...ids];
      if (words.pronouns.has(noun)) break;
    }
    for (const id of ids) if (!out.includes(id)) out.push(id);
    break;
  }
  return out;
}
