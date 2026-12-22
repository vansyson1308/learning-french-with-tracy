/**
 * The DELF A1 practice track of the French course (P5k): the published format, honest wording, and the deterministic
 * checks of writing and speaking against answers a learner would really give, right and wrong.
 * The full rule set (forms, options, stimuli, objectives) runs in content:validate.
 */
import { existsSync, readFileSync } from "fs";

import { describe, expect, test } from "bun:test";

import { examTrackSchema, type ExamTrack } from "../../content/schema";
import { examTracksFor } from "../../src/lib/exam/content";
import { buildExamSectionSession, itemResultsFor, scoreExam, type CompiledExamTrack } from "../../src/lib/exam/engine";
import { evaluateWrittenAnswer } from "../../src/lib/grading";
import { languageRules } from "../../src/lib/languages";
import { gradeSpokenAttempt } from "../../src/lib/speech/grader";
import { messagePoints, type MessagePointsSpec } from "../../src/lib/writing/message-points";
import { validateExamTrackData } from "../lib/exam";
import { loadPacks, readJson, safeResolve } from "../lib/pipeline";

const track: ExamTrack = examTrackSchema("fr").parse(readJson("content/fr/exam/delf-a1.json"));
const compiled = examTracksFor("fr-vi")[0] as CompiledExamTrack;
type Clip = { id: string; kind: string; segments: { speaker: string; text: string }[] };
const clips = new Map((readJson("content/fr/reception/listening.json") as { clips: Clip[] }).clips.map((c) => [c.id, c]));
const itemsOf = (form: string, section: string, task: string) => track.items.filter((i) => i.sectionId === section && i.taskId === task && track.forms.find((f) => f.formId === form)!.itemIds.includes(i.id));

describe("DELF A1 track: the published format (France Éducation international, read 2026-12-22)", () => {
  test("four parts of 25 points with their times", () => {
    expect(track.sections.map((s) => [s.id, s.minutes, s.preparationMinutes ?? 0, s.maxPoints])).toEqual([
      ["listening", 20, 0, 25],
      ["reading", 30, 0, 25],
      ["writing", 30, 0, 25],
      ["speaking", 7, 10, 25],
    ]);
    expect(track.sections[0].playsPerRecording).toBe(2);
  });

  test("the exercises and their points", () => {
    const tasks = (id: string) => track.sections.find((s) => s.id === id)!.tasks.map((t) => [t.format, t.itemsPerForm, t.points]);
    expect(tasks("listening")).toEqual([["mcq3", 4, 4], ["mcq3", 4, 4], ["mcq3", 4, 4], ["matchToPool", 4, 8], ["mcq2", 5, 5]]);
    expect(tasks("reading")).toEqual([["mcq3", 5, 6], ["mcq3", 5, 6], ["mcq3", 5, 6], ["mcq3", 5, 7]]);
    expect(tasks("writing")).toEqual([["form", 1, 10], ["short_text", 1, 15]]);
    expect(tasks("speaking")).toEqual([["conversation", 1, undefined], ["conversation", 1, undefined], ["conversation", 1, undefined]]);
    const writing = track.sections.find((s) => s.id === "writing")!.tasks;
    expect(writing[0].pointsPerField).toBe(true);
    expect(writing[1].answerWords!.min).toBe(40);
  });

  test("50 of 100 in total and 5 of 25 in every part, every part taken", () => {
    expect(track.passRule.total!.min).toBe(50);
    expect(track.passRule.sectionMinimums!.map((m) => [m.section, m.min])).toEqual([["listening", 5], ["reading", 5], ["writing", 5], ["speaking", 5]]);
    expect(track.passRule.everySectionTaken).toBe(true);
  });

  test("two disjoint forms of 46 items", () => {
    expect(track.forms.map((f) => f.itemIds.length)).toEqual([46, 46]);
    expect(new Set(track.forms.flatMap((f) => f.itemIds)).size).toBe(92);
  });

  test("the sources are official pages with the day they were read, and the source file is there", () => {
    expect(track.formatSource.checkedAgainstOfficialGuide).toBe(true);
    expect(track.formatSource.references.every((r) => r.url.startsWith("https://www.france-education-international.fr/") && r.retrieved === "2026-12-22")).toBe(true);
    const sources = readFileSync(safeResolve("content/fr/exam/FORMAT-SOURCES.md"), "utf8");
    for (const r of track.formatSource.references) expect(sources).toContain(new URL(r.url).pathname);
    expect(existsSync(safeResolve("content/fr/exam/FORMAT-SOURCES.md"))).toBe(true);
  });

  test("the recordings of one form fit the three minutes the sample paper gives (about 130 words a minute)", () => {
    for (const form of ["a", "b"]) {
      const used = new Set(["t1", "t2", "t3", "t4", "t5"].flatMap((t) => itemsOf(form, "listening", t).map((i) => (i.exercise as { clipId: string }).clipId)));
      expect(used.size).toBe(8);
      const words = [...used].flatMap((id) => clips.get(id)!.segments.flatMap((s) => s.text.match(/[\p{L}\p{N}'-]+/gu) ?? [])).length;
      expect(words).toBeLessThanOrEqual(390);
    }
  });

  test("the text says what the app can and cannot check, and never promises a result", () => {
    expect(track.description.vi).toContain("không chấm được ngữ pháp");
    expect(track.description.vi).toContain("không chấm phát âm");
    expect(track.readiness.disclaimer.vi).toContain("không dự đoán kết quả");
    const all = JSON.stringify([track.title, track.description, track.formatSource.note, track.readiness, track.sections]);
    expect(all).not.toMatch(/sẽ đỗ|chắc chắn đỗ|bảo đảm|you will pass|guarantee/i);
  });

  test("every objective item carries a gloss for its words beyond the course, shown only after the answer", () => {
    expect(track.glossaryAfterAnswer).toBe(true);
    const objective = track.items.filter((i) => i.sectionId === "listening" || i.sectionId === "reading");
    expect(objective.every((i) => (i.glossary ?? []).length > 0)).toBe(true);
    const session = buildExamSectionSession({ courseId: "fr-vi", track: compiled, sectionId: "listening", formId: "a", mode: "mock", attemptSeed: 0 });
    expect(session.steps.every((s) => s.type === "exercise" && s.glossaryAfterAnswer === true)).toBe(true);
  });

  test("the right answer stands in every place", () => {
    for (const section of ["listening", "reading"]) {
      const at = track.items.filter((i) => i.sectionId === section && (i.exercise as { options: unknown[] }).options.length === 3).map((i) => (i.exercise as { correct: number }).correct);
      for (const place of [0, 1, 2]) expect(at.filter((c) => c === place).length / at.length).toBeGreaterThan(0.25);
    }
  });

  test("pointsPerField belongs to a form with points", () => {
    const wrong = structuredClone(track);
    wrong.sections.find((s) => s.id === "reading")!.tasks[0].pointsPerField = true;
    const pack = loadPacks().find((p) => p.courseId === "fr-vi")!.pack;
    const none = new Map();
    const refs = { objectiveIds: new Set<string>(), readings: none, clips: none, speechIds: new Set<string>(), writingIds: new Set<string>(), scenarioIds: new Set<string>() };
    expect(validateExamTrackData({ track: wrong, lang: "fr", pack, refs, nativeCodes: ["vi", "en"] }).errors.join("\n")).toContain("reading/t1: pointsPerField needs a form task with points");
  });
});

// ---------------------------------------------------------------------------

const steps = (form: string) => buildExamSectionSession({ courseId: "fr-vi", track: compiled, sectionId: "writing", formId: form, mode: "mock", attemptSeed: 0 }).steps;
const written = (form: string, at: number) => {
  const step = steps(form)[at];
  if (step.type !== "exercise" || (step.exercise.type !== "guidedWriting" && step.exercise.type !== "simpleForm")) throw new Error("a writing step");
  return { exercise: step.exercise, points: step.writingPoints! };
};
const message = (form: string, text: string) => {
  const { exercise, points } = written(form, 1);
  const evaluation = evaluateWrittenAnswer(exercise, { written: true, kind: "text", text }, "fr-vi")!;
  return { verdict: evaluation.verdict, missing: evaluation.missingSlots.map((s) => s.id), share: evaluation.knownShare, points: messagePoints(evaluation, points as MessagePointsSpec)?.points ?? null };
};

const GOOD_A = [
  "Bonjour Camille, comment ça va ? Je suis très contente parce que j'ai une nouvelle maison. Elle est près de la mer et il y a trois chambres. Le quartier est calme et mes voisins sont gentils. Est-ce que tu peux venir dîner vendredi soir ? Je t'embrasse, Lan",
  "Coucou Camille ! Ça y est, j'ai déménagé ! Mon appartement est au centre-ville, au quatrième étage. Il n'est pas très grand, mais il est clair et moderne. J'adore ma cuisine ! Viens manger chez moi samedi à 19 h 30. On va faire des nems. Bisous, Huong",
  "Chère Camille, vous allez bien ? J'habite maintenant dans un studio à Lille. C'est petit, avec une grande fenêtre et un lit confortable. Je voudrais vous inviter à dîner dimanche prochain. Vous aimez la cuisine vietnamienne ? Je peux préparer du riz et du poulet. Cordialement, Minh Tran",
  "Bonsoir Camille, je t'invite à dîner chez moi samedi. J'ai un nouvel appartement, c'est super ! Il y a deux chambres, un salon et une terrasse. La gare est à côté, tu peux prendre le train. N'apporte rien, j'ai tout. À samedi, ton ami Nam",
];
const GOOD_B = [
  "Salut Julien, ça va ? Je suis en vacances à Hoi An avec mon mari. Il fait beau et chaud, 32 degrés ! Tous les jours, on se promène dans la vieille ville et on mange des spécialités délicieuses. Je reviens au bureau le 5 août. Bonne semaine, Mai",
  "Bonjour Julien, je t'écris de Marseille. Le temps est magnifique, mais il y a du vent. Le matin, je dors beaucoup et l'après-midi je nage dans la mer. Hier, j'ai visité un musée intéressant. Et toi, tu travailles ? Nous rentrons mardi prochain. À bientôt, Tuan",
  "Cher Julien, comment allez-vous ? Nous sommes à la montagne, près de Sapa. Il ne fait pas chaud et il pleut souvent. Je fais des randonnées, je lis des romans et je prends des photos. C'est très beau ici. Je serai à Paris lundi matin. Bien cordialement, Hoa",
  "Coucou Julien ! Nous passons une semaine à Nice, chez ma sœur. Aujourd'hui il fait froid, il n'y a pas de soleil. Je bois du café et je joue avec les enfants. Demain, on visite le marché aux fleurs. Mon train est dimanche soir. Bises et à lundi ! Linh",
];

describe("exercise 2, the message: what learners really write", () => {
  test.each(GOOD_A)("form a accepts: %s", (text) => expect(message("a", text)).toMatchObject({ verdict: "meets_rubric", missing: [], points: 15 }));
  test.each(GOOD_B)("form b accepts: %s", (text) => expect(message("b", text)).toMatchObject({ verdict: "meets_rubric", missing: [], points: 15 }));

  test("small spelling slips and missing accents cost no point of the task", () => {
    const text = "salut camille ca va ? j'ai un nouvel appartement a lyon. il est tres grand et il y a un petit jardin avec des fleurs. ma chambre est belle. tu veux venir diner chez moi samedi soir ? je fais un bon repas vietnamien avec mes amis. a bientot, mai";
    expect(message("a", text)).toMatchObject({ verdict: "meets_rubric", points: 15 });
  });

  test("a missing point, greeting or closing is named and costs points", () => {
    const noInvite = "Salut Camille ! Comment vas-tu ? J'ai un nouvel appartement à Lyon. Il est petit mais très calme. Il y a une chambre, une cuisine et un beau balcon. Il est à côté du parc et de la gare. Le quartier est très joli et mes voisins sont gentils. À bientôt ! Mai";
    expect(message("a", noInvite)).toMatchObject({ verdict: "does_not_meet_rubric", missing: ["invite"] });
    expect(message("a", noInvite).points!).toBeLessThan(15);
    const noReturn = "Bonjour Julien ! Je suis à Da Nang, au Vietnam, avec ma famille. Il fait très chaud et il y a du soleil. Le matin, je vais à la plage et je nage. Le soir, nous mangeons du poisson au restaurant. C'est très bon et ce n'est pas cher. À bientôt ! Mai";
    expect(message("b", noReturn)).toMatchObject({ verdict: "does_not_meet_rubric", missing: ["return"] });
    const noGreeting = "J'ai un nouvel appartement à Lyon. Il est petit mais très calme. Il y a une chambre, une cuisine et un beau balcon. Il est à côté du parc. Tu veux venir dîner chez moi samedi soir ? Je fais un repas vietnamien avec du riz et du poulet pour toi.";
    expect(message("a", noGreeting).missing).toEqual(["greeting", "closing"]);
  });

  test("too short, off the subject, and not French", () => {
    expect(message("a", "Salut Camille ! J'ai un nouvel appartement. Il est grand. Viens dîner samedi. Bises")).toMatchObject({ verdict: "does_not_meet_rubric", missing: [] });
    const other = "Bonjour Camille, je travaille beaucoup cette semaine. Le matin, je prends le bus et je bois un café au bureau. Le midi, je mange avec mes collègues. Le soir, je regarde des films et je lis. Je suis fatigué mais content de mon travail. Bonne journée, Minh";
    expect(message("a", other).missing).toEqual(expect.arrayContaining(["home", "invite"]));
    expect(message("a", other).points!).toBeLessThanOrEqual(9);
    const vietnamese = "Chào Camille, bạn khoẻ không? Mình vừa chuyển đến một căn hộ mới ở Lyon. Căn hộ nhỏ nhưng rất yên tĩnh, có một phòng ngủ, một phòng bếp và ban công đẹp. Tối thứ Bảy bạn đến ăn tối với mình nhé. Mình nấu món Việt Nam. Hẹn gặp lại bạn, Mai";
    expect(message("a", vietnamese)).toMatchObject({ verdict: "insufficiently_scorable", points: null });
    const english = "Hi Camille, how are you? I have a new flat in Lyon. It is small but very quiet. There is one bedroom, a kitchen and a nice balcony. Would you like to come to dinner on Saturday evening? I will cook Vietnamese food for you. See you soon, Mai";
    expect(message("a", english)).toMatchObject({ verdict: "insufficiently_scorable", points: null });
  });

  test("what the app cannot see: a text with wrong grammar keeps its points (KNOWN_LIMITATIONS)", () => {
    const text = "Salut Camille ! Je avoir un nouvel appartement à Lyon. Il est petit mais calme. Il y a un chambre, un cuisine et une balcon. Tu vouloir venir dîner chez moi samedi soir ? Je faire un repas vietnamien avec le riz et le poulet. À bientôt ! Mai";
    expect(message("a", text).points).toBe(15);
  });
});

describe("exercise 1, the form: ten fields, one point each", () => {
  const fill = (form: string, change: Record<string, string> = {}) => {
    const { exercise } = written(form, 0);
    if (exercise.type !== "simpleForm") throw new Error("a form");
    const model = exercise.modelAnswers[0].split(" | ");
    const values = Object.fromEntries(exercise.fields.map((f, i) => [f.id, change[f.id] ?? model[i]]));
    return evaluateWrittenAnswer(exercise, { written: true, kind: "form", values }, "fr-vi")!;
  };
  test("ten fields, each with its own slot", () => {
    for (const form of ["a", "b"]) {
      expect(written(form, 0).points).toMatchObject({ maxPoints: 10 });
      expect((written(form, 0).points as { fieldSlotIds: string[] }).fieldSlotIds.length).toBe(10);
      expect(fill(form).verdict).toBe("meets_rubric");
    }
  });
  test.each([
    ["a", "naissance", "14 mars 1992"], ["a", "naissance", "le 14 mars 1992"], ["a", "naissance", "14-03-1992"], ["a", "naissance", "14.3.1992"],
    ["a", "nationalite", "Vietnamienne"], ["a", "nationalite", "vietnamien"], ["a", "profession", "infirmiere"], ["a", "profession", "Je suis infirmière"],
    ["a", "adresse", "25, rue Pasteur"], ["a", "adresse", "25 rue Pasteur, 69007 Lyon"], ["a", "telephone", "0639981425"], ["a", "telephone", "06.39.98.14.25"], ["a", "telephone", "+33 6 39 98 14 25"],
    ["a", "nom", "NGUYỄN"], ["b", "age", "35 ans"], ["b", "age", "trente-cinq ans"], ["b", "profession", "enseignant"], ["b", "profession", "prof"],
    ["b", "ville", "Nantes, 44000"], ["b", "jour", "le samedi"], ["b", "prenom", "Đức"], ["b", "nationalite", "Vietnamien"],
  ])("form %s, %s: %s is right", (form, field, value) => expect(fill(form, { [field]: value }).verdict).toBe("meets_rubric"));
  test.each([
    ["a", "naissance", "13/04/1992"], ["a", "nationalite", "Lyon"], ["a", "nationalite", "française"], ["a", "profession", "y tá"], ["a", "profession", "professeur"], ["a", "code", "Lyon"],
    ["a", "telephone", "06 39 98 14 52"], ["a", "nom", "Mai"], ["a", "courriel", "mai.nguyen"], ["b", "age", "53 ans"], ["b", "profession", "teacher"], ["b", "jour", "dimanche"], ["b", "ville", "Lyon"],
  ])("form %s, %s: %s is wrong, and only that field", (form, field, value) => expect(fill(form, { [field]: value }).matchedSlotIds.length).toBe(9));
});

// ---------------------------------------------------------------------------

type Learner = { kind: string; expected: { acceptedVariants: string[]; requiredConcepts?: string[][]; refusedConcepts?: string[] }[] };
const scenarios = new Map((readJson("content/fr/interaction/scenarios.json") as { scenarios: { id: string; nodes: Record<string, Learner> }[] }).scenarios.map((s) => [s.id, s]));
const hears = (id: string, turn: number, heard: string) => {
  const node = scenarios.get(`fr.scenario.delf_${id}`)!.nodes[`l${turn}`];
  return node.expected.some((e) => gradeSpokenAttempt({ finalTranscript: heard, alternatives: [] }, e, languageRules("fr")).correct);
};
const SPOKEN: [string, number, string[], string[]][] = [
  ["a_entretien", 0, ["bonjour je m'appelle Lan", "je m'appelle Nguyen Van Minh", "moi c'est Hoa", "bonjour madame je suis Tuan", "mon prénom c'est Linh", "Je m'appelle Mai, je suis vietnamienne."], ["bonjour", "j'ai trente ans", "oui merci", "j'habite à Lyon"]],
  ["a_entretien", 1, ["je suis vietnamien", "je suis vietnamienne", "vietnamienne", "je viens du Vietnam", "je viens de Hanoï au Vietnam", "je suis de nationalité vietnamienne", "je suis américain"], ["je m'appelle Mai", "j'ai vingt ans", "oui", "je suis infirmière"]],
  ["a_entretien", 2, ["je suis infirmier", "je travaille dans une banque", "je suis étudiante en informatique", "j'étudie à l'université", "je cherche un travail", "je suis à la retraite", "je ne travaille pas", "je suis vietnamien et je suis cuisinier"], ["oui", "j'ai deux enfants", "à Paris"]],
  ["a_entretien", 3, ["j'aime regarder des films", "j'adore cuisiner", "le samedi je vais au marché", "je joue au badminton avec mes amis", "je me repose", "on va au cinéma", "faire du sport", "je dors beaucoup"], ["oui", "je m'appelle Mai", "au revoir"]],
  ["b_entretien", 0, ["j'ai trente-deux ans", "j'ai 32 ans", "trente-deux ans", "j'ai vingt et un ans, je suis jeune"], ["trente-deux", "je suis trente-deux ans", "je m'appelle Duc", "oui"]],
  ["b_entretien", 1, ["j'habite à Hanoï", "j'habite Paris", "je vis à Nantes avec ma famille", "à Lyon", "nous habitons dans un petit appartement"], ["oui", "j'ai deux enfants", "je suis vietnamien"]],
  ["b_entretien", 2, ["j'ai deux enfants, un garçon et une fille", "je n'ai pas d'enfants", "je suis marié", "ma mère s'appelle Lan", "nous sommes quatre", "j'ai une sœur et deux frères", "je vis seul"], ["oui", "j'aime le café", "je travaille à Lyon"]],
  ["b_entretien", 3, ["je parle vietnamien et un peu anglais", "vietnamien et français", "je parle bien anglais"], ["oui", "j'habite à Lyon", "deux"]],
  ["a_echange", 0, ["vous avez des enfants", "est-ce que vous avez des enfants ?", "combien d'enfants avez-vous", "vous avez combien d'enfants", "vos enfants ont quel âge", "comment s'appelle votre fils"], ["j'ai deux enfants", "enfants", "vous aimez le café"]],
  ["a_echange", 1, ["vous faites du sport", "quel sport aimez-vous", "est-ce que vous jouez au tennis", "quel est votre sport préféré"], ["j'aime le sport", "sport", "vous avez un chat"]],
  ["a_echange", 2, ["vous avez une voiture", "quelle est la couleur de votre voiture", "est-ce que vous venez en voiture"], ["ma voiture est rouge", "voiture", "vous aimez le café"]],
  ["a_echange", 3, ["qu'est-ce que vous mangez au petit déjeuner", "à quelle heure est votre petit déjeuner", "vous buvez du café le matin", "vous prenez le petit-déjeuner à la maison", "que mangez-vous le matin"], ["je mange du pain", "petit déjeuner", "vous aimez le sport"]],
  ["b_echange", 0, ["vous aimez la musique", "quelle musique écoutez-vous", "est-ce que vous écoutez de la musique", "quel est votre chanteur préféré", "vous jouez du piano"], ["j'aime la musique", "musique", "vous avez une voiture"]],
  ["b_echange", 1, ["vous avez un animal", "est-ce que vous avez un chien", "quels animaux aimez-vous", "vous aimez les chats"], ["j'ai un chien", "animal"]],
  ["b_echange", 2, ["vous allez au restaurant le week-end", "quel est votre restaurant préféré", "est-ce que vous aimez manger au restaurant", "quel est votre plat préféré"], ["je vais au restaurant", "restaurant"]],
  ["b_echange", 3, ["vous allez où en vacances", "où partez-vous en vacances", "est-ce que vous aimez voyager", "quand sont vos vacances"], ["je suis en vacances", "vacances"]],
  ["a_cafe", 0, ["bonjour un café et un sandwich s'il vous plaît", "je voudrais un sandwich au poulet et un café", "je prends un café et un sandwich", "bonjour monsieur je vais prendre un café avec un sandwich"], ["un café", "bonjour", "un thé et un sandwich"]],
  ["a_cafe", 1, ["sur place", "sur place s'il vous plaît", "je mange ici", "ici merci"], ["à emporter", "à emporter s'il vous plaît", "oui"]],
  ["a_cafe", 2, ["c'est combien", "non merci ça fait combien", "c'est tout, combien je vous dois", "l'addition s'il vous plaît", "ça coûte combien", "quel est le prix"], ["non merci", "un café", "oui"]],
  ["a_cafe", 3, ["voilà", "tenez", "voilà dix euros", "voici dix euros merci", "voilà 10 euros"], ["au revoir", "bonjour", "neuf"]],
  ["b_gare", 0, ["bonjour je voudrais un billet pour Lyon demain s'il vous plaît", "un billet pour Lyon pour demain", "je veux aller à Lyon demain", "demain je vais à Lyon"], ["un billet pour Lyon", "un billet pour Lille demain", "bonjour"]],
  ["b_gare", 1, ["aller-retour", "un aller-retour s'il vous plaît", "aller et retour", "je voudrais un aller retour"], ["aller simple", "un aller simple s'il vous plaît", "oui"]],
  ["b_gare", 2, ["le matin", "le matin s'il vous plaît", "je préfère partir le matin", "à neuf heures du matin", "le matin, pas l'après-midi"], ["l'après-midi", "le soir", "oui"]],
  ["b_gare", 3, ["d'accord c'est combien", "oui ça coûte combien", "très bien quel est le prix du billet", "oui combien coûte le billet"], ["oui", "d'accord", "à huit heures"]],
  ["b_gare", 4, ["par carte", "je paie par carte s'il vous plaît", "avec ma carte bancaire", "voilà ma carte", "je voudrais payer par carte"], ["en espèces", "voilà soixante-quatre euros", "oui"]],
];

describe("speaking: what the app hears", () => {
  test("every learner turn of the six conversations is covered here", () => {
    const covered = new Set(SPOKEN.map(([id, turn]) => `${id}/l${turn}`));
    const turns = [...scenarios.values()].filter((s) => s.id.startsWith("fr.scenario.delf_")).flatMap((s) => Object.keys(s.nodes).filter((n) => /^l\d+$/.test(n)).map((n) => `${s.id.slice("fr.scenario.delf_".length)}/${n}`));
    expect(turns.length).toBe(25);
    expect([...covered].sort()).toEqual(turns.sort());
  });
  for (const [id, turn, right, wrong] of SPOKEN) {
    test(`${id}, turn ${turn + 1}`, () => {
      expect(right.filter((r) => !hears(id, turn, r))).toEqual([]);
      expect(wrong.filter((w) => hears(id, turn, w))).toEqual([]);
    });
  }
});

describe("scoring of a mock", () => {
  const form = compiled.forms[0];
  const idsOf = (section: string) => form.itemIds.filter((id) => compiled.items.find((i) => i.id === id)!.sectionId === section);
  const sit = (right: (id: string) => boolean, credits: Record<string, number> = {}) => scoreExam(compiled, itemResultsFor(form.itemIds, Object.fromEntries(form.itemIds.map((id) => [id, right(id)])), credits));
  test("everything right: 100 points and the top band", () => {
    const score = sit(() => true);
    expect(score.sections.map((s) => s.points)).toEqual([25, 25, 25, 25]);
    expect(score.band?.id).toBe("ready_estimate");
  });
  test("a part below half keeps the estimate at 'more practice', although the format's own minimum is 5", () => {
    const speaking = idsOf("speaking");
    const score = sit((id) => !speaking.includes(id) || id === speaking[0]);
    expect(score.sections.find((s) => s.id === "speaking")!.points).toBe(8.3);
    expect(score.band?.id).toBe("not_yet");
  });
  test("a form with 8 of 10 fields and a full message gives 23 of 25", () => {
    const [sheet, text] = idsOf("writing");
    expect(sit((id) => id !== sheet, { [sheet]: 0.8, [text]: 1 }).sections.find((s) => s.id === "writing")!.points).toBe(23);
  });
  test("without the speaking part there is no estimate", () => {
    const ids = form.itemIds.filter((id) => !idsOf("speaking").includes(id));
    const score = scoreExam(compiled, itemResultsFor(ids, Object.fromEntries(ids.map((id) => [id, true]))));
    expect(score.complete).toBe(false);
    expect(score.band).toBeNull();
  });
});
