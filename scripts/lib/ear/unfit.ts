/**
 * What a language course does not play or show (P5g session A): corpora of news and novels are full of crime, war,
 * death and politics. A sentence with one of these is not used at all, not even for one cut word, and no person's name
 * is ever a target. Lists of our own, written to drop too much rather than too little; they do not judge the corpus.
 */

import type { Utterance } from "./types";

/** Parts of words; Korean and Chinese are searched without spaces. English: whole words. */
const TOPICS: Readonly<Record<string, readonly string[]>> = {
  ko: [
    // religion (the corpus holds many sentences of one publisher)
    "여호와", "성서", "성경", "예수", "하느님", "하나님", "그리스도", "창조주", "천사", "모세", "교회", "집회", "신앙", "회중", "증인", "여신",
    // armed forces, bankruptcies
    "항모", "스텔스", "전투기", "군인", "작전", "유림", "후쿠시마", "부도", "파산", "평양",
    // death, violence, war, disaster
    "살인", "살해", "사살", "피살", "자살", "살상", "학살", "총살", "암살", "숨지", "숨진", "숨져", "숨졌", "숨질", "사망", "죽", "시신", "시체", "유해", "유골", "유족", "유서", "빈소", "장례", "추모", "영결", "사형", "고문", "흉기", "칼로", "폭행", "폭력", "폭탄", "폭발", "폭격", "때려", "때린", "구타", "학대", "테러", "총격", "총기", "총에", "총을", "권총", "소총", "전쟁", "전사자", "참전", "전투", "미사일", "핵실험", "핵무기", "북핵", "사드", "도발", "침공", "포격", "참사", "세월호", "참변", "추락", "익사", "분신", "부상자", "중상", "납치", "유괴", "인질", "피투성이", "낙태", "목숨", "안락사", "으깨", "기관총", "몽둥이", "흉탄", "무기", "참수", "사체", "부검", "영안", "숨을거", "세상을떠", "별세", "타계", "고인", "비통", "화형", "처형", "생매장", "총알", "대포", "군사", "포로", "전사했", "침몰", "희생자", "유가족", "화상을", "절단", "하반신",
    // crime
    "범죄", "범행", "범인", "용의자", "피의자", "피고인", "피해자", "체포", "구속", "수감", "징역", "교도소", "구치소", "감옥", "강도", "강탈", "절도", "도둑", "훔친", "훔쳐", "사기", "횡령", "뇌물", "배임", "마약", "필로폰", "대마초", "도박", "밀수", "협박", "검거", "가해자", "수사", "심문", "공소", "간통", "검찰", "경찰", "고발", "용의", "혐의", "자수했",
    // sex
    "강간", "성폭", "성추", "성희롱", "성매매", "성관계", "성범죄", "성인물", "섹스", "음란", "매춘", "몰카", "포르노", "콘돔", "나체", "알몸", "유흥업", "발기", "성기", "성적인", "성적학", "성욕", "성행위", "정자", "불륜", "간음", "음행", "동성애", "매매춘", "노출",
    // politics of the day
    "탄핵", "국정농단", "특검", "계엄", "독재", "빨갱이", "종북", "위안부", "대통령", "새누리", "더민주", "민주당", "국민의당", "정의당", "친노", "친박", "비박", "여당", "야당", "청와대", "군부", "문고리", "블랙리스트", "촛불",
  ],
  zh: [
    "死", "杀", "尸", "枪", "毒", "炸", "血", "葬", "自尽", "坠楼", "遗体", "遇难", "身亡", "丧生", "战争", "军事", "导弹", "恐怖", "暴力", "殴打", "虐待", "绑架", "抢劫", "盗窃", "小偷", "诈骗", "犯罪", "嫌疑", "嫌犯", "逮捕", "拘留", "监狱", "判刑", "贪污", "受贿", "赌博", "强奸", "强暴", "性侵", "性爱", "性交", "性骚扰", "色情", "裸", "卖淫", "嫖", "乳", "台独", "主席", "总统", "总理", "习近平", "毛泽东", "邓小平", "江泽民", "胡锦涛", "李克强", "温家宝", "周恩来", "蒋介石", "特朗普", "奥巴马", "普京", "安倍",
  ],
  en: [
    "kill", "kills", "killed", "killing", "murder", "murdered", "murderer", "dead", "death", "deaths", "die", "died", "dies", "dying", "deadly", "corpse", "corpses", "coffin", "grave", "graves", "slain", "slay", "slew", "blood", "bloody", "bleeding", "wound", "wounds", "wounded", "gun", "guns", "shot", "pistol", "rifle", "sword", "swords", "dagger", "knife", "battle", "battles", "war", "wars", "suicide", "hanged", "gallows", "torture", "tortured", "whipped", "flogged", "slave", "slaves", "slavery", "negro", "negroes", "savage", "savages", "prison", "prisoner", "prisoners", "jail", "thief", "thieves", "robber", "robbers", "crime", "crimes", "criminal", "rape", "harlot", "naked", "whore", "bastard", "damn", "damned", "president", "lincoln", "napoleon",
  ],
};

/** Public figures of the news years of Zeroth, by name; others are found by the title that follows the name (below). */
const FIGURES: readonly string[] = [
  "박근혜", "최순실", "문재인", "이명박", "노무현", "김대중", "김영삼", "박정희", "전두환", "노태우", "김정은", "김정일", "김일성", "안철수", "홍준표", "유승민", "심상정", "반기문", "황교안", "이재명", "안희정", "박원순", "김무성", "정세균", "추미애", "우상호", "박지원", "이정현", "김기춘", "우병우", "정유라", "장시호", "고영태", "차은택", "안종범", "정호성", "조윤선", "김관진", "윤병세", "이재용", "정몽구", "신동빈", "최태원", "트럼프", "오바마", "클린턴", "힐러리", "샌더스", "아베", "푸틴", "시진핑", "메르켈", "두테르테", "아사드",
  "성완종", "천정배", "최태민", "신상진", "손학규", "박영선", "이해찬", "한명숙", "유시민", "김종인", "정동영", "문희상", "최경환", "서청원", "나경원", "이석기", "안민석",
];

const SURNAMES = "김이박최정강조윤장임한오서신권황안송류전홍고문양손배백허유남심노하곽성차주우구민진지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국어은편용";
const PUBLIC_TITLES = ["전대통령", "대통령", "의원", "후보", "대표", "원내대표", "장관", "차관", "총리", "지사", "시장", "위원장", "최고위원", "위원", "수석", "비서관", "비서실장", "실장", "총장", "청장", "총재", "주석", "앵커", "기자", "아나운서", "캐스터", "특파원", "진행자"];
const OTHER_TITLES = ["씨", "군", "양", "선수", "감독", "코치", "교수", "박사", "작가", "시인", "배우", "가수", "회장", "부회장", "사장", "부사장", "이사", "팀장", "과장", "부장", "소장", "원장", "센터장", "연구원", "변호사", "판사", "검사", "사진가", "디자이너", "셰프"];

/** A Korean name as the word before a title, or joined to it: 홍길동 기자, 홍길동씨는, 홍 의원. `people`: two or three syllables. */
export function koreanNames(texts: Iterable<string>): { people: Set<string>; public: Set<string> } {
  const people = new Set<string>();
  const known = new Set<string>();
  // A word that ends like a particle or an ending is taken for no name (지금은 후보…); FIGURES holds the ones that matters for.
  const name = new RegExp(`^[${SURNAMES}][가-힣]{1,2}(?<![은는을를에의와과도적된])$`, "u");
  for (const text of texts) {
    const words = text.split(/\s+/u);
    words.forEach((w, i) => {
      const next = words[i + 1] ?? "";
      if (name.test(w)) {
        if (PUBLIC_TITLES.some((t) => next.startsWith(t))) known.add(w);
        // Two syllables before a title are mostly ordinary words (정부 대표): there only the titles that follow names.
        const titles = [...w].length === 3 ? [...PUBLIC_TITLES, ...OTHER_TITLES] : ["씨", "기자", "앵커", "선수"];
        if (titles.some((t) => next.startsWith(t))) people.add(w);
      }
      const joined = new RegExp(`^([${SURNAMES}][가-힣]{1,2})씨`, "u").exec(w);
      if (joined) people.add(joined[1]!);
    });
  }
  return { people, public: new Set([...known].filter((n) => [...n].length === 3)) };
}

export type Names = ReturnType<typeof koreanNames>;
const NO_NAMES: Names = { people: new Set(), public: new Set() };

/** Why a sentence is not used, or null. */
export function unfitSentence(lang: string, u: Pick<Utterance, "text">, names: Names = NO_NAMES): string | null {
  const topics = TOPICS[lang] ?? [];
  if (lang === "en") {
    const words = new Set(u.text.toLowerCase().split(/\s+/u));
    return topics.some((t) => words.has(t)) ? "topic" : null;
  }
  const joined = u.text.replace(/\s+/gu, "");
  if (topics.some((t) => joined.includes(t))) return "topic";
  if (lang !== "ko") return null;
  const words = u.text.split(/\s+/u);
  if (FIGURES.some((f) => joined.includes(f)) || words.some((w) => names.public.has([...w].slice(0, 3).join("")))) return "public figure";
  if (words.some((w, i) => [...w].length === 1 && SURNAMES.includes(w) && PUBLIC_TITLES.some((t) => (words[i + 1] ?? "").startsWith(t)))) return "public figure";
  return null;
}

/**
 * Shape of a full name that no title introduces: a surname and two syllables common in given names, then at most a
 * particle. It also drops ordinary words of that shape (정치인은, 공정위는); there are enough others.
 */
const GIVEN = "갑강건경고관광교구국권규균근금길나남노단달담대덕동두라란람래련렬령록룡류률리림마만명모목무문미민백범별병보복봉부빈사산상서석선설섭성세소솔송수숙순슬승시식신실심아안애양언여연열엽영예오옥온완요용우욱운웅원월위유윤율응익인일임자장재전정제조종주준중지진찬창채천철청초춘충치태택평표필하학한해향헌혁현협형혜호홍화환회효후훈휘희흥";
const FULL_NAME = new RegExp(`^[${SURNAMES}][${GIVEN}]{2}(은|는|이|가|을|를|의|도|와|과|에|에게|만)?$`, "u");
/** Foreign given names and surnames seen among the chosen words of Zeroth (our reading of the list, not complete by rule). */
const FOREIGN_NAME = /^(게이츠|건슨|대니얼|바울|빌이|새뮤얼|조해너|젠슨|존은|존이|찰스|키루스|톰과|소마에|판후이|스티브|데이비드|피터|폴은|마이클|제임스|로버트|토머스|토마스|조지|조셉|존슨|테드|코미|틸로|태미)/u;

/** A word that is, or begins with, somebody's name: never the word a learner is asked about. */
export function isKoreanName(word: string, next: string | null, names: Names): boolean {
  const chars = [...word];
  if (FULL_NAME.test(word) || FOREIGN_NAME.test(word)) return true;
  if (names.people.has(chars.slice(0, 3).join("")) || (chars.length === 2 && names.people.has(word))) return true;
  if (new RegExp(`^[${SURNAMES}][가-힣]{0,2}씨`, "u").test(word)) return true;
  // 정 앵커, 박 씨: a surname alone before a title.
  return chars.length === 1 && SURNAMES.includes(word) && next !== null && [...PUBLIC_TITLES, ...OTHER_TITLES].some((t) => next.startsWith(t));
}

/** Vulgar when read as a word, whichever sentence it comes from: neither a target nor an option. */
const VULGAR: readonly RegExp[] = [/^(씨발|시발|씨팔|시팔|씹|좆|좇|좃|존나|졸라|자지|보지|잠지|섹|썅|쌍년|쌍놈|창녀|젖|똥|꼴리)/u, /(^| )cao4( |$)/, /^(shit|tit|dick|cock|slut)$/];
export const unfitSpelling = (word: string): boolean => VULGAR.some((r) => r.test(word));
