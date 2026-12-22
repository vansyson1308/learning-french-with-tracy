/**
 * Right neighbours of the grammar detectors (P5e, recheck of 2026-12-22). A detector used to be tested on the sentence a
 * reviewer brought; the sentence beside it was still called wrong. Here every rule's right side is a frame whose slot is
 * filled with the course's own words of the same class (nouns by gender, verbs in their forms, times, places, people), so
 * that a detector meets the words nobody thought of. Every sentence is right in some ordinary reading; none may be
 * called wrong beside any other right sentence. HAND holds pairs read one by one: a right answer and the key it meets.
 */
import { readJson } from "../lib/pipeline";

type Row = Record<string, string>;
type Lexeme = { lemma: string; surface: string; partOfSpeech: string; gender?: string; topic?: string };

const lexemes = (lang: string) => (readJson(`content/${lang}/lexicon/lexemes.json`) as { lexemes: Lexeme[] }).lexemes;
/** Words of one gender or topic, as the course teaches them; spread over the whole list when there are more than a test needs. */
const spread = (rows: Row[], most = 60): Row[] => rows.filter((_, i) => rows.length <= most || Math.floor((i * most) / rows.length) !== Math.floor(((i - 1) * most) / rows.length));
const nouns = (lang: string, topics: string | null, gender?: string, skip = /^$/): Row[] =>
  spread(lexemes(lang)
    .filter((l) => l.partOfSpeech === "noun" && /^[\p{L}'-]+$/u.test(l.lemma) && (topics === null || topics.split(" ").includes(l.topic ?? "")) && (gender === undefined || l.gender === gender) && !skip.test(l.lemma))
    .map((l) => ({ n: l.lemma })));
const words = (list: string, key = "n"): Row[] => list.split(" ").map((w) => ({ [key]: w.replace(/_/g, " ") }));
/** Rows of forms: "yo tu el" + "como comes come | bebo bebes bebe". */
const forms = (keys: string, table: string): Row[] => table.split("|").map((r) => Object.fromEntries(r.trim().split(/\s+/).map((w, i) => [keys.split(" ")[i]!, w.replace(/_/g, " ")])));
const cross = (...sets: Row[][]): Row[] => sets.reduce((all, set) => all.flatMap((a) => set.map((b) => ({ ...a, ...b }))), [{}] as Row[]);
/** Every frame with every row; a frame whose slot a row lacks is skipped. */
const fill = (rows: Row[], frames: string): string[] =>
  frames.split("\n").map((f) => f.trim()).filter(Boolean).flatMap((f) => rows.flatMap((r) => {
    const out = f.replace(/\{(\w+)\}/g, (all, k: string) => r[k] ?? all);
    return out.includes("{") ? [] : [out[0]!.toUpperCase() + out.slice(1)];
  }));

const plural = (n: string) => (/(?:s|x|ch|sh)$/.test(n) ? `${n}es` : /[^aeiou]y$/.test(n) ? `${n.slice(0, -1)}ies` : `${n}s`);
const a = (n: string) => (/^(?:[aeio]|um|hour)/.test(n) && !/^(?:eu|one)/.test(n) ? `an ${n}` : `a ${n}`);
const s3 = (v: string) => (/(?:s|x|ch|sh|o)$/.test(v) ? `${v}es` : /[^aeiou]y$/.test(v) ? `${v.slice(0, -1)}ies` : `${v}s`);

function en(): string[] {
  const things = words("book bag phone car bike key ticket chair table hat shirt umbrella apple egg computer photo picture letter map cup box bed lamp door window orange banana jacket").map((r) => ({ ...r, a: a(r.n!), p: plural(r.n!) }));
  const verbs = words("work live eat drink sleep study cook walk read write drive play wash clean open close help call listen learn wait start finish dry warm", "v").map((r) => ({ ...r, s: s3(r.v!) }));
  const past = forms("v p", "work worked|walk walked|play played|cook cooked|clean cleaned|call called|start started|finish finished|wait waited|study studied|eat ate|sleep slept|go went|come came|drink drank");
  const nums = words("two three four five seven eight nine ten eleven twelve", "k");
  const days = words("Monday Tuesday Wednesday Thursday Friday Saturday Sunday", "d");
  return [
    ...fill(things, "I have {a}.\nI have the {n}.\nI have my {n}.\nThis is {a}.\nThis is the {n}.\nThese are my {p}.\nI have two {p}.\nI have many {p}.\nThe {n} is here.\nThe {p} are here.\nWhere is the {n}?\nWhere are the {p}?\nI need {a}.\nI need a new {n}.\nThere is {a} here.\nThere are two {p} here.\nI like the {n}.\nI like {p}.\nThe {n} is new.\nThe {p} are new.\nI want {a} and a pen.\nThe number of {p} is ten.\nOne of the {p} is new."),
    ...fill(verbs, "I {v} every day.\nThey {v} at nine.\nWe {v} here.\nHe {s} every day.\nShe {s} at nine.\nIt {s} at nine.\nMy mother {s} here.\nHe does not {v}.\nI do not {v}.\nDoes he {v}?\nDo you {v}?\nDo they {v} every day?\nHe can {v}.\nHe will {v} at nine.\nI want to {v}.\nHe has to {v}.\nPlease {v} here.\nLet's {v}.\nDid she {v}?\nHe did not {v}.\nWhat does he {v}?\nThey always {v} here.\nShe always {s} here.\nWe {v} on Monday.\nThe people here {v} every day.\nThe man here {s} every day.\nI see him {v} every day.\nHelp me {v}."),
    ...fill(past, "Yesterday I {p}.\nI {p} yesterday.\nI {p} last night.\nHe {p} last week.\nI {v} every day.\nI {v} more than last year.\nDid you {v} yesterday?\nI did not {v} yesterday.\nWe {p} two days ago.\nToday I {v}.\nThe people who came yesterday {v} here."),
    ...fill(words("open closed clean dry warm empty cool free clear busy cheap big good new tired happy cold hot late ready").map((r) => ({ j: r.n! })), "The shop is {j}.\nThe shops are {j}.\nThey are {j}.\nIt is {j}.\nThe shop was {j} yesterday.\nIt is {j} at nine.\nThey are {j} at nine.\nIs it {j}?\nIt is very {j}.\nThe room is not {j}.\nIt is {j} today."),
    ...fill(words("open close clean dry warm empty cool free clear", "v"), "The shops {v} at nine.\nThey {v} at nine.\nThey {v} the room.\nWe {v} it."),
    ...fill(words("open closed clean dry warm empty").map((r) => ({ j: r.n! })), "Keep the window {j}.\nLeave the door {j}.\nI like the room {j}."),
    ...fill(cross(nums, words("minute hour day week", "u").map((r) => ({ ...r, us: `${r.u}s` }))), "It takes {k} {us}.\nIt is a {k}-{u} walk.\nIt is a {k}-{u} trip.\nCome back in {k} {us}.\nI work {k} {us}.\nI waited for {k} {us}.\n{k} {us} ago I was here."),
    ...fill(nums, "I get up at {k}.\nThe bus leaves in {k} minutes.\nI will be back in {k}.\nWe have room {k}.\nBus {k} goes to the airport.\nBus {k} stops here.\nRoom {k} is upstairs.\nThe train at {k} leaves from here.\nThe last bus is at {k}.\nThe last bus was at {k}.\nIt is {k} o'clock.\nI am {k}.\nI have {k}.\nMeet me at {k} on Monday.\nThe bus is number {k}.\nLesson {k} is easy.\nPlatform {k} is here."),
    ...fill(days, "I work on {d}.\nI work on {d} morning.\nSee you next {d}.\nI came last {d}.\n{d} is my day off.\nI start this {d}.\nThe shop is open on {d}.\nThe shops are open on {d}.\nThe shops open on {d}.\nI work every {d}.\nI work from {d}."),
    ...fill(words("exercises sports homework dishes laundry work"), "I do {n} every day.\nHe does {n} every day.\nShe does {n}.\nThey do {n} at home."),
    ...fill(words("exercise sport homework"), "I do {n} every day.\nShe does {n}."),
    ...fill(words("father mother brother sister teacher friend"), "He is like his {n}.\nHe likes his {n}.\nMy {n} is here.\nMy {n} was here yesterday.\nShe is my {n}.\nMy {n} is like me.\nMy {n} likes me.\nWe are like {n} and son."),
    ...fill(words("bus train name week day time shop lesson"), "The last {n} is good.\nThe last {n} was good.\nMy last {n} is good."),
    ...fill(words("tired closed married interested worried"), "I was {n} yesterday.\nHe was {n} last week.\nThey were {n} last year."),
  ];
}

const DE_WEAK = /^(?:Student|Polizist|Mensch|Herr|Nachbar|Name|Tourist|Patient|Präsident|Kunde|Junge|Kollege|Praktikant|Gedanke|Bauer|Held|Bär|Löwe|Affe|Hase|Elefant)$|e$/;
function de(): string[] {
  const m = nouns("de", null, "masculine", DE_WEAK), f = nouns("de", null, "feminine"), n = nouns("de", null, "neuter");
  const verbs = forms("ich du er wir ihr p", "lerne lernst lernt lernen lernt gelernt|arbeite arbeitest arbeitet arbeiten arbeitet gearbeitet|wohne wohnst wohnt wohnen wohnt gewohnt|komme kommst kommt kommen kommt|spiele spielst spielt spielen spielt gespielt|koche kochst kocht kochen kocht gekocht|kaufe kaufst kauft kaufen kauft gekauft|esse isst isst essen esst gegessen|trinke trinkst trinkt trinken trinkt getrunken|spreche sprichst spricht sprechen sprecht gesprochen|lese liest liest lesen lest gelesen|schlafe schläfst schläft schlafen schlaft geschlafen|gehe gehst geht gehen geht|fahre fährst fährt fahren fahrt|heiße heißt heißt heißen heißt|mache machst macht machen macht gemacht");
  const cities = words("Berlin Hamburg Köln München Bonn Hanoi Vietnam Deutschland", "c");
  const nums = words("zwei drei vier fünf sechs sieben acht neun zehn elf zwölf", "k");
  return [
    ...fill(m, "Das ist der {n}.\nDas ist ein {n}.\nDas ist kein {n}.\nDas ist nicht der {n}.\nIch sehe den {n}.\nIch sehe einen {n}.\nIch habe keinen {n}.\nWir brauchen einen {n}.\nDer {n} ist da.\nDen {n} sehe ich.\nWo ist der {n}?\nHier ist der {n}.\nIch komme mit dem {n}.\nMein {n} ist gut.\nIch sehe den {n} nicht."),
    ...fill(f, "Das ist die {n}.\nDas ist eine {n}.\nDas ist keine {n}.\nDas ist nicht die {n}.\nIch sehe die {n}.\nIch sehe eine {n}.\nIch habe keine {n}.\nDie {n} ist da.\nWo ist die {n}?\nIch komme mit der {n}.\nIch bin in der {n}.\nIch gehe in die {n}.\nDie Farbe der {n} ist gut.\nIch sehe die {n} nicht."),
    ...fill(n, "Das ist das {n}.\nDas ist ein {n}.\nDas ist kein {n}.\nDas ist nicht das {n}.\nIch sehe das {n}.\nIch sehe ein {n}.\nIch habe kein {n}.\nDas {n} ist da.\nWo ist das {n}?\nIch komme mit dem {n}.\nMein {n} ist gut.\nIch sehe das {n} nicht."),
    ...fill(words("Zimmer Fenster Mädchen Brötchen Messer Schlafzimmer"), "Die {n} sind neu.\nDas {n} ist neu.\nIch sehe die {n}.\nIch sehe das {n}.\nZwei {n} sind neu.\nWo sind die {n}?"),
    ...fill(words("Äpfel Flughäfen Vögel Brüder Väter Gärten Läden Koffer Lehrer Computer Schlüssel Kuchen"), "Die {n} sind da.\nWo sind die {n}?\nIch sehe die {n}.\nZwei {n} sind da.\nHier sind die {n}."),
    ...fill(verbs, "Ich {ich}.\nDu {du}.\nEr {er}.\nSie {er}.\nSie {wir}.\nWir {wir}.\nIhr {ihr}.\nHeute {ich} ich.\nHeute {er} er.\nHeute {er} sie.\nHeute {wir} sie.\nHeute {wir} Sie.\nHeute {ihr} ihr.\nHeute {wir} wir.\n{wir} Sie heute?\n{du} du heute?\nIch {ich} auch.\nIch {ich} nicht.\nIch kann heute {wir}.\nEr muss {wir}.\nEr muss jeden Tag {wir}.\nEr muss {wir} jeden Tag.\nEr muss {wir} heute Abend.\nEr muss {wir} morgen.\nIch kann {wir} nächste Woche.\nIch muss {wir}, ja.\nWir {wir} hier.\nMorgen {wir} wir hier.\nUm acht Uhr {er} er.\nEr {er} um acht Uhr.\nHeute {er} er nicht.\nIch {ich} heute.\nKann er {wir}?\nWarum {er} er?\nEr {er} gern.\nHat er {p}?\nIch habe {p}.\nIch habe heute {p}.\nIch will {wir}.\nIch habe viel {p}."),
    ...fill(cities, "Ich komme aus {c}.\nIch komme von {c}.\nIch fahre nach {c}.\nIch fahre in {c}.\nIch wohne in {c}.\nIch bin in {c}.\nIch bin aus {c}.\nDer Zug fährt nach {c}.\nDer Zug kommt aus {c}.\nWir arbeiten in {c}.\nIch bin nach {c} gefahren.\nIch fahre durch {c}.\nIch komme nach {c}."),
    ...fill(nums, "Ich komme um {k}.\nIch habe {k}.\nDas sind {k}.\nWir sind {k}.\nMein Sohn ist {k}.\nIch habe {k} Kinder.\nZimmer {k} ist hier.\nEs ist {k} Uhr.\nIch bin {k} Jahre alt."),
    ...fill(words("Deutsch Englisch Vietnamesisch Fußball Gitarre Auto Tennis Musik"), "Ich mag {n}.\nIch lerne {n}.\nIch lerne nicht {n}.\nIch lerne kein {n}.\nIch lerne heute {n}."),
    ...fill(words("Deutsch Englisch Vietnamesisch"), "Ich spreche {n}.\nIch spreche nicht {n}.\nIch spreche kein {n}.\nIch kann {n}.\nIch kann kein {n}.\nIch kann {n} sprechen."),
    ...fill(words("Anna Lan Minh Berlin Hanoi"), "Das ist {n}.\nDas ist nicht {n}.\nIch bin {n}.\nIch bin nicht {n}."),
    ...fill(words("Bus Auto Zug Fahrrad Taxi"), "Ich habe den {n} gesehen.\nIch bin mit dem {n} gefahren.\nIch bin mit dem {n} gekommen."),
    ...fill(words("Auto Taxi Fahrrad"), "Ich habe das {n} gefahren.\nIch bin das {n} gefahren.\nIch bin {n} gefahren."),
  ];
}

const ROM = "home places food clothing travel shopping animals everyday school technology family people body";
function es(): string[] {
  const m = nouns("es", ROM, "masculine", /(?:s|x)$|^(?:gente|padres|abuelos)/), f = nouns("es", ROM, "feminine", /^h?[aá]|s$|^(?:gente|foto|moto|radio)$/);
  const pl = (rows: Row[]): Row[] => rows.map((r): Row => ({ ...r, p: /[aeiouáéó]$/.test(r.n!) ? `${r.n}s` : /z$/.test(r.n!) ? `${r.n!.slice(0, -1)}ces` : /ión$/.test(r.n!) ? `${r.n!.slice(0, -3)}iones` : /[lrdj]$/.test(r.n!) && !/[áéíóú][^aeiou]+$/.test(r.n!) ? `${r.n}es` : undefined! })).map((r) => (r.p ? r : { n: r.n! }));
  const verbs = forms("yo tu el nos ellos inf p1 p3", "como comes come comemos comen comer comí comió|bebo bebes bebe bebemos beben beber bebí bebió|vivo vives vive vivimos viven vivir viví vivió|hablo hablas habla hablamos hablan hablar hablé habló|trabajo trabajas trabaja trabajamos trabajan trabajar trabajé trabajó|estudio estudias estudia estudiamos estudian estudiar estudié estudió|compro compras compra compramos compran comprar compré compró|ceno cenas cena cenamos cenan cenar cené cenó|camino caminas camina caminamos caminan caminar caminé caminó|viajo viajas viaja viajamos viajan viajar viajé viajó|toco tocas toca tocamos tocan tocar toqué tocó");
  const nums = words("dos tres cuatro cinco seis siete ocho nueve diez veinte", "k");
  const adj = forms("m f", "rojo roja|blanco blanca|negro negra|bueno buena|malo mala|alto alta|bajo baja|pequeño pequeña|nuevo nueva|viejo vieja|caro cara|barato barata|bonito bonita|frío fría");
  return [
    ...fill(pl(m), "El {n} está aquí.\nLos {p} están aquí.\nTengo un {n}.\nTengo el {n}.\nTengo dos {p}.\nEs un {n}.\nEs mi {n}.\nHay un {n}.\nHay un {n} aquí.\n¿Dónde está el {n}?\nVeo el {n}.\nMe gusta el {n}.\nMe gustó el {n}.\nMe gustan los {p}.\nVoy al {n}.\nEl color del {n} es bonito.\nUn {n} es suficiente.\nMis {p} están aquí."),
    ...fill(pl(f), "La {n} está aquí.\nLas {p} están aquí.\nTengo una {n}.\nTengo la {n}.\nTengo dos {p}.\nEs una {n}.\nEs mi {n}.\nHay una {n}.\nHay una {n} aquí.\n¿Dónde está la {n}?\nVeo la {n}.\nMe gusta la {n}.\nMe gustó la {n}.\nMe gustan las {p}.\nVoy a la {n}.\nEl color de la {n} es bonito.\nMis {p} están aquí."),
    ...fill(verbs, "Yo {yo} hoy.\nTú {tu} hoy.\nÉl {el} hoy.\nElla {el} hoy.\nUsted {el} hoy.\nNosotros {nos} hoy.\nEllos {ellos} hoy.\nMi madre {el} hoy.\nCon ella {yo} mucho.\nCon él {yo} mucho.\nCon ella {el} mucho.\nA las ocho {el} en casa.\nA las ocho {tu} en casa.\nA las ocho {yo} en casa.\nA las ocho y veinte {el} en casa.\nA las ocho y veinte {tu} en casa.\nEl día dos {el} en casa.\nEl día dos {tu} en casa.\nVoy a {inf}.\nVoy a {inf} hoy.\nMe gusta {inf}.\nQuiero {inf}.\nYo {p1} ayer.\nÉl {p3} ayer.\nElla {p3} ayer.\nMi madre {p3} ayer.\nPara ella {yo} mucho.\nPuede {inf}.\nElla puede {inf}.\nPara mí {inf} es bueno.\nLa clase dos {el} mucho."),
    ...fill(nums, "Tengo {k}.\nSon las {k}.\nTengo {k} años.\nEstán las {k}.\nVivo en la calle {k}.\nLa habitación {k} es grande.\nHace {k} años.\nSoy de los {k}.\nSomos {k}."),
    ...fill(adj, "El libro es {m}.\nLa casa es {f}.\nEs un libro {m}.\nEs una casa {f}.\nLa casa del libro {m} es {f}.\nEl libro de la casa {f} es {m}.\nUna casa de color {m}.\nEl gato y la casa son {m}s.\nLas casas son {f}s.\nLos libros son {m}s."),
    ...fill(words("playa ciudad casa tienda calle estación"), "En la {n} hace frío.\nEn la {n} hace mucho frío.\nEn la {n} hace calor.\nLa {n} es fría.\nLa {n} está fría.\nEn la {n} tengo frío."),
    ...fill(words("fiesta clase reunión comida"), "La {n} es en el hotel.\nLa {n} es en mi casa.\nLa {n} es buena.\nLa {n} es a las ocho.\nLa {n} está en el hotel."),
    ...fill(words("puerta tienda farmacia"), "La {n} está cerrada.\nLa {n} es cerrada por la noche.\nLa {n} está abierta.\nLa {n} es abierta por Ana."),
    ...fill(words("Vietnam España Hanoi Madrid"), "Soy de {n}.\nEstoy en {n}.\nVengo de {n}.\nYo vengo de {n}.\nMi padre es de {n}.\nMi padre está en {n}.\nVoy a {n}."),
    ...fill(words("perro gato hotel banco"), "Está el {n}.\nHay un {n} cerca.\nEl {n} está cerca.\nEs un {n} cerca de mi casa.\nTiene un {n} cerca.\nTiene un {n}.\nHay un {n}."),
    ...fill(words("me te le nos les", "o"), "{o} gusta el café.\n{o} gustan los gatos.\n{o} gusta mucho.\n{o} gusto mucho.\n{o} gusta el café y el té.\n{o} gustan el café y el té.\n{o} gusta bailar.\n{o} gustó el café.\n{o} gustó la casa.\n{o} gustó bailar.\n{o} gustaron los gatos."),
  ];
}

const IT_IL = /^(?:[aeiouhàèéìòù]|s[^aeiou]|z|gn|ps|x|y|pn)/i;
function it(): string[] {
  const plain = (g: string) => nouns("it", ROM, g, IT_IL).filter((r) => !/(?:i|à|ù)$/.test(r.n!) && !/^(?:gente|insegnante|cantante)$/.test(r.n!));
  const pl = (rows: Row[], fem: boolean) => rows.map((r) => (/[bcfglmnprstvdz][oe]$/.test(r.n!) && !/[cg][oe]$|[aeiou]o$|(?:mano|uomo|radio|foto|auto|moto|euro)$/.test(r.n!) ? { ...r, p: `${r.n!.slice(0, -1)}i` } : fem && /[bdflmnprstvz]a$/.test(r.n!) ? { ...r, p: `${r.n!.slice(0, -1)}e` } : r));
  const verbs = forms("io tu lui noi loro inf pp", "abito abiti abita abitiamo abitano abitare abitato|parlo parli parla parliamo parlano parlare parlato|lavoro lavori lavora lavoriamo lavorano lavorare lavorato|mangio mangi mangia mangiamo mangiano mangiare mangiato|compro compri compra compriamo comprano comprare comprato|studio studi studia studiamo studiano studiare studiato|prendo prendi prende prendiamo prendono prendere preso|leggo leggi legge leggiamo leggono leggere letto|dormo dormi dorme dormiamo dormono dormire dormito|cammino cammini cammina camminiamo camminano camminare camminato|gioco giochi gioca giochiamo giocano giocare giocato");
  const nums = words("due tre quattro cinque sei sette otto nove dieci venti", "k");
  const adj = forms("m f mp fp", "rosso rossa rossi rosse|nero nera neri nere|nuovo nuova nuovi nuove|piccolo piccola piccoli piccole|alto alta alti alte|bello bella belli belle|buono buona buoni buone|caldo calda caldi calde|freddo fredda freddi fredde|bianco bianca bianchi bianche|caro cara cari care");
  return [
    ...fill(pl(plain("masculine"), false), "Il {n} è qui.\nI {p} sono qui.\nHo un {n}.\nHo il {n}.\nHo due {p}.\nÈ un {n}.\nÈ il mio {n}.\nC'è un {n}.\nC'è il {n}.\nCi sono due {p}.\nDov'è il {n}?\nMi piace il {n}.\nMi piacciono i {p}.\nIl mio {n} è qui.\nHa un {n}.\nHanno due {p}."),
    ...fill(pl(plain("feminine"), true), "La {n} è qui.\nLe {p} sono qui.\nHo una {n}.\nHo la {n}.\nHo due {p}.\nÈ una {n}.\nÈ la mia {n}.\nC'è una {n}.\nC'è la {n}.\nCi sono due {p}.\nDov'è la {n}?\nMi piace la {n}.\nMi piacciono le {p}.\nLa mia {n} è qui.\nHa una {n}.\nHanno due {p}."),
    ...fill(words("insegnante artista autista assistente atleta cantante amante"), "Sono un {n}.\nSono un'{n}.\nÈ un {n}.\nÈ un'{n}.\nLei è un'{n}.\nLui è un {n}.\nConosco un {n}.\nConosco un'{n}.\nConosco l'{n}."),
    ...fill(words("amica ora arancia isola idea insalata infermiera"), "Ho un'{n}.\nHo l'{n}.\nC'è un'{n}.\nÈ un'{n}."),
    ...fill(words("amico anno albergo ospedale ufficio aereo orologio indirizzo"), "Ho un {n}.\nHo l'{n}.\nC'è un {n}.\nÈ un {n}."),
    ...fill(verbs, "Io {io} oggi.\nTu {tu} oggi.\nLui {lui} oggi.\nLei {lui} oggi.\nNoi {noi} oggi.\nLoro {loro} oggi.\nMia madre {lui} oggi.\nIl ragazzo {lui} oggi.\nMarco {lui} oggi.\nMarco, {tu} oggi?\nCon lei {io} molto.\nCon lui {io} molto.\nCon lei {lui} molto.\nAlle otto {lui} il treno.\nAlle otto {tu} il treno.\nAlle otto e venti {lui} il treno.\nAlle otto e venti {tu} il treno.\nAlle due e dieci {lui}.\nAlle due e dieci {tu}.\nIl treno delle nove {lui}.\nMi piace {inf}.\nVoglio {inf}.\nDevo {inf}.\nLui può {inf}.\nHo {pp}.\nHa {pp}.\nHa {pp} molto.\nVoglio {inf} oggi.\nÈ importante {inf}.\nÈ bello {inf}.\nPer lei {io} molto."),
    ...fill(nums, "Ho {k} anni.\nSono {k} anni.\nHa {k} anni.\nHanno {k} anni.\nSono le {k}.\nSiamo in {k}.\nSono {k}.\nHo {k}.\nLa camera {k} è bella.\nIl treno delle {k} arriva.\nIl treno delle {k} parte.\nCi sono {k} letti.\nHanno {k} letti.\nSono {k} letti."),
    ...fill(adj, "Il libro è {m}.\nLa casa è {f}.\nI libri sono {mp}.\nLe case sono {fp}.\nÈ un libro {m}.\nÈ una casa {f}.\nUna casa di colore {m}.\nIl gatto e la casa sono {mp}.\nLa casa del libro {m} è {f}."),
    ...fill(words("sera mattina notte domenica"), "La {n} fa freddo.\nLa {n} fa molto freddo.\nLa {n} fa caldo.\nLa {n} è freddo.\nLa {n} è fredda.\nLa {n} ho freddo.\nLa {n} lavoro."),
    ...fill(words("bambina ragazza signora nonna"), "La {n} ha freddo.\nLa {n} ha caldo.\nLa {n} è fredda.\nLa {n} ha fame.\nLa {n} ha un anno."),
    ...fill(words("mi ti gli le ci vi", "o"), "{o} piace la pizza.\n{o} piacciono i gatti.\n{o} piace la pizza e il gelato.\n{o} piacciono la pizza e il gelato.\n{o} piace il gelato.\n{o} piaccio.\n{o} piace cantare.\n{o} piaccio molto.\n{o} piace molto.\n{o} piacciono molto."),
    ...fill(words("amico nome bambino gatto"), "Mio {n} è qui.\nIl {n} è mangiato.\nIl {n} ha mangiato."),
    ...fill(words("pizza torta mela"), "La {n} è mangiata.\nHo mangiato la {n}.\nLa {n} è stata mangiata.\nMarco porta la {n}.\nMarco la porta.\nIo la mangio.\nIo lo mangio."),
  ];
}

function fr(): string[] {
  const m = nouns("fr", null, "masculine", /^[aeiouhéèêâîôœy]/i), f = nouns("fr", null, "feminine", /^[aeiouhéèêâîôœy]/i);
  const verbs = forms("je tu nous vous ils inf pp", "parle parles parlons parlez parlent parler parlé|mange manges mangeons mangez mangent manger mangé|regarde regardes regardons regardez regardent regarder regardé|cherche cherches cherchons cherchez cherchent chercher cherché|travaille travailles travaillons travaillez travaillent travailler travaillé|joue joues jouons jouez jouent jouer joué|marche marches marchons marchez marchent marcher marché");
  const nums = words("deux trois quatre cinq six sept huit neuf dix vingt", "k");
  return [
    ...fill(m, "Le {n} est ici.\nUn {n} est ici.\nC'est le {n}.\nC'est un {n}.\nC'est mon {n}.\nJ'ai un {n}.\nJ'ai le {n}.\nJe n'ai pas le {n}.\nOù est le {n} ?\nJe vois ce {n}.\nJ'aime le {n}.\nIl y a un {n}.\nLe prix du {n} est bon."),
    ...fill(f, "La {n} est ici.\nUne {n} est ici.\nC'est la {n}.\nC'est une {n}.\nC'est ma {n}.\nJ'ai une {n}.\nJ'ai la {n}.\nJe n'ai pas la {n}.\nOù est la {n} ?\nJe vois cette {n}.\nJ'aime la {n}.\nIl y a une {n}.\nLe prix de la {n} est bon."),
    ...fill(verbs, "Je {je}.\nTu {tu}.\nIl {je}.\nElle {je}.\nNous {nous}.\nVous {vous}.\nIls {ils}.\nIl {je} avec elle.\nAvec elle je {je}.\nAvec vous je {je}.\nPour nous il {je}.\nJe veux {inf}.\nIl peut {inf}.\nJe vais {inf}.\nVous allez {inf}.\nJ'ai {pp}.\nIl a {pp}.\nVous avez {pp}.\nIl va {inf}.\nJ'aime {inf}.\nMarie {je} ici.\nVous voulez {inf} ?\nÀ vous de {inf}.\nPouvez-vous {inf} ?\n{vous} avec nous."),
    ...fill(nums, "J'ai {k} ans.\nIl est {k} heures.\nJ'ai {k} enfants.\nNous sommes {k}.\nLe train de {k} heures est là.\nVingt et un.\nVingt-{k}."),
    ...fill(forms("p v", "monté monter|rentré rentrer|sorti sortir|descendu descendre|passé passer"), "Je suis {p}.\nJ'ai {p} la valise.\nIl est {p}.\nIl a {p} la valise."),
    ...fill(words("fait pris vu fini fermé perdu écouté regardé"), "C'est {n}.\nIl est {n}.\nIl a {n}.\nElle a {n}."),
    ...fill(words("livre tour mode poste voile"), "Voici le {n}.\nVoici la {n}.\nJ'aime le {n}.\nJ'aime la {n}.\nUn {n}.\nUne {n}."),
    ...fill(words("collègue élève secrétaire ami"), "C'est mon {n}.\nMon {n} est ici.\nMon {n} est petit."),
    ...fill(words("collègue élève secrétaire amie"), "Mon {n} est petite.\nUne {n} est ici."),
    ...fill(words("Marie Lan elle", "s"), "{s} est petite.\n{s} est grande.\n{s} est contente.\n{s} a trente ans.\n{s} est française."),
    ...fill(words("Paul Minh il", "s"), "{s} est petit.\n{s} est grand.\n{s} est content.\n{s} a trente ans.\n{s} est français."),
  ];
}

/** "(o) carro novo": the plural of a word in the shapes the course teaches; undefined where a rule cannot say it. */
const ptPlural = (n: string): string | undefined => (/[aeiouáéóôãê]$/.test(n) && !/ão$/.test(n) ? `${n}s` : /m$/.test(n) ? `${n.slice(0, -1)}ns` : /[rz]$/.test(n) ? `${n}es` : /[ae]l$/.test(n) ? `${n.slice(0, -2)}${n.endsWith("al") ? "a" : "é"}is` : /ção$/.test(n) ? `${n.slice(0, -2)}ões` : undefined);
function pt(): string[] {
  const pl = (rows: Row[]): Row[] => rows.map((r) => { const p = ptPlural(r.n!); return p === undefined ? r : { ...r, p }; });
  const m = pl(nouns("pt", ROM, "masculine", /s$|^(?:sangue|calor|ladrão|chão|ovo|autocarro|comboio|telemóvel|frigorífico|talho|sumo)$/)), f = pl(nouns("pt", ROM, "feminine", /s$|^(?:gripe|tosse|chávena|paragem|vó|dona)$/));
  const verbs = forms("eu ele nos eles inf p1 p3 g", "moro mora moramos moram morar morei morou morando|falo fala falamos falam falar falei falou falando|trabalho trabalha trabalhamos trabalham trabalhar trabalhei trabalhou trabalhando|estudo estuda estudamos estudam estudar estudei estudou estudando|compro compra compramos compram comprar comprei comprou comprando|cozinho cozinha cozinhamos cozinham cozinhar cozinhei cozinhou cozinhando|canto canta cantamos cantam cantar cantei cantou cantando|nado nada nadamos nadam nadar nadei nadou nadando|viajo viaja viajamos viajam viajar viajei viajou viajando|jogo joga jogamos jogam jogar joguei jogou jogando|danço dança dançamos dançam dançar dancei dançou dançando|como come comemos comem comer comi comeu comendo|bebo bebe bebemos bebem beber bebi bebeu bebendo|aprendo aprende aprendemos aprendem aprender aprendi aprendeu aprendendo|escrevo escreve escrevemos escrevem escrever escrevi escreveu escrevendo|corro corre corremos correm correr corri correu correndo|durmo dorme dormimos dormem dormir dormi dormiu dormindo|saio sai saímos saem sair saí saiu saindo");
  const who = words("Meu_pai Minha_mãe O_menino A_mulher", "w");
  const nums = words("dois três quatro cinco seis sete oito nove dez vinte", "k");
  const adj = forms("m f", "novo nova|velho velha|bonito bonita|pequeno pequena|branco branca|preto preta|vermelho vermelha|amarelo amarela|alto alta|baixo baixa|caro cara|barato barata|limpo limpa|sujo suja|cheio cheia|vazio vazia|aberto aberta|fechado fechada|pronto pronta|antigo antiga|molhado molhada");
  return [
    ...fill(m, "O {n} está aqui.\nOs {p} estão aqui.\nEu tenho um {n}.\nTenho o {n}.\nTenho dois {p}.\nÉ um {n}.\nÉ o meu {n}.\nÉ meu {n}.\nTem um {n} aqui.\nOnde está o {n}?\nEu gosto do {n}.\nEu gosto deste {n}.\nEste {n} é bom.\nA cor do {n} é bonita.\nEstá no {n}.\nQuero outro {n}."),
    ...fill(f, "A {n} está aqui.\nAs {p} estão aqui.\nEu tenho uma {n}.\nTenho a {n}.\nTenho duas {p}.\nÉ uma {n}.\nÉ a minha {n}.\nÉ minha {n}.\nTem uma {n} aqui.\nOnde está a {n}?\nEu gosto da {n}.\nEu gosto desta {n}.\nEsta {n} é boa.\nA cor da {n} é bonita.\nEstá na {n}.\nQuero outra {n}."),
    ...fill(verbs, "Eu {eu} hoje.\nVocê {ele} hoje.\nEle {ele} hoje.\nEla {ele} hoje.\nNós {nos} hoje.\nA gente {ele} hoje.\nVocês {eles} hoje.\nEles {eles} hoje.\nMeu pai {ele} hoje.\nMinha mãe {ele} hoje.\n{eu} hoje.\n{nos} hoje.\nCom ela {eu} muito.\nCom ela {ele} muito.\nCom você {eu} muito.\nPara ele {inf} é bom.\nComo ela, {eu} muito.\nEle e eu {nos} hoje.\nMinha mãe e eu {nos} hoje.\nMeu pai e minha mãe {eles} hoje.\nEu {p1} ontem.\nEle {p3} ontem.\nEla {p3} hoje.\nEu {p1} hoje.\nEstou {g}.\nEle está {g}.\nEla está {g} em casa.\nEstou a {inf}.\nEle está a {inf}.\nEla, {g}, não ouve nada.\nTu {ele} hoje.\nTu {ele}s hoje.\nQuando você {ele}, eu durmo.\nQuando você {inf}, me chame.\nEu vou {inf}.\nVou {inf} hoje.\nEu quero {inf}.\nEla quer {inf}.\nPosso {inf}?\nEu não posso, {eu} hoje.\nEu não posso {inf} hoje.\nEu não quero, {eu} hoje.\nEu não quero {inf} hoje.\nQuando posso, {eu}.\nQuando posso {inf}?\nSe ela quer, {ele}.\nSe ela quer {inf}.\nEla pode, {ele} bem.\nEla pode {inf} bem.\nEu gosto de {inf}.\nGosto de {inf} hoje.\nEla gosta de {inf}.\nAntes de ele {inf}, eu saio.\nMinha filha, {eu} aqui.\nMinha filha {ele} aqui.\nMeu filho, {eu} aqui.\nMeu filho {ele} aqui.\nNão, eu {eu} aqui.\nEu não {eu} aqui.\nEu {eu} não.\n{eu} não, obrigado.\nEla não, {eu} aqui.\nEla não {ele} aqui.\nEla também, {eu} aqui.\nEla também {ele} aqui.\nEu não, {ele} você!"),
    ...fill(nums, "Tenho {k}.\nSão {k} reais.\nTenho {k} anos.\nSão {k} anos.\nSão {k} anos de trabalho.\nEle é {k} anos mais velho.\nEu sou {k} anos mais velho.\nEla está {k} anos mais nova.\nEstou com {k} anos.\nO quarto {k} é grande.\nO ônibus {k} para aqui.\nMoro no andar {k}.\nSomos {k} em casa.\nSomos em {k}.\nQuero {k}, amigo.\nQuero {k} amigos.\nQuero {k}, filha.\nTenho {k}, irmão.\nTenho {k} irmãos.\nO dia {k} é bom."),
    ...fill(cross(nums, who), "{w} tem {k} anos.\n{w} tem {k} livros.\n{w} está com {k} anos."),
    ...fill(adj, "O livro é {m}.\nA casa é {f}.\nO banco está {m}.\nA loja está {f}.\nÉ um livro {m}.\nÉ uma casa {f}.\nQuero um copo {m}.\nQuero uma camisa {f}.\nA casa do livro {m} é {f}.\nUma casa de cor {m}.\nA cor é {m}.\nO gato e a casa são {m}s.\nQuero um casaco e uma camisa {m}s.\nQuero um casaco e uma camisa {f}.\nQuero uma camisa e um casaco {m}s.\nQuero uma camisa e um casaco {m}.\nAs casas são {f}s.\nOs livros são {m}s.\nÀ noite está {m}.\nÀ noite está {f}.\nA noite está {f}.\nMinha filha, está {m}.\nMinha filha está {f}.\nMinha filha, é {m}.\nMinha filha é {f}.\nMeu amigo, está {f}.\nMeu amigo está {m}.\nEla é uma mulher de casaco {m}.\nA gente está {m}.\nA gente está {f}.\nPão é {m}."),
    ...fill(words("cansado cansada doente ocupado ocupada feliz triste").map((r) => ({ j: r.n! })), "Eu sou {j}.\nEu estou {j}.\nHoje eu estou {j}.\nHoje eu sou {j}.\nEle é {j}.\nEle está {j}.\nEla parece {j}.\nEu fico {j}.\nA gente está {j}.\nA gente é {j}."),
    ...fill(words("em_casa no_trabalho na_escola no_hotel na_praia aqui").map((r) => ({ l: r.n! })), "Eu estou {l}.\nEla está {l}.\nA festa é {l}.\nA festa? Ela é {l}.\nEla é {l}.\nO jantar é {l}.\nEle fica {l}.\nComo ele é {l}?\nComo ele está {l}?\nEu trabalho {l}.\nNós somos três {l}.\nNós estamos {l}."),
    ...fill(words("médico professor enfermeiro motorista estudante garçom").map((r) => ({ j: r.n! })), "Eu sou {j}.\nSou {j}.\nEle é {j}.\nEle é um {j}.\nEle é o {j}.\nEle não é {j}.\nEu quero ser {j}.\nEle trabalha como {j}.\nMeu pai é {j}.\nO meu pai é {j}."),
    ...fill(words("professora médica enfermeira advogada"), "Eu sou {n}.\nEu sou a {n}.\nEu sou uma {n}.\nEla é {n}.\nEla é a {n}.\nMinha mãe é {n}.\nA minha mãe é {n}.\nEu falo com a {n}."),
    ...fill(words("fome sede sono medo pressa saudade"), "Estou com {n}.\nEu estou com {n}.\nTenho {n}.\nEu tenho {n}.\nEla está com {n}.\nEla tem {n}.\nTô com {n}.\nEstou sem {n}.\nMeu pai está com {n}."),
    ...fill(words("Brasil Vietnã Japão"), "Eu sou do {n}.\nSou do {n}.\nVenho do {n}.\nMoro no {n}.\nEstou no {n}.\nGosto do {n}.\nVou para o {n}.\nVou ao {n}.\nEle é do {n}.\nEle está no {n}.\nO {n} é bonito."),
    ...fill(words("Hanói São_Paulo Portugal Lisboa"), "Eu sou de {n}.\nVenho de {n}.\nMoro em {n}.\nEstou em {n}.\nVou a {n}.\nVou para {n}.\nGosto de {n}."),
    ...fill(words("mercado banco cinema hotel restaurante centro parque"), "Vou ao {n}.\nVou no {n}.\nVou para o {n}.\nVamos ao {n}.\nVai ao {n}?\nEstou no {n}.\nO {n} fica no centro.\nEu passo pelo {n}.\nTrabalho num {n}.\nTrabalho em um {n}.\nVou de {n} em {n}.\nAntes de o {n} abrir, eu saio.\nEu gosto de o {n} abrir cedo."),
    ...fill(words("praia escola farmácia igreja cidade festa praça"), "Vou à {n}.\nVou na {n}.\nVou para a {n}.\nVamos à {n}.\nEstou na {n}.\nEu passo pela {n}.\nA {n} é bonita.\nÀ {n} vou eu.\nApesar de a {n} abrir, eu fico."),
    ...fill(words("café chá leite música futebol arroz peixe"), "Eu gosto de {n}.\nGosto muito de {n}.\nEla gosta de {n}.\nA gente gosta de {n}.\nNão gosto de {n}.\nCheira a {n}.\nEu gosto com {n}.\nEu adoro {n}.\nAdoro {n}.\nEu amo {n}.\nEu quero {n}.\nTenho bom gosto para {n}."),
    ...fill(words("ajuda visita cozinha compra conta casa", "v"), "Ela o {v}.\nEla a {v}.\nUm {v} e o outro não.\nUma {v} e a outra não.\nEste {v} muito.\nEsta {v} muito.\nQuem {v}?\nO meu {v} bem.\nA minha {v} bem."),
    ...fill(words("senhor pai amigo irmão filho"), "É um {n}.\nÉ uma, {n}.\nQuero este, {n}.\nQuero esta, {n}.\nTenho uma, {n}.\nTenho um {n}.\nEste {n} é bom.\nÉ minha, {n}.\nÉ meu {n}.\nQuero outra, {n}.\nQuero outro {n}.\nEu não, {n}."),
    ...fill(words("senhora mãe amiga irmã filha"), "É uma {n}.\nÉ um, {n}.\nQuero este, {n}.\nQuero esta, {n}.\nTenho um, {n}.\nTenho uma {n}.\nEsta {n} é boa.\nÉ meu, {n}.\nÉ minha {n}.\nQuero outro, {n}.\nQuero outra {n}.\nEu não, {n}."),
    ...fill(words("banana galinha mala"), "Ele é um {n}.\nEla tem uma {n}.\nÉ uma {n}."),
    ...fill(words("leite pão água café vinho", "d"), "Ela dá {d}.\nEle dá {d} ao gato.\nSe ele desse {d}, eu bebia."),
    ...fill(words("ajuda inglês português", "d"), "Nos pedem {d}.\nNós pedimos {d}.\nNos falam em {d}.\nNós falamos em {d}."),
  ];
}

const JA_PLACE = "工場 会社 学校 駅 スーパー 部屋 家 銀行 病院 公園 食堂 寮 レストラン 店 コンビニ 図書館 ホテル 郵便局 デパート 喫茶店 教室";
function ja(): string[] {
  const place = words(JA_PLACE, "p"), food = nouns("ja", "food").filter((r) => !/^(?:はし|スプーン|お皿|コップ|メニュー|味|フォーク|ナイフ|ちゃわん|カップ|料理|塩|砂糖|しょうゆ|バター|朝ご飯|昼ご飯|晩ご飯)$/.test(r.n!));
  const things = nouns("ja", "home technology clothing travel").filter((r) => !/^(?:家|うち|アパート|寮|部屋|駅|空港|電気|家賃|近所|庭|住所|お風呂|シャワー|玄関|階段|台所|ごみ)$/.test(r.n!));
  const people = nouns("ja", "people family").filter((r) => !/^(?:名前|約束|大勢|家庭|田中|木村)$/.test(r.n!));
  const kin = words("子供 兄 姉 弟 妹 兄弟 息子 娘 妻 夫 家族", "k");
  const verbs = words("食べます 飲みます 買います 働きます 勉強します 遊びます 寝ます 待ちます 休みます 話します 作ります 会います", "v").map((r) => ({ ...r, t: r.v!.replace("ます", "ました"), n: r.v!.replace("ます", "ません"), nt: r.v!.replace("ます", "ませんでした") }));
  const day = words("今日 明日 昨日 毎日 毎朝 毎晩 来週 先週 今週 月曜日 日曜日", "d"), hour = words("7時 8時半 9時 十時 月曜日 日曜日 金曜日", "h");
  const adj = words("赤 青 白 黒 大き 小さ 高 安 新し 古 重 軽 長 短 寒 暑 広 狭 忙し おいし 若 明る 難し 楽し", "i"), na = words("静か 有名 元気 親切 暇 きれい 便利 にぎやか 大切", "a");
  return [
    ...fill(cross(place, verbs), "{p}で{v}。\n{p}で{n}。\n{p}で{t}。\n{p}から{v}。\n{p}は{v}。"),
    ...fill(place, "{p}へ行きます。\n{p}に行きます。\n{p}まで行きます。\n{p}から来ました。\n{p}にいます。\n{p}があります。\n{p}で会議があります。\n{p}でパーティーがあります。\n{p}で仕事があります。\n{p}に本があります。\n{p}に犬がいます。\n{p}に子供がいます。\n{p}は近くにあります。\n{p}を作りました。\n{p}を買います。\n{p}に電話をかけます。\n{p}が休みです。\n会議は{p}であります。\n{p}へ帰ります。\n{p}に入ります。\n{p}を出ます。\n{p}に買い物に行きます。\n{p}でパンを買います。\n{p}がパンを買います。\n{p}にパンを買います。\n{p}の人が来ます。\n{p}に部長がいます。\nここは有名な{p}です。\n静かな{p}です。\n{p}で寝ます。\n{p}に寝ます。"),
    ...fill(food, "{n}を食べます。\n{n}を作ります。\n{n}で作ります。\n{n}が好きです。\n{n}がおいしいです。\n{n}があります。\n{n}を買います。\n{n}を飲みます。\n{n}は食べます。\n{n}も食べます。\n{n}と食べます。\n{n}の料理です。"),
    ...fill(words("朝ご飯 昼ご飯 晩ご飯"), "{n}に食べます。\n{n}を食べます。"),
    ...fill(words("お弁当 卵 パン 野菜"), "{n}で食べます。\n{n}を食べます。"),
    ...fill(words("音楽 映画 テレビ 本 ラジオ 新聞 パソコン"), "{n}で勉強します。\n{n}を見ます。\n{n}で見ます。\n{n}で聞きます。\n{n}で読みます。\n{n}が好きです。\n{n}で話します。"),
    ...fill(words("日本語 英語 ベトナム語 漢字 ひらがな"), "{n}で話します。\n{n}を話します。\n{n}で読みます。\n{n}を読みます。\n{n}で書きます。\n{n}を書きます。\n{n}が分かります。\n{n}を勉強します。\n{n}で勉強します。"),
    ...fill(things, "{n}があります。\nここに{n}があります。\n{n}はここにあります。\n{n}を買います。\n{n}で行きます。\nわたしの{n}です。\nこれは{n}です。\n部屋に{n}があります。\n友達の{n}です。"),
    ...fill(people, "{n}がいます。\n{n}が二人います。\n{n}が来ます。\n{n}に会います。\n{n}と行きます。\n部屋に{n}がいます。\n{n}はどこにいますか。\n{n}の本です。"),
    ...fill(cross(kin, words("私 わたし 彼 彼女 うち 田中さん 先生 友達", "o")), "{o}には{k}がいます。\n{o}には{k}があります。\n{o}は{k}がいます。\n{o}は{k}があります。\n{o}に{k}がいます。\n{o}には{k}が二人あります。\n{o}には{k}が二人います。\n{o}の{k}です。"),
    ...fill(cross(day, verbs), "{d}から{v}。\n{d}まで{v}。"),
    ...fill(cross(day.filter((r) => !/^(?:昨日|先週)$/.test(r.d!)), verbs), "{d}は{v}。\n{d}{v}。"),
    ...fill(day, "{d}より寒いです。\n今日は{d}より寒いです。\n{d}にします。\n{d}にしましょう。\n{d}になります。\n{d}のパンを食べます。\n{d}から風邪です。\n{d}買ったパンを食べます。\n{d}来た人は先生です。\n{d}はどうですか。\n{d}と同じです。\n{d}の会議は九時です。"),
    ...fill(day.filter((r) => !/^(?:昨日|先週)$/.test(r.d!)), "{d}は休みです。\n{d}行きます。\n{d}は会社へ行きます。"),
    ...fill(words("昨日 先週 先月", "d"), "{d}行きました。\n{d}は寒かったです。\n{d}会った人が来ます。\n{d}まで寒かったです。\n{d}から雨が降っています。\n{d}ほど寒くないです。\n{d}習った漢字が分かります。\n{d}は月曜日です。\n{d}は月曜日でした。\n{d}買ったパンを食べました。\n{d}来た人は先生でした。\n{d}会った人が来ました。\n{d}より寒かったです。\n今日は{d}より寒かったです。\n{d}のパンを食べました。\n{d}から風邪でした。\n{d}ほど寒くなかったです。\n{d}習った漢字が分かりました。"),
    ...fill(hour, "{h}に起きます。\n{h}に行きます。\n{h}から働きます。\n{h}まで働きます。\n{h}で終わります。\n{h}で帰ります。\n{h}に帰ります。\n{h}が始まります。\n{h}です。\n{h}がいいです。\n{h}は休みです。\n{h}にします。\n{h}に来ます。\n{h}までに来ます。"),
    ...fill(words("一日 三日 一か月 二時間 三十分 一週間"), "{n}で行きます。\n{n}で来ます。\n{n}働きます。\n{n}で終わります。\n{n}寝ます。"),
    ...fill(words("一日 三日 五日 三月"), "{n}に行きます。\n{n}に来ます。\n{n}に帰ります。"),
    ...fill(adj, "{i}いです。\n{i}くないです。\n{i}くありません。\n{i}かったです。\n{i}いじゃないですか。\n{i}くないですか。\n{i}いのです。\n{i}い部屋です。\n{i}いのがいいです。\n部屋が{i}いです。\n{i}い人です。\n{i}いかばんです。"),
    ...fill(na, "{a}です。\n{a}な人です。\n{a}な部屋です。\n{a}じゃないです。\n{a}じゃありません。\n{a}でした。\n{a}な町です。\n{a}な所です。"),
    ...fill(words("所 人 店 校 品"), "ここは有名{n}です。\nここは有名な{n}です。"),
  ];
}

/** Korean particles by the last sound. */
const jong = (n: string) => (n.charCodeAt(n.length - 1) - 0xac00) % 28 !== 0;
const kp = (r: Row, k = "n"): Row => ({ ...r, eun: jong(r[k]!) ? "은" : "는", i: jong(r[k]!) ? "이" : "가", eul: jong(r[k]!) ? "을" : "를", gwa: jong(r[k]!) ? "과" : "와", ye: jong(r[k]!) ? "이에요" : "예요" });
function ko(): string[] {
  const hangul = (r: Row) => /^[가-힣]+$/.test(r.n!);
  const all = nouns("ko", null).filter(hangul).map((r) => kp(r));
  const place = words("공장 회사 학교 집 도서관 식당 시장 가게 편의점 병원 은행 방 기숙사 하노이 베트남 한국 사무실 공원 교실 부엌 백화점", "p");
  const food = nouns("ko", "food").filter((r) => hangul(r) && !/^(?:음식|식사|맛|메뉴|숟가락|젓가락|그릇|접시|소금|설탕|간장|점심|도시락)$/.test(r.n!)).map((r) => kp(r));
  const verbs = forms("v p a", "일해요 일했어요 일하는|공부해요 공부했어요 공부하는|먹어요 먹었어요 먹는|만나요 만났어요 만나는|읽어요 읽었어요 읽는|쉬어요 쉬었어요 쉬는|운동해요 운동했어요 운동하는|사요 샀어요 사는|기다려요 기다렸어요 기다리는|가요 갔어요 가는|와요 왔어요 오는|봐요 봤어요 보는");
  const adj = forms("v p a", "추워요 추웠어요 추운|바빠요 바빴어요 바쁜|좋아요 좋았어요 좋은|많아요 많았어요 많은|작아요 작았어요 작은|아파요 아팠어요 아픈|비싸요 비쌌어요 비싼|커요 컸어요 큰|높아요 높았어요 높은|넓어요 넓었어요 넓은");
  const day = words("어제 지난주 오늘 내일 주말", "d");
  const nums = forms("k s", "한 일|두 이|세 삼|네 사|다섯 오|여섯 육|일곱 칠|여덟 팔|아홉 구|열 십");
  return [
    ...fill(all, "{n}{eun} 좋아요.\n{n}{i} 좋아요.\n{n}{i} 있어요.\n{n}{i} 없어요.\n{n}{eul} 좋아해요.\n{n}{eul} 봐요.\n{n}{gwa} 같이 있어요.\n{n}{ye}.\n이건 {n}{ye}.\n{n}{i} 아니에요.\n제 {n}{ye}.\n{n}도 있어요.\n{n}{i} 많이 있어요.\n{n}{i} 필요해요."),
    ...fill(cross(place, verbs), "{p}에서 {v}.\n{p}에서 {p}.\n저는 {p}에서 {v}.").filter((x) => !/([가-힣]+)에서 \1/.test(x)),
    ...fill(place, "{p}에 가요.\n{p}에 와요.\n{p}에서 와요.\n{p}에 있어요.\n{p}에 서 있어요.\n{p}에서 서 있어요.\n{p}에 일이 있어요.\n{p}에 일이 많아요.\n{p}에 일하러 가요.\n{p}에 공부하러 가요.\n{p}에 먹을 것이 있어요.\n{p}에서 회의가 있어요.\n{p}에서 시험이 있어요.\n{p}에서 파티가 있어요.\n{p}에 친구가 있어요.\n{p}에서 친구를 만나요.\n{p}에 전화해요.\n{p}에 일찍 가요.\n{p}에 만날 사람이 있어요.\n{p}에 읽을 책이 있어요.\n{p}에 자주 가요.\n{p}에 사람이 많아요.\n{p}까지 가요.\n{p}에 일요일에 가요.\n{p}에 사 온 빵이 있어요."),
    ...fill(food, "{n}{eul} 먹어요.\n{n}{i} 먹고 싶어요.\n{n}{eul} 먹고 싶어요.\n{n}{i} 맛있어요.\n{n}{eul} 사요.\n{n}{eul} 마셔요.\n{n}{i} 있어요.\n먹는 {n}{i} 맛있어요.\n먹은 {n}{i} 맛있어요.\n{n}{eul} 많이 먹어요.\n{n}{i} 많아요.\n{n}{eul} 맛있게 먹어요."),
    ...fill(cross(day, verbs), "{d}부터 {v}.\n{d}까지 {v}.\n{d}부터 {p}.\n{d}까지 {p}.\n{d} {v}.").filter((x) => !/^(?:어제|지난주) [가-힣]+요\.$/.test(x)),
    ...fill(cross(words("어제 지난주", "d"), verbs), "{d} {p}.\n{d}는 {p}."),
    ...fill(cross(words("어제 지난주", "d"), adj), "오늘은 {d}보다 {p}.\n{d}부터 {p}.\n{d}보다 {p}.\n오늘은 {d}보다 {v}.\n{d}보다 {v}.\n{d}부터 {v}.\n{d}처럼 {v}."),
    ...fill(cross(words("어제 지난주", "d"), words("만난 산 먹은 본 읽은 배운 온", "r"), words("친구가 책이 빵이 사람이 영화가", "o"), words("와요 왔어요 좋아요 좋았어요 있어요 있었어요 맛있어요 맛있었어요", "v")), "{d} {r} {o} {v}."),
    ...fill(adj, "{a} 날씨예요.\n{a} 방이에요.\n{a} 집이에요.\n날씨가 {v}.\n방이 {v}.\n{a} 사람이 있어요.\n오늘은 {a} 날씨예요."),
    ...fill(words("신은 신는 먹은 먹는 읽은 읽는 입은 입는 작은 높은 좋은 앉은 남은 웃는 찾은 찾는 받은 받는", "r"), "{r} 신발이에요.\n{r} 사람이에요.\n{r} 책이에요.\n지금 {r} 사람이 와요."),
    ...fill(nums, "{k} 시예요.\n{k} 명이에요.\n{k} 살이에요.\n{k} 개 주세요.\n{k} 잔 주세요.\n{k} 권 있어요.\n{k} 분이 와요.\n{k} 분 늦어요.\n{s} 분 늦어요.\n{s} 분이에요.\n{s}월이에요.\n{s}일이에요.\n{s} 원이에요.\n{s} 권이에요.\n{s} 번이에요.\n{k} 번 갔어요.\n{s} 층이에요.\n{k} 시간 일해요."),
    ...fill(words("이 그 저", "k"), "{k} 병 주세요.\n{k} 개가 커요.\n{k} 사람이에요.\n{k} 분이에요.\n{k} 시간에 가요.\n{k} 일이 좋아요.\n{k} 번 주에 가요."),
    ...fill(words("버스 택시 기차 지하철").map((r) => kp(r)), "{n}에 타요.\n{n}{eul} 타요.\n{n}로 가요.\n{n}에서 내려요.\n{n}에 책이 있어요.\n{n}{i} 와요."),
    ...fill(words("낙엽을 쓰레기를 돈을"), "{n} 걷어요.\n{n} 모아요."),
    ...fill(words("친구 동생 선생님 어머니").map((r) => kp(r)), "{n}{i} 먹어요.\n{n}{i} 만나요.\n{n}{eul} 만나요.\n{n}{i} 읽어요.\n{n}{i} 봐요.\n{n}{eul} 봐요.\n{n}에게 가요.\n{n}{i} 사요."),
  ];
}

function zh(): string[] {
  const who = words("我 你 他 她 我们 你们 他们", "w"), place = words("家 公司 食堂 学校 工厂 医院 银行 超市 宿舍 商店 图书馆 酒店 饭馆 公园", "p");
  const acts = words("吃饭 学习 工作 上班 休息 睡觉 买东西 看电视 开会 喝咖啡 吃早饭 看书", "v"), time = words("今天 明天 昨天 星期一 星期天 周末 早上 晚上 下午 每天 现在", "t");
  const adj = words("高 大 小 冷 热 贵 便宜 漂亮 忙 累 好 新 旧 干净 重 轻 年轻 热情 远 近 快 慢 辣 可爱", "a");
  const mw = forms("n m", "书 本|词典 本|票 张|桌子 张|照片 张|床 张|地图 张|衣服 件|鞋 双|筷子 双|鱼 条|裤子 条|路 条|河 条|裙子 条|裙子 件|船 条|船 只|鞋 只|手 只|手 双|猫 只|狗 只|狗 条|鸟 只|鸡 只|车 辆|自行车 辆|出租车 辆|人 个|朋友 个|学生 个|苹果 个|包子 个|杯子 个|包 个|椅子 把|椅子 张|水 杯|咖啡 杯|茶 杯|水 瓶|酒 瓶|公司 家|公司 个|银行 家|医院 家|手机 个|手机 部|事 件|事 个|老师 位|老师 个|鸡蛋 个|房间 个|问题 个");
  const nums = words("一 两 三 四 五 六 七 八 九 十", "k");
  return [
    ...fill(cross(who, acts), "{w}在家{v}。\n{w}明天{v}。\n{w}昨天{v}了。\n{w}不{v}。\n{w}没{v}。\n{w}昨天不{v}。\n{w}昨天没{v}。\n{w}明天不{v}。\n昨天{w}不想{v}。\n{w}想{v}。"),
    ...fill(cross(place, acts), "我在{p}{v}。\n我们在{p}{v}。\n他在{p}{v}吗？"),
    ...fill(cross(acts, words("三楼 哪儿 公司 楼上 前边", "p")), "{v}在{p}。\n明天{v}在{p}。\n我们{v}在{p}。").filter((x) => /开会|上班|工作|休息/.test(x)),
    ...fill(cross(time, acts), "我{t}{v}。\n{t}我{v}。\n我们{t}{v}。\n你{t}{v}吗？"),
    ...fill(time, "{t}见。\n{t}我去超市。\n我{t}去超市。\n{t}没课。\n我{t}没课。\n我{t}没事。\n{t}没时间。\n{t}不忙。\n{t}很忙。\n{t}没人。\n我{t}没空。\n我{t}没钱。\n{t}没会。\n会议是{t}。\n会议在{t}。\n{t}的电影。\n我喜欢{t}。"),
    ...fill(place, "{p}在哪儿？\n{p}在对面。\n{p}里有人。\n{p}有人。\n我在{p}。\n我去{p}。\n这是{p}。\n{p}里有书。\n{p}里有洗手间。\n这里是{p}。\n对面是{p}。\n对面有{p}。\n{p}对面有银行。\n{p}是对面。\n前边是{p}。\n我家在{p}旁边。\n{p}里在开会。"),
    ...fill(words("这 那 这里 那里 这儿 右边 左边"), "{n}是哪儿？\n{n}在哪儿？\n洗手间是{n}。\n洗手间在{n}。\n{n}是银行。\n{n}有银行。").filter((x) => !/洗手间.(?:这|那)。/.test(x)),
    ...fill(adj, "他很{a}。\n他不{a}。\n他最{a}。\n他是很{a}。\n他也很{a}。\n他{a}吗？\n这个很{a}。\n这个{a}。\n今天{a}。\n今天很{a}。\n今天是{a}。\n他是{a}。\n这个比那个{a}。\n这个比那个更{a}。\n这个比较{a}。\n{a}的那个。\n这个是{a}的。\n这个太{a}了。\n这个没那个{a}。\n这个比那个{a}很多。\n衣服{a}。\n衣服很{a}。\n房间{a}。\n他今天很{a}。\n他非常{a}。\n这个比赛很{a}。\n他是我朋友，很{a}。"),
    ...fill(cross(nums, mw), "{k}{m}{n}。\n我有{k}{m}{n}。\n我买{k}{m}{n}。\n这{k}{m}{n}。"),
    ...fill(mw, "这{m}{n}。\n那{m}{n}很好。\n我要那{m}{n}。\n第一{m}{n}。\n第二{m}{n}。\n十二{m}{n}。\n二十{m}{n}。\n两{m}{n}。\n哪{m}{n}？\n一{m}新{n}。"),
    ...fill(nums.concat(words("二 十二 二十 一百", "k")), "我的房间是{k}号。\n第{k}课。\n星期{k}。\n今天{k}号。\n{k}楼。").filter((x) => !/两|星期[七八九十一]/.test(x)),
    ...fill(words("手机 书 朋友 衣服 房间 名字 妈妈 爸爸 哥哥 姐姐 弟弟 妹妹 车 护照 老师 同事 公司 孩子"), "我的{n}。\n这是我的{n}。\n我的{n}在哪儿？\n他的{n}很好。\n{n}很好。\n{n}是我的。\n这{n}是我的。\n我有{n}。\n我没有{n}。\n他的{n}大。\n新{n}。\n这是{n}。\n这是新{n}。"),
    ...fill(words("什么 谁 几个 多少"), "你有{n}？\n你要{n}？"),
    ...fill(words("什么 谁 哪儿 几个 多少"), "你知道{n}吗？"),
    ...fill(words("吃 喝 买 看"), "你想{n}点什么吗？\n你想{n}什么？\n你想{n}点什么？\n昨天我不想{n}。\n我不{n}。\n我没{n}。\n我不会{n}。"),
  ];
}

const FRAMES: Record<string, () => string[]> = { de, en, es, fr, it, ja, ko, pt, zh };
/** Right sentences built from the course's words. */
export const neighbours = (lang: string): string[] => [...new Set(FRAMES[lang]!())];

/** Read one by one: a right (or differently wrong) answer, and the key it meets. At least 15 per language. */
export const HAND: Record<string, [said: string, key: string][]> = {
  en: [["I have more work after last week.", "I had more work after last week."], ["I want egg.", "I want an egg."], ["The shops open at nine.", "The shops are open at nine."], ["They open at nine.", "They are open at nine."], ["They clean.", "They are clean."], ["It is open at nine.", "It opens at nine."], ["He is like his father.", "He likes his father."], ["They are like family.", "They like family."], ["The shop was close yesterday.", "The shop was closed yesterday."], ["I was tire yesterday.", "I was tired yesterday."], ["The last bus is at ten.", "The last bus was at ten."], ["My last name is Pham.", "My last name was Pham."], ["I do exercises every day.", "I do exercise every day."], ["She does sports.", "She does sport."], ["It is a five-minute walk.", "It is a five minutes walk."], ["I will be back in ten.", "I will be back at ten."], ["We paint the house red.", "We paint the red house."], ["One of my friends is here.", "One of my friends are here."], ["I work more than last year.", "I worked more than last year."], ["The rooms warm quickly.", "The rooms are warm quickly."]],
  de: [["Der Frau geht es gut.", "Die Frau geht es gut."], ["Ich habe Anna gefahren.", "Ich bin Anna gefahren."], ["Soll er kommen?", "Soll er kommt?"], ["Ich spreche nicht Deutsch.", "Ich spreche kein Deutsch."], ["Ich spiele nicht Fußball.", "Ich spiele kein Fußball."], ["Ich fahre nicht Auto.", "Ich fahre kein Auto."], ["Das ist nicht Anna.", "Das ist keine Anna."], ["Er muss arbeiten jeden Tag.", "Er muss jeden Tag arbeiten."], ["Er muss arbeiten heute Abend.", "Er muss heute Abend arbeiten."], ["Ich kann kommen nächste Woche.", "Ich kann nächste Woche kommen."], ["Ich komme von Hamburg.", "Ich komme aus Hamburg."], ["Ich fahre in Berlin.", "Ich fahre nach Berlin."], ["Die Zimmer sind klein.", "Das Zimmer ist klein."], ["Sie wohnen in Köln.", "Sie wohnt in Köln."], ["Ich habe das Auto gefahren.", "Ich bin das Auto gefahren."], ["Heute auch arbeite ich.", "Heute arbeite ich auch."], ["Das sind zwölf.", "Das ist zwölf."], ["Den Hund sehe ich.", "Der Hund sieht mich."], ["Wo sind die Äpfel?", "Wo ist der Apfel?"]],
  es: [["Estoy un poco cansado.", "Soy un poco cansado."], ["Estamos una semana aquí.", "Somos una semana aquí."], ["Él viaja mucho.", "El viaje mucho."], ["A las ocho y veinte cena en casa.", "A las ocho y veinte cenas en casa."], ["El día dos come con su madre.", "El día dos comes con su madre."], ["En la playa hace fría.", "En la playa hace frío."], ["En la ciudad hace mucho fría.", "En la ciudad hace mucho frío."], ["La puerta es cerrada por la noche.", "La puerta está cerrada por la noche."], ["La clase es en el hotel.", "La clase está en el hotel."], ["Le gusto mucho.", "Le gusta mucho."], ["Me gustan el café y el té.", "Me gusta el café y el té."], ["Con ella vivo bien.", "Con ella vive bien."], ["Tiene un banco cerca.", "Hay un banco cerca."], ["Están las dos.", "Son las dos."], ["Yo vengo de Vietnam.", "Vengo de Vietnam."], ["El trabajo es bueno.", "El trabaja es bueno."], ["Ella estudió español.", "Ella estudia español."], ["Una casa de color rojo.", "Una casa de color roja."], ["Voy ayer.", "Voy a ayer."]],
  it: [["Il loro lavoro è bello.", "Il loro lavora è bello."], ["La domenica è freddo.", "La domenica è fredda."], ["Alle otto e venti prende il treno.", "Alle otto e venti prendi il treno."], ["Alle due e dieci parte.", "Alle due e dieci parti."], ["Il treno delle nove arrive.", "Il treno delle nove arriva."], ["La sera fa fredda.", "La sera fa freddo."], ["La mattina fa molto fredda.", "La mattina fa molto freddo."], ["Sono un insegnante.", "Sono un'insegnante."], ["Sono un'insegnante.", "Sono un insegnante."], ["È un artista.", "È un'artista."], ["È un'artista.", "È un artista."], ["Mi piacciono la pizza e il gelato.", "Mi piace la pizza e il gelato."], ["Ti piaccio?", "Ti piace?"], ["Marco, abiti qui?", "Marco abita qui."], ["Con lei parlo molto.", "Con lei parla molto."], ["Hanno due letti.", "Ci sono due letti."], ["Sono vent'anni.", "Ho vent'anni."], ["Io la porto.", "Io porto la."], ["Mi piaci molto.", "Mi piace molto."]],
  fr: [["Avec elle je parle.", "Avec elle il parle."], ["J'ai monté la valise.", "Je suis monté."], ["Je suis sorti.", "J'ai sorti."], ["Il est fait.", "Il a fait."], ["Mon collègue est petite.", "Mon collègue est petit."], ["Vous voulez manger ?", "Vous voulez mangez ?"], ["Une livre de pain.", "Un livre de pain."], ["Vingt et un.", "Vingt-deux."], ["Il est vu.", "Il a vu."], ["Mon élève est grande.", "Mon élève est grand."], ["À vous de parler.", "À vous de parlez."], ["Pour nous il travaille.", "Pour nous ils travaillent."], ["La mode est belle.", "Le mode est beau."], ["Il est pris.", "Il a pris."], ["Le tour est fini.", "La tour est finie."]],
  ja: [["日本語で勉強します。", "日本語を勉強します。"], ["先生、仕事は何ですか。", "先生の仕事は何ですか。"], ["今日は昨日より寒いです。", "今日は昨日より寒かったです。"], ["昨日来た人は先生です。", "昨日来た人は先生でした。"], ["昨日買ったパンを食べます。", "昨日買ったパンを食べました。"], ["彼には子供が二人あります。", "彼には子供が二人います。"], ["うちには子供が三人あります。", "うちには子供が三人います。"], ["彼女には兄があります。", "彼女には兄がいます。"], ["卵で作ります。", "卵を作ります。"], ["野菜で作ります。", "野菜を作ります。"], ["魚で作りました。", "魚を作りました。"], ["音楽で勉強します。", "音楽を勉強します。"], ["ここは有名所です。", "ここは有名な所です。"], ["一日で行きます。", "一日に行きます。"], ["三日で来ます。", "三日に来ます。"], ["明日にします。", "明日します。"], ["明日にしましょう。", "明日しましょう。"], ["今日にします。", "今日します。"], ["会社が買います。", "会社で買います。"], ["家を作りました。", "家で作りました。"], ["広いじゃないですか。", "広くないですか。"], ["パンで食べます。", "パンを食べます。"], ["両親がベトナムにあります。", "両親がベトナムにいます。"]],
  ko: [["하노이에 서 있어요.", "하노이에 있어요."], ["영어과 학생이에요.", "영어와 학생이에요."], ["오늘은 어제보다 추워요.", "오늘은 어제보다 추웠어요."], ["어제 만난 친구가 와요.", "어제 만난 친구가 왔어요."], ["어제 산 빵을 먹어요.", "어제 산 빵을 먹었어요."], ["좋는 날씨예요.", "좋은 날씨예요."], ["작는 방이에요.", "작은 방이에요."], ["높는 산이에요.", "높은 산이에요."], ["신는 신발이에요.", "신은 신발이에요."], ["물가 비싸요.", "물이 비싸요."], ["친구가 만나요.", "친구를 만나요."], ["저는 버스에 타요.", "저는 버스를 타요."], ["방에서 서 있어요.", "방에 서 있어요."], ["회사에 일이 있어요.", "회사에서 일이 있어요."], ["학교에 공부하러 가요.", "학교에서 공부하러 가요."], ["돈을 걷어요.", "돈을 걸어요."], ["세 분 늦어요.", "삼 분 늦어요."], ["삼 권이에요.", "세 권이에요."], ["지난주까지 바빠요.", "지난주까지 바빴어요."], ["저는 책을 재미있게 읽어요.", "저는 책이 재미있게 읽어요."]],
  pt: [["Hoje não posso, trabalho.", "Hoje não posso trabalhar."], ["Ele pode, fala inglês.", "Ele pode falar inglês."], ["Quando você chegar, me ligue.", "Quando você chega, me liga."], ["Minha filha, está pronto.", "Minha filha está pronta."], ["À noite está aberto.", "A noite está aberta."], ["A escola fica longe? Ela é na praia.", "A escola fica longe? Ela está na praia."], ["Este cozinha bem.", "Esta cozinha bem."], ["Ele é um banana.", "Ele é uma banana."], ["Gosto do Pessoa.", "Gosto da pessoa."], ["Ela é a número um.", "Ela é o número um."], ["Quero dois, amigo.", "Quero dois amigos."], ["Ele é vinte anos mais velho.", "Ele tem vinte anos mais."], ["A gente vai ao cinema.", "Nós vamos ao cinema."], ["Tu fala português.", "Você fala português."], ["Tá com fome?", "Está com fome?"], ["Vou no mercado.", "Vou ao mercado."], ["Eu gosto um pouco.", "Eu gosto de um pouco de sal."], ["Eu saí às oito.", "Eu saio às oito."], ["Nos pedem ajuda.", "Nós pedimos ajuda."], ["Vou como turista.", "Vou com o turista."], ["Vou pôr a mesa.", "Vou pela mesa."], ["Antes de o trem sair, eu como.", "Antes do trem sair, eu como."], ["Eu sou bem alto.", "Eu estou bem alto."], ["Quero um casaco e uma camisa brancos.", "Quero um casaco e uma camisa branca."], ["Eu sou a professora.", "Eu sou professora."], ["Dentro de casa.", "Dentro da casa."], ["Não tenho problema algum.", "Não tenho nenhum problema."], ["Falo não.", "Não falo."], ["É uma, senhor.", "É um senhor."], ["Não é meu, mãe.", "Não é minha mãe."], ["É este, senhora.", "É esta senhora."], ["Eu não, professor.", "Eu não sou professor."], ["Eu não, fala com ele!", "Eu não falo com ele."], ["Ela não, moro sozinho.", "Ela não mora sozinho."], ["Quero dois: café e pão.", "Quero dois cafés e pão."], ["Gosto muito, meu amor.", "Gosto muito do meu amor."], ["A mulher cansada.", "A mulher está cansada."], ["Ela, ajudo sempre.", "Ela ajuda sempre."]],
  zh: [["老师，他是谁？", "他老师是谁？"], ["妈妈她很忙。", "她妈妈很忙。"], ["朋友，你是谁？", "你朋友是谁？"], ["我昨天不买东西。", "我昨天没买东西。"], ["明天开会在哪儿？", "明天在哪儿开会？"], ["我们开会在三楼。", "我们在三楼开会。"], ["这是哪儿？", "这在哪儿？"], ["洗手间是右边。", "洗手间在右边。"], ["一条船。", "一只船。"], ["一只船。", "一条船。"], ["我买一双鞋。", "我买一只鞋。"], ["今天热。", "今天很热。"], ["房间大。", "房间很大。"], ["今天是冷。", "今天很冷。"], ["他是高。", "他很高。"], ["我明天没课。", "我明天不课。"], ["今天没会。", "今天不会。"], ["昨天我不想吃。", "昨天我没想吃。"], ["二楼。", "两楼。"], ["这个比赛很好。", "这个比赛好。"], ["你好。", "你很好。"], ["一条裙子。", "一件裙子。"]],
};
