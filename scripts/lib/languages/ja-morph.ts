/**
 * Japanese verb paradigm (P4b stage 5, task 6): the cells a ja paradigm
 * table fills — plain / polite × non-past / past × affirmative / negative,
 * and the te-form — and the written rules of the regular groups, used as
 * the plugin's group rules (scripts/lib/languages/ja.ts). Kana and kanji
 * spellings both work: only the final kana of the dictionary form changes.
 *
 *  - ichidan (食べる, 見る): drop る, add ない / た / なかった / ます … / て;
 *  - godan (書く, 飲む, 買う): the final u-kana moves to its a- / i-row
 *    and the te / ta forms take the sound change (書いて, 泳いで, 話して,
 *    待って, 死んで, 飲んで, 遊んで, 帰って, 買って); 行く → 行って;
 *    ある → ない (plain negative);
 *  - irregular: する (and every …する verb), 来る / くる.
 */

export const JA_PARADIGM_CELLS = [
  "plain:nonpast:aff",
  "plain:nonpast:neg",
  "plain:past:aff",
  "plain:past:neg",
  "polite:nonpast:aff",
  "polite:nonpast:neg",
  "polite:past:aff",
  "polite:past:neg",
  "te",
] as const;
export type JaCell = (typeof JA_PARADIGM_CELLS)[number];

export const JA_GROUPS = ["ichidan", "godan", "irregular"] as const;
export type JaGroup = (typeof JA_GROUPS)[number];

/** Godan final kana → its a-row (negative stem; う → わ), i-row (polite stem), and te/ta endings. */
const GODAN: Readonly<Record<string, { a: string; i: string; te: string; ta: string }>> = {
  う: { a: "わ", i: "い", te: "って", ta: "った" },
  つ: { a: "た", i: "ち", te: "って", ta: "った" },
  る: { a: "ら", i: "り", te: "って", ta: "った" },
  む: { a: "ま", i: "み", te: "んで", ta: "んだ" },
  ぶ: { a: "ば", i: "び", te: "んで", ta: "んだ" },
  ぬ: { a: "な", i: "に", te: "んで", ta: "んだ" },
  く: { a: "か", i: "き", te: "いて", ta: "いた" },
  ぐ: { a: "が", i: "ぎ", te: "いで", ta: "いだ" },
  す: { a: "さ", i: "し", te: "して", ta: "した" },
};

function fromStems(plainNeg: string, masuStem: string, te: string, ta: string, dictionary: string): Record<JaCell, string> {
  const negStem = plainNeg.slice(0, -1); // …な(い)
  return {
    "plain:nonpast:aff": dictionary,
    "plain:nonpast:neg": plainNeg,
    "plain:past:aff": ta,
    "plain:past:neg": `${negStem}かった`,
    "polite:nonpast:aff": `${masuStem}ます`,
    "polite:nonpast:neg": `${masuStem}ません`,
    "polite:past:aff": `${masuStem}ました`,
    "polite:past:neg": `${masuStem}ませんでした`,
    te,
  };
}

/** Every cell of a verb in a regular group (or a known irregular), or null when the rules do not apply. */
export function japaneseParadigmCells(lemma: string, group: JaGroup): Record<JaCell, string> | null {
  if (group === "ichidan") {
    if (!lemma.endsWith("る")) return null;
    const stem = lemma.slice(0, -1);
    return fromStems(`${stem}ない`, stem, `${stem}て`, `${stem}た`, lemma);
  }
  if (group === "godan") {
    const final = lemma.slice(-1);
    const row = GODAN[final];
    if (row === undefined) return null;
    const stem = lemma.slice(0, -1);
    const iku = lemma.endsWith("行く") || lemma.endsWith("いく");
    const te = iku ? `${stem}って` : `${stem}${row.te}`;
    const ta = iku ? `${stem}った` : `${stem}${row.ta}`;
    const plainNeg = lemma === "ある" ? "ない" : `${stem}${row.a}ない`;
    return fromStems(plainNeg, `${stem}${row.i}`, te, ta, lemma);
  }
  if (lemma.endsWith("する")) {
    const stem = lemma.slice(0, -2);
    return fromStems(`${stem}しない`, `${stem}し`, `${stem}して`, `${stem}した`, lemma);
  }
  if (lemma === "来る") return fromStems("来ない", "来", "来て", "来た", lemma);
  if (lemma === "くる") return fromStems("こない", "き", "きて", "きた", lemma);
  return null;
}

/** Group rules for authored paradigm tables: every cell must be the rule's form. */
export function japaneseGroupRules(table: { lemma: string; group: string; cells: Record<string, string> }, err: (m: string) => void): void {
  if (!(JA_GROUPS as readonly string[]).includes(table.group)) return;
  const expected = japaneseParadigmCells(table.lemma, table.group as JaGroup);
  if (expected === null) {
    err(`${table.lemma}: no ${table.group} rule conjugates it — check the group`);
    return;
  }
  for (const cell of JA_PARADIGM_CELLS) {
    const got = table.cells[cell];
    if (got !== undefined && got !== expected[cell]) err(`${table.lemma}: ${table.group} ${cell} must be "${expected[cell]}", got "${got}"`);
  }
}

const ON_MASU_STEM = ["たい", "たく", "たくない", "たかった", "ましょう", "ましょうか", "ませんか", "ながら", "なさい", "すぎる", "すぎ"];
const ON_NAI_STEM = ["ないで", "なくて", "なければ", "なく"];
/** う → え, お (使う → 使えば, 使おう). */
const GODAN_E_O: Readonly<Record<string, [string, string]>> = { う: ["え", "お"], つ: ["て", "と"], る: ["れ", "ろ"], む: ["め", "も"], ぶ: ["べ", "ぼ"], ぬ: ["ね", "の"], く: ["け", "こ"], ぐ: ["げ", "ご"], す: ["せ", "そ"] };

/** な-adjectives that end in い. */
const NA_IN_I = new Set(["きれい", "嫌い", "きらい"]);

/** The nine cells by rule: an i-adjective, or a verb whose kana ending tells its group (…eる / …iる: ichidan). Of the other words only a greeting has a past (ありがとうございました). */
function cellsByRule(spelling: string, partOfSpeech: string, kana: string): Partial<Record<JaCell, string>> {
  if (partOfSpeech === "adjective") {
    if (!spelling.endsWith("い") || NA_IN_I.has(kana)) return {};
    const stem = spelling.slice(0, -1);
    return {
      "plain:nonpast:aff": spelling,
      "plain:nonpast:neg": `${stem}くない`,
      "plain:past:aff": `${stem}かった`,
      "plain:past:neg": `${stem}くなかった`,
      te: `${stem}くて`,
    };
  }
  if (partOfSpeech !== "verb") return partOfSpeech === "expression" && /(?:ござい|し)ます$/.test(spelling) ? { "polite:past:aff": `${spelling.slice(0, -1)}した` } : {};
  const ichidan = /[いきぎしじちにひびみりえけげせぜてでねへべめれ]る$/.test(kana);
  return japaneseParadigmCells(spelling, spelling.endsWith("する") || spelling === "来る" ? "irregular" : ichidan ? "ichidan" : "godan") ?? {};
}

/** Words the course writes in kana, with the kanji a text may use: [kana start, kanji start]. */
const KANJI_STEMS: Readonly<Record<string, readonly [string, string]>> = {
  わたし: ["わたし", "私"], かれ: ["かれ", "彼"], かのじょ: ["かのじょ", "彼女"], ぼく: ["ぼく", "僕"], あなた: ["あなた", "貴方"], みんな: ["みんな", "皆"],
  できる: ["でき", "出来"], わかる: ["わか", "分か"], つける: ["つけ", "付け"], あびる: ["あび", "浴び"], はく: ["は", "履"], かぶる: ["かぶ", "被"], もらう: ["もら", "貰"], なくす: ["なく", "無く"],
  おいしい: ["おいし", "美味し"], おもしろい: ["おもしろ", "面白"], かわいい: ["かわい", "可愛"], うれしい: ["うれし", "嬉し"], さびしい: ["さびし", "寂し"], きれい: ["きれい", "綺麗"], にぎやか: ["にぎ", "賑"], りっぱ: ["りっぱ", "立派"], いろいろ: ["いろいろ", "色々"],
  いちばん: ["いちばん", "一番"], いす: ["いす", "椅子"], かばん: ["かばん", "鞄"], かぎ: ["かぎ", "鍵"], かさ: ["かさ", "傘"], ごみ: ["ごみ", "ゴミ"], りんご: ["りんご", "林檎"], おなか: ["おなか", "お腹"], ほか: ["ほか", "他"], すし: ["すし", "寿司"], しょうゆ: ["しょうゆ", "醤油"],
};

/** Words the course writes in kanji, in the other usual spelling with kana. */
const MIXED_SPELLINGS: Readonly<Record<string, string>> = { 子供: "子ども", 友達: "友だち" };

/**
 * P5c: the forms of a verb or i-adjective a text shows: the stated rows, and the endings that go on the stems those
 * rows show (食べたい, 食べないで, 使えば, 使おう, 使える, 高く). Rows in the Latin alphabet are the source's romaji.
 */
export function japaneseReadingForms(word: { lemma: string; partOfSpeech: string; rows: { mot: string; infoVer: string }[]; kana?: string }): string[] {
  const { lemma, partOfSpeech, kana } = word;
  let stated = word.rows.filter((r) => !/[a-z]/i.test(r.mot));
  // A word whose page stated no table: the rules of its group, on both its spellings.
  if (!stated.some((r) => r.infoVer.includes("nonpast:neg"))) {
    const spellings = [...new Set([lemma, kana ?? lemma])];
    stated = [...stated, ...spellings.flatMap((sp) => Object.entries(cellsByRule(sp, partOfSpeech, kana ?? lemma)).map(([infoVer, mot]) => ({ mot, infoVer })))];
  }
  const cell = (atom: string) => stated.filter((r) => r.infoVer.split(",").includes(atom)).map((r) => r.mot);
  const out = stated.map((r) => r.mot);
  const naiStems = cell("plain:nonpast:neg").filter((m) => m.endsWith("ない")).map((m) => m.slice(0, -2));
  for (const m of cell("polite:nonpast:aff")) if (m.endsWith("ます")) for (const e of ON_MASU_STEM) out.push(m.slice(0, -2) + e);
  for (const stem of naiStems) for (const e of ON_NAI_STEM) out.push(stem + e);
  for (const plain of cell("plain:nonpast:aff")) {
    const stem = plain.slice(0, -1);
    if (plain.endsWith("い")) {
      if (naiStems.includes(`${stem}く`)) out.push(`${stem}く`, `${stem}ければ`, `${stem}そう`);
    } else if (plain.endsWith("する")) {
      out.push(`${plain.slice(0, -2)}すれば`, `${plain.slice(0, -2)}しよう`);
    } else if (/(?:来る|くる)$/.test(plain)) {
      out.push(`${stem}れば`);
    } else if (naiStems.includes(stem)) {
      out.push(`${stem}れば`, `${stem}よう`, `${stem}られる`, `${stem}られます`);
    } else if (GODAN_E_O[plain.slice(-1)] !== undefined) {
      const [e, o] = GODAN_E_O[plain.slice(-1)]!;
      out.push(`${stem}${e}ば`, `${stem}${o}う`, `${stem}${e}る`, `${stem}${e}ます`, `${stem}${e}ません`);
    }
  }
  // The course writes these in kana; texts often write them in kanji.
  const kanji = KANJI_STEMS[lemma];
  if (kanji !== undefined) out.push(...[lemma, ...out].filter((f) => f.startsWith(kanji[0])).map((f) => kanji[1] + f.slice(kanji[0].length)));
  if (MIXED_SPELLINGS[lemma] !== undefined) out.push(MIXED_SPELLINGS[lemma]);
  return out;
}
