/**
 * P5c: words of a text → entries of the lexicon, for every language that has one, and the figures shown for a text.
 * The expected words are the compiled lexicon and forms, so a content change that loses a form fails here.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";

import { courseProfile } from "../course-profile";
import { languageRules } from "../languages";
import type { LexemeMeta } from "../learning/lexicon-index";
import type { LanguageForms } from "../own-text/forms";
import { dueOwnWords, newOwnWord, ownWordForms, ownWordId } from "../own-text/own-words";
import { createTextReader, deviceSegmenter, NO_FORMS, type OwnWordForms, type TextReader } from "../own-text/tokens";
import { countWords, knownShare, readWords, unknownWords, wordsToLearn } from "../own-text/words";

const json = <T,>(path: string) => JSON.parse(readFileSync(path, "utf8")) as T;
const lexemesOf = (lang: string) => json<{ entries: LexemeMeta[] }>(`src/content/lexicon/${lang}-index.json`).entries;
const readers = new Map<string, TextReader>();
function reader(lang: string, ownWords: OwnWordForms[] = []): TextReader {
  const cached = ownWords.length === 0 ? readers.get(lang) : undefined;
  if (cached !== undefined) return cached;
  const rules = languageRules(lang);
  const made = createTextReader({ script: courseProfile(`${lang}-vi`).script, rules, lexemes: lexemesOf(lang), forms: json<LanguageForms>(`src/content/forms/${lang}.json`), ownWords, segmenter: deviceSegmenter(rules.ttsLocale) });
  if (ownWords.length === 0) readers.set(lang, made);
  return made;
}

/** "went>go", "avions~>avoir" for a word that may be another one, "l'>·" for a function word, "río>rio/reir" for two entries, "Berlin>?" for a word outside the lexicon. */
const show = (lang: string, sentence: string) => {
  const tokens = reader(lang).tokenize(sentence);
  expect(tokens.map((t) => t.text).join("")).toBe(sentence);
  return tokens
    .filter((t) => t.kind !== "text")
    .map((t) => `${t.text}${t.unsure ? "~" : ""}>${t.kind === "function" ? "·" : t.kind === "outside" ? "?" : t.ids!.map((id) => id.split(":w:")[1]).join("/")}`)
    .join(" ");
};

describe("words of a sentence", () => {
  const cases: [string, string, string][] = [
    ["en", "Yesterday I went to the children's school.", "Yesterday>yesterday I>i went>go to>to the>the children's>child school>school"],
    ["en", "She’s bought three boxes, but he didn't.", "She’s>she bought>buy three>three boxes>box but>but he>he didn't>do"],
    ["fr", "L'homme est allé au magasin ; il n'avait pas de pain.", "L'>· homme>homme est>etre allé>aller au>· magasin>magasin il>· n'>· avait>avoir pas>· de>· pain>pain"],
    ["fr", "S'il vous plaît, allez-vous manger aujourd’hui ?", "S'il vous plaît>s-il-vous-plait allez>aller vous>· manger>manger aujourd’hui>aujourdhui"],
    ["es", "Buenos días, los niños están jugando.", "Buenos días>buenos-dias los>· niños>nino están>estar jugando>jugar"],
    ["de", "Die Häuser sind groß und wir essen Äpfel.", "Die>· Häuser>haus sind>sein groß>gro und>und wir>wir essen>essen Äpfel>apfel"],
    ["it", "Ieri siamo andati all'aeroporto con le amiche.", "Ieri>ieri siamo>essere andati>andare all'>· aeroporto>aeroporto con>con le>le amiche>amica"],
    ["pt", "Ontem os meninos foram à praia com as amigas.", "Ontem>ontem os>os meninos>menino foram>ser/ir à>a-preposition praia>praia com>com as>as amigas>amiga"],
    ["pt", "Os exames são fáceis; a vendedora tá na padaria e vai vendê-los.", "Os>os exames>exame são>ser fáceis>facil a>a vendedora>vendedor tá>estar na>na padaria>padaria e>e vai>ir vendê>vender los>·"],
    ["ja", "昨日、友達と図書館で本を読みました。", "昨日>kinou 友達>tomodachi と>to 図書館>toshokan で>de 本>hon を>wo 読みました>yomu"],
    ["zh", "昨天我和朋友去了图书馆看书。", "昨天>zuotian 我>wo 和>he 朋友>pengyou 去>qu 了>le 图书馆>tushuguan 看>kan 书>shu"],
    ["ko", "어제 친구와 도서관에서 책을 읽었어요.", "어제>eoje 친구와>chin-gu 도서관에서>doseogwan 책을>chaek 읽었어요>ikda"],
    // "hermanas", "Reisen" and "meine" are verb forms too, but not only.
    ["es", "Mis hermanas quieren levantarse con las jóvenes muchas veces.", "Mis>· hermanas>hermana quieren>querer levantarse>levantar con>· las>· jóvenes>joven muchas>mucho veces>vez"],
    ["de", "Meine Mäuse mögen lange Reisen.", "Meine>meinen/mein Mäuse>maus mögen>mogen lange>lange Reisen>reise"],
    ["ko", "일곱 시에 삼 층에 가요.", "일곱>ilgop 시에>si 삼>sam 층에>cheung 가요>gada"],
    ["ko", "고양이는 추운 날씨를 싫어하니까 밖에 안 나가요.", "고양이는>goyang-i 추운>chupda 날씨를>nalssi 싫어하니까>sireohada 밖에>bak 안>an 나가요>nagada"],
  ];
  test.each(cases)("%s: %s", (lang, sentence, expected) => expect(show(lang, sentence)).toBe(expected));

  test("a form of two entries shows both and picks none", () => {
    expect(show("es", "Fuimos porque río.")).toBe("Fuimos>ser/ir porque>· río>rio/reir");
    // After an article it is the noun.
    expect(show("es", "Fuimos al río.")).toBe("Fuimos>ser/ir al>· río>rio");
  });

  test("Korean: a word of one syllable keeps its particle, beside or before a predicate that looks the same", () => {
    const cases: [string, string][] = [
      ["나는", "na"], ["나도", "na"], ["나를", "na"], ["나만", "na"], ["내가", "na"], ["내", "na"], ["난", "na/nada"], ["나가", "nagada"], ["나고", "nada"], ["나요", "nada"],
      ["저는", "jeo"], ["저도", "jeo"], ["제가", "jeo"], ["제", "je"], ["너는", "?"], ["네가", "?"],
      ["물은", "mul"], ["집에", "jip"], ["책도", "chaek"], ["차는", "cha"], ["배를", "bae"], ["눈이", "nun"], ["말은", "mal"], ["일도", "il"], ["그는", "geu"], ["이는", "i"],
      ["봄에", "bom"], ["입은", "ipda/ip"], ["해도", "hada/hae"], ["길는", "gilda"], ["오는", "oda"], ["사도", "sada"], ["하는", "hada"], ["자는", "jada"],
      // Written alone a particle is the predicate it looks like: 하고 싶어요, 여기 와.
      ["하고", "hada"], ["와", "oda"], ["해", "hae/hada"], ["사고", "sago/sada"],
    ];
    for (const [unit, expected] of cases) expect(show("ko", unit)).toBe(`${unit}>${expected}`);
    expect(show("ko", "공부를 하고 싶어요.")).toBe("공부를>gongbu 하고>hada 싶어요>·");
  });

  test("a verb form after an article is a noun we do not have, or at least not certain", () => {
    const cases: [string, string, string][] = [
      ["fr", "Je prends le bus et un bus.", "Je>· prends>prendre le>· bus>? et>· un>· bus>?"],
      ["fr", "Il la mange, les avions, l'été.", "Il>· la>· mange~>manger les>· avions~>avoir l'>· été~>etre"],
      ["fr", "Il l'a bu.", "Il>· l'>· a>avoir bu>boire"],
      ["es", "El cambio, el paso y el poder.", "El>· cambio>? el>· paso>? y>· el>· poder>poder"],
      ["es", "La comida; mi trabajo; me la compra.", "La>· comida~>comer mi>· trabajo>trabajo me>· la>· compra~>comprar"],
      ["it", "Il ballo e un ballo.", "Il>il ballo>? e>e un>un ballo>?"],
      ["en", "The saw; I saw.", "The>the saw~>see I>i saw>see"],
      ["de", "Er kam zum Halt.", "Er>er kam>kommen zum>· Halt~>halten"],
    ];
    for (const [lang, sentence, expected] of cases) expect(show(lang, sentence)).toBe(expected);
    const maybe = wordsToLearn(countWords([reader("es").tokenize("La comida")], false).words);
    expect(maybe).toEqual([{ id: "es:w:comer", count: 1, maybe: "comida" }]);
    const sure = wordsToLearn(countWords([reader("es").tokenize("La comida. He comido.")], false).words);
    expect(sure.find((w) => w.id === "es:w:comer")).toEqual({ id: "es:w:comer", count: 2 });
  });

  test("Japanese in kana: こと, とき and もの are words, a short reading counts when it is all there is", () => {
    expect(show("ja", "子どもは行ったことがある。")).toBe("子ども>kodomo は>ha-topic 行った>iku こと>? が>ga ある>aru");
    expect(show("ja", "本を読むとき、友だちと。")).toBe("本>hon を>wo 読む>yomu とき>? 友だち>tomodachi と>to");
    expect(show("ja", "だれもいません。")).toBe("だれ>dare も>mo いません>iru");
    expect(show("ja", "妹もいます。")).toBe("妹>imouto も>mo います>iru");
    expect(show("ja", "ありがとうございました。そんなこと")).toBe("ありがとうございました>arigatougozaimasu そんな>? こと>?");
    expect(show("ja", "まどをしめて")).toBe("まど>mado を>wo しめて>shimeru");
  });

  test("a word of the learner's own never takes the place of a course word", () => {
    const own = (lemma: string, form?: string) => ownWordForms(newOwnWord({ lang: "es", lemma, gloss: "x", form, now: 1 })!);
    const read = (words: OwnWordForms[], s: string) => reader("es", words).tokenize(s).filter((t) => t.kind !== "text").map((t) => `${t.text}>${t.ids?.join("/") ?? t.kind}`).join(" ");
    expect(read([own("casa", "casona")], "Mi casa, mis casas, una casona.")).toBe("Mi>function casa>es:w:casa mis>function casas>es:w:casa una>function casona>user:es:casa");
    // "cambio" was added as a noun: after an article it is the learner's, as a verb it is ours.
    expect(read([own("cambio")], "El cambio. Yo cambio.")).toBe("El>function cambio>user:es:cambio Yo>es:w:yo cambio>es:w:cambiar");
  });

  test("German: a capital inside a sentence tells the noun from the verb; at its start both stay", () => {
    expect(show("de", "Ich habe eine Frage.")).toContain("Frage>frage");
    expect(show("de", "Ich frage dich.")).toContain("frage>fragen");
    expect(show("de", "Frage dich.").split(" ")[0]!.split("/")).toHaveLength(2);
  });

  test("a word we do not have is never forced onto a similar one", () => {
    expect(show("zh", "我喜欢吃花生。")).toBe("我>wo 喜欢>xihuan 吃>chi 花生>?");
    expect(show("es", "El electroencefalograma")).toBe("El>· electroencefalograma>?");
    expect(show("ko", "이야기꾼")).toBe("이야기꾼>?");
  });

  test("traditional characters find their entry; without a word splitter the text still reads", () => {
    expect(show("zh", "我們去公園吧")).toBe("我們>women 去>qu 公園>gongyuan 吧>ba");
    for (const lang of ["ja", "zh"]) {
      const bare = createTextReader({ script: courseProfile(`${lang}-vi`).script, rules: languageRules(lang), lexemes: lexemesOf(lang), forms: json<LanguageForms>(`src/content/forms/${lang}.json`), segmenter: null });
      const s = lang === "ja" ? "明日ABCで量子力学を勉強します。" : "量子力学ABC很难。";
      expect(bare.tokenize(s).map((t) => t.text).join("")).toBe(s);
    }
  });

  test("without a lexicon a text reads through the language plugin alone (pt): every word is outside, none is lost", () => {
    const pt = createTextReader({ script: "latin", rules: languageRules("pt"), lexemes: [], forms: NO_FORMS });
    const s = "O João não foi à praia; levou-a ao cinema.";
    const tokens = pt.tokenize(s);
    expect(tokens.map((t) => t.text).join("")).toBe(s);
    expect(tokens.filter((t) => t.kind === "outside").map((t) => t.key)).toEqual(["o", "joão", "não", "foi", "à", "praia", "levou-a", "ao", "cinema"]);
  });

  test("tokens join back to any text, control and broken characters included", () => {
    const odd = ["İstanbul'da", "l'", "''''", "a’’b", "--", "e\u0301te\u0301", "\ud800abc", "ǅ don't-stop'", "食べ ました ー", "가나 abc 日本", "x".repeat(5000)];
    for (const lang of ["en", "fr", "es", "de", "it", "ja", "zh", "ko"]) for (const s of odd) expect(reader(lang).tokenize(s).map((t) => t.text).join("")).toBe(s);
  });
});

describe("figures of a text", () => {
  const words = async (lang: string, sentences: string[], own: OwnWordForms[] = []) => (await readWords(sentences, reader(lang, own)))!;

  test("names, numbers and function words are not counted; the rest is, with repeats", async () => {
    const w = await words("es", ["Ayer Marta compró 3 libros.", "Los libros de Marta son buenos.", "Fui con Marta."]);
    expect(w.words.some((x) => x.key.includes("marta"))).toBe(false);
    const total = w.words.reduce((n, x) => n + x.count, 0);
    expect(w.words.find((x) => x.ids.includes("es:w:libro"))!.count).toBe(2);
    const known = new Set(["es:w:libro"]);
    expect(knownShare(w.words, known)).toEqual({ known: 2, total, percent: Math.floor(200 / total) });
    expect(unknownWords(w.words, new Set())[0]!.ids).toEqual(["es:w:libro"]);
    expect(unknownWords(w.words, known).some((x) => x.ids.includes("es:w:libro"))).toBe(false);
  });

  test("a name that only opens sentences is one from the third time on; a word there once is counted", async () => {
    const keys = async (s: string[]) => (await words("es", s)).words.filter((w) => w.kind === "outside").map((w) => w.key);
    expect(await keys(["Marta come pan.", "Marta bebe agua.", "Marta trabaja."])).toEqual([]);
    expect(await keys(["Marta come pan.", "Marta bebe agua."])).toEqual(["marta"]);
    expect(await keys(["Aunque come.", "Aunque bebe.", "Aunque trabaja, aunque come."])).toEqual(["aunque"]);
  });

  test("a word with an unreadable character is not named and not counted", async () => {
    expect((await words("es", ["El ni\ufffdo come pan."])).words.map((w) => w.text)).toEqual(["come", "pan"]);
  });

  test("100 % needs every word; a word of two entries is known by either", async () => {
    const w = await words("es", ["Fuimos al río."]);
    expect(knownShare(w.words, new Set(["es:w:ir", "es:w:rio"])).percent).toBe(100);
    expect(knownShare(w.words, new Set(["es:w:ir"])).percent).toBe(50);
    expect(knownShare([], new Set()).percent).toBe(0);
  });

  test("a text in another language is noticed; the right one, and a short one, are not", async () => {
    const french = "Le comité s'est réuni jeudi pour discuter des nouvelles règles, et plusieurs membres ont estimé que la proposition nuirait aux petites entreprises. Personne ne pensait que le débat durerait.";
    const vietnamese = "Ủy ban họp vào thứ năm để bàn về các quy định mới, và nhiều thành viên cho rằng đề xuất này sẽ gây hại cho các công ty nhỏ. Không ai nghĩ cuộc tranh luận kéo dài đến nửa đêm.";
    const spanish = "El comité se reunió el jueves para discutir las nuevas normas, y varios miembros argumentaron que la propuesta perjudicaría a las pequeñas empresas. Nadie esperaba que el debate durara hasta medianoche.";
    expect((await words("es", [french])).otherLanguage).toBe(true);
    expect((await words("es", [vietnamese])).otherLanguage).toBe(true);
    expect((await words("es", [spanish])).otherLanguage).toBe(false);
    expect((await words("es", ["Bonjour, ça va ?"])).otherLanguage).toBe(false);
  });

  test("a word the learner added is found in the text, inflected as it was met", async () => {
    const own = newOwnWord({ lang: "es", lemma: " Naranja ", gloss: "quả cam", form: "naranjas", now: 5 })!;
    expect([own.id, own.lemma, own.form]).toEqual(["user:es:naranja", "Naranja", "naranjas"]);
    const w = await words("es", ["Comimos dos naranjas."], [ownWordForms(own)]);
    expect(w.words.find((x) => x.kind === "own")!.ids).toEqual([own.id]);
    expect(knownShare(w.words, new Set([own.id])).known).toBe(1);
  });

  test("reading stops when the learner leaves; a text of the largest size is read in slices", async () => {
    let turns = 0;
    const sentences = Array.from({ length: 4000 }, (_, i) => `Los niños de la casa ${i} comieron pan con queso y bebieron agua.`);
    const timer = setInterval(() => (turns += 1), 1);
    expect(await readWords(sentences, reader("es"))).not.toBeNull();
    clearInterval(timer);
    expect(turns).toBeGreaterThan(2);
    expect(await readWords(sentences, reader("es"), () => false)).toBeNull();
  });

  test("German capitals are nouns, not names; a line in capitals is no name either", () => {
    const t = (text: string, key = text.toLowerCase()) => ({ text, kind: "outside" as const, key });
    const gap = { text: " ", kind: "text" as const };
    const line = [[t("das"), gap, t("Regal"), gap, t("STOPP")]];
    expect(countWords(line, true).words.map((w) => w.key)).toEqual(["das", "regal", "stopp"]);
    expect(countWords(line, false).words.map((w) => w.key)).toEqual(["das", "stopp"]);
  });
});

describe("words the learner adds", () => {
  test("a word needs a meaning; ids hold no separator of a card key", () => {
    expect(newOwnWord({ lang: "es", lemma: "naranja", gloss: "  ", now: 1 })).toBeNull();
    expect(newOwnWord({ lang: "es", lemma: "123", gloss: "số", now: 1 })).toBeNull();
    expect(ownWordId("en", "give  up|x:y")).toBe("user:en:give-up-x-y");
    expect(newOwnWord({ lang: "en", lemma: "x".repeat(500), gloss: "y".repeat(500), now: 1 })!.gloss).toHaveLength(200);
  });

  test("new and due ones are asked, the longest waiting first", () => {
    const base = newOwnWord({ lang: "es", lemma: "a", gloss: "b", now: 100 })!;
    const card = (due: number) => ({ due, stability: 1, difficulty: 5, scheduled_days: 1, learning_steps: 0, reps: 1, lapses: 0, state: "review" as const });
    const w = [{ ...base, id: "1" }, { ...base, id: "2", card: card(50) }, { ...base, id: "3", card: card(999) }];
    expect(dueOwnWords(w, 200).map((x) => x.id)).toEqual(["2", "1"]);
  });
});
