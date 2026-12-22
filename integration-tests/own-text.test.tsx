/**
 * P5c through the real router: a learner pastes a text or opens a book, sees what share of the words is known, looks
 * words up, and starts learning some. The points that matter most: looking makes no card, an ambiguous form decides
 * nothing, and a word of the learner's own never enters the course's cards, statistics or review log.
 */
import { act, fireEvent, screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { epubOf } from "../src/lib/__tests__/helpers/epub";
import { loadCourse } from "../src/lib/course-bundle";
import { lexemeMetaFor } from "../src/lib/learning/lexicon-index";
import { deleteOwnText, deleteOwnWord, loadOwnLibrary, ownLibrary } from "../src/lib/own-text/library";
import { useProgress } from "../src/lib/store";

type Asset = { name: string; size?: number; uri: string; lastModified: number };
const mockPicked: { asset: Asset | null; bytes: Uint8Array; deleted: string[] } = { asset: null, bytes: new Uint8Array(), deleted: [] };
jest.mock("expo-document-picker", () => ({
  getDocumentAsync: async () => (mockPicked.asset === null ? { canceled: true, assets: null } : { canceled: false, assets: [mockPicked.asset] }),
}));
jest.mock("expo-file-system", () => ({
  Paths: { cache: "cache", document: "document" },
  Directory: class {},
  File: class {
    uri: string;
    constructor(path: string) {
      this.uri = path;
    }
    async arrayBuffer() {
      if (this.uri === "file:///broken") throw new Error("gone");
      return mockPicked.bytes.buffer;
    }
    delete() {
      mockPicked.deleted.push(this.uri);
    }
  },
}));

// Jest has no dynamic import(); the forms come through require, as the course bundles do in setup.js.
jest.mock("../src/content/forms/loaders", () => ({
  FORMS_LOADERS: {
    es: async () => jest.requireActual("../src/content/forms/es.json"),
    ja: async () => jest.requireActual("../src/content/forms/ja.json"),
  },
}));

const card = (stability: number) => ({ due: Date.now() + 1e9, stability, difficulty: 5, scheduled_days: 10, learning_steps: 0, reps: 3, lapses: 0, state: "review" as const, last_review: Date.now() - 1e8 });

async function start(url: string, courseId = "es-vi", cards: Record<string, ReturnType<typeof card>> = {}) {
  await loadCourse(courseId);
  useProgress.setState({ activeCourseId: courseId, onboardingDone: true, uiLanguage: "en", courses: { [courseId]: { xp: 0, completedLessons: {}, mistakes: [], wordStats: {}, cards } }, reviewLog: [], encounters: [] });
  renderRouter("./src/app", { initialUrl: url });
}
const courseState = () => {
  const s = useProgress.getState();
  return JSON.stringify([s.courses[s.activeCourseId]?.cards, s.courses[s.activeCourseId]?.wordStats, s.reviewLog]);
};
async function paste(text: string) {
  await waitFor(() => expect(screen.getByTestId("own-text-paste")).toBeOnTheScreen());
  await userEvent.press(screen.getByTestId("own-text-paste"));
  fireEvent.changeText(screen.getByTestId("own-text-paste-input"), text);
  await userEvent.press(screen.getByTestId("own-text-add"));
}
async function openFile(name: string, bytes: Uint8Array, over: Partial<Asset> = {}) {
  mockPicked.bytes = bytes;
  mockPicked.asset = { name, size: bytes.length, uri: `file:///cache/${name}`, lastModified: 0, ...over };
  await waitFor(() => expect(screen.getByTestId("own-text-file")).toBeOnTheScreen());
  await userEvent.press(screen.getByTestId("own-text-file"));
}

beforeEach(async () => {
  mockPicked.asset = null;
  mockPicked.deleted = [];
  await loadOwnLibrary();
  for (const t of ownLibrary().texts) await deleteOwnText(t.id);
  for (const w of ownLibrary().words) await deleteOwnWord(w.id);
});

test("the stories screen leads to the learner's own texts", async () => {
  await start("/stories");
  await userEvent.press(await screen.findByTestId("stories-own-texts"));
  expect(await screen.findByTestId("own-texts-screen")).toBeOnTheScreen();
  expect(screen.getByText(/You have not added a text/)).toBeOnTheScreen();
});

test("paste, read, look up, learn: no card before the learner's own answer", async () => {
  await start("/text", "es-vi", { "es:w:casa|recognize": card(40), "es:w:perro|recognize": card(2) });
  const before = courseState();
  await paste("La casa es grande. El perro come en la casa. Fuimos al río con Marta.");
  expect(await screen.findByTestId("own-text-reader")).toBeOnTheScreen();
  expect(screen.getByTestId("own-text-share")).toHaveTextContent(/^You know about \d+% of the words in this text\.$/);
  expect(screen.queryByTestId("own-text-other-language")).toBeNull();
  expect(screen.queryByText(/A1|A2|B1/)).toBeNull();

  // A known word: its meaning, and no offer to learn it again.
  await userEvent.press(screen.getByTestId("story-word-es:w:perro"));
  expect(screen.getByTestId("story-word-sheet")).toBeOnTheScreen();
  expect(screen.queryByTestId("story-learn-word")).toBeNull();
  // A form of two words shows both and picks neither.
  await userEvent.press(screen.getByTestId("story-word-es:w:ser es:w:ir"));
  expect(screen.getAllByTestId("story-word-sheet")).toHaveLength(2);
  expect(screen.getByText("This form can be one of these words.")).toBeOnTheScreen();
  expect(screen.queryByTestId("own-text-learn")).toBeNull();
  expect(courseState()).toBe(before);

  await userEvent.press(screen.getByTestId("own-text-tab-words"));
  await userEvent.press(screen.getByTestId("own-text-word-es:w:comer"));
  await userEvent.press(screen.getByTestId("own-text-learn"));
  // Taught first, then asked; the card comes from the answer.
  expect(await screen.findByTestId("teach-card")).toBeOnTheScreen();
  expect(courseState()).toBe(before);
  await userEvent.press(screen.getByText(/^Continue$/i));
  await userEvent.press(await screen.findByText(lexemeMetaFor("es-vi", "es:w:comer")!.gloss));
  await userEvent.press(screen.getByText(/^Check$/i));
  // Reading only: no listening or production card comes with it.
  await waitFor(() => expect(Object.keys(useProgress.getState().courses["es-vi"]!.cards!).sort()).toEqual(["es:w:casa|recognize", "es:w:comer|recognize", "es:w:perro|recognize"]));
  expect(useProgress.getState().encounters.map((e) => e.kind)).toEqual(["gloss-tap"]);
});

test("a word we do not have becomes the learner's only with a meaning, and stays apart from the course", async () => {
  await start("/text");
  await paste("El murciélago vuela de noche.");
  const word = await screen.findByTestId("story-word-murciélago");
  await userEvent.press(word);
  expect(screen.getByTestId("own-word-sheet")).toBeOnTheScreen();
  await userEvent.press(screen.getByTestId("own-word-save"));
  expect(ownLibrary().words).toEqual([]);
  fireEvent.changeText(screen.getByTestId("own-word-gloss"), "con dơi");
  await userEvent.press(screen.getByTestId("own-word-save"));
  await waitFor(() => expect(ownLibrary().words.map((w) => [w.id, w.gloss])).toEqual([["user:es:murciélago", "con dơi"]]));
  expect(await screen.findByTestId("story-word-user:es:murciélago")).toBeOnTheScreen();
  expect(courseState()).not.toContain("user:");
});

test("the learner's words are reviewed in a session of their own; the course sees nothing of it", async () => {
  await start("/text");
  await paste("El murciélago vuela de noche.");
  await userEvent.press(await screen.findByTestId("story-word-murciélago"));
  fireEvent.changeText(screen.getByTestId("own-word-gloss"), "con dơi");
  await userEvent.press(screen.getByTestId("own-word-save"));
  await waitFor(() => expect(ownLibrary().words).toHaveLength(1));
  const before = courseState();
  screen.unmount();

  await start("/session/own");
  expect(await screen.findByTestId("teach-card")).toBeOnTheScreen();
  await userEvent.press(screen.getByText(/^Continue$/i));
  await userEvent.press(await screen.findByText("con dơi"));
  await userEvent.press(screen.getByText(/^Check$/i));
  await waitFor(() => expect(ownLibrary().words[0]!.card?.reps).toBe(1));
  expect(courseState()).toBe(before);
});

test("a word that may be another one says so, and the learner can write that one down", async () => {
  await start("/text");
  const before = courseState();
  await paste("La comida estaba fría.");
  expect(screen.queryByTestId("own-text-unreadable")).toBeNull();
  await userEvent.press(await screen.findByTestId("story-word-?es:w:comer"));
  expect(screen.getByText("It can be this word, or another one the app does not have.")).toBeOnTheScreen();
  await userEvent.press(screen.getByTestId("own-text-other-word"));
  fireEvent.changeText(screen.getByTestId("own-word-gloss"), "món ăn");
  await userEvent.press(screen.getByTestId("own-word-save"));
  expect(await screen.findByTestId("story-word-user:es:comida")).toBeOnTheScreen();
  expect(courseState()).toBe(before);
  // Not sure which word it was: nothing is noted as looked up.
  expect(useProgress.getState().encounters).toEqual([]);
});

test("a damaged file is read, and says that some characters are missing", async () => {
  await start("/text");
  const bytes = new TextEncoder().encode("El niño come pan. La señora está aquí. ¿Dónde está mamá? Mañana es sábado. El perro xcome.");
  bytes[bytes.lastIndexOf(0x78)] = 0xff;
  await openFile("roto.txt", bytes);
  expect(await screen.findByTestId("own-text-unreadable")).toBeOnTheScreen();
  expect(screen.getByText("roto")).toBeOnTheScreen();
});

test("a chapter above the size of a text is offered in parts", async () => {
  await start("/text");
  await openFile("largo.epub", epubOf({ title: "Largo", chapters: [{ title: "Uno", body: Array.from({ length: 8000 }, (_, i) => `<p>El perro ${i} come pan con queso.</p>`).join("") }] }));
  await userEvent.press(await screen.findByTestId("own-text-part-1"));
  expect(await screen.findByText("Largo – Uno")).toBeOnTheScreen();
  await userEvent.press(screen.getByTestId("own-text-part-2"));
  expect(await screen.findByTestId("own-text-reader")).toBeOnTheScreen();
  expect(screen.getByText("Largo – Uno – Part 2")).toBeOnTheScreen();
});

test("a book: the learner picks a chapter; the picker's copy is deleted", async () => {
  await start("/text");
  await openFile("libro.epub", epubOf({ title: "Mi libro", language: "fr", chapters: [{ title: "Uno", body: "<p>La casa es grande.</p>" }, { title: "Dos", body: "<p>El perro come pan.</p>" }] }));
  expect(await screen.findByText("Mi libro")).toBeOnTheScreen();
  expect(screen.getByTestId("own-text-book-language")).toHaveTextContent(/French/);
  expect(mockPicked.deleted).toEqual(["file:///cache/libro.epub"]);
  await userEvent.press(screen.getByTestId("own-text-part-2"));
  expect(await screen.findByTestId("own-text-reader")).toBeOnTheScreen();
  expect(screen.getByText("Mi libro – Dos")).toBeOnTheScreen();
  expect(screen.getByTestId("story-word-es:w:perro")).toBeOnTheScreen();
});

test("files that cannot be read say why, and add nothing", async () => {
  await start("/text");
  const problem = () => screen.findByTestId("own-text-problem");
  await openFile("locked.epub", epubOf({ chapters: [{ title: "A", body: "<p>a</p>" }], extra: [{ name: "META-INF/encryption.xml", data: '<encryption><EncryptionMethod Algorithm="x#aes"/></encryption>' }] }));
  expect(await problem()).toHaveTextContent(/DRM/);
  await openFile("big.txt", new Uint8Array([97]), { size: 50_000_000 });
  await waitFor(() => expect(screen.getByTestId("own-text-problem")).toHaveTextContent(/up to 5 MB/));
  await openFile("empty.srt", new Uint8Array(0));
  await waitFor(() => expect(screen.getByTestId("own-text-problem")).toHaveTextContent(/no text to read/));
  await openFile("x.txt", new Uint8Array([97]), { uri: "file:///broken" });
  await waitFor(() => expect(screen.getByTestId("own-text-problem")).toHaveTextContent(/could not open/));
  expect(ownLibrary().texts).toEqual([]);
  mockPicked.asset = null;
  await userEvent.press(screen.getByTestId("own-text-file"));
  expect(screen.queryByTestId("own-text-problem")).toBeNull();
});

test("a text in another language is opened with a warning", async () => {
  await start("/text");
  await paste("Ủy ban họp vào thứ năm để bàn về các quy định mới, và nhiều thành viên cho rằng đề xuất này sẽ gây hại cho các công ty nhỏ. Không ai nghĩ cuộc tranh luận kéo dài đến nửa đêm.");
  expect(await screen.findByTestId("own-text-other-language")).toBeOnTheScreen();
});

test("pages: the place is kept, and a deleted text is gone", async () => {
  await start("/text");
  await paste(Array.from({ length: 95 }, (_, i) => `El perro ${i} come pan.`).join(" "));
  await userEvent.press(await screen.findByTestId("own-text-next"));
  expect(await screen.findByTestId("story-sentence-41")).toBeOnTheScreen();
  await waitFor(() => expect(ownLibrary().texts[0]!.readTo).toBe(40));
  expect(useProgress.getState().encounters).toMatchObject([{ kind: "passive-read", from: 0, to: 39 }]);
  const { id } = ownLibrary().texts[0]!;
  await act(async () => deleteOwnText(id));
  screen.unmount();
  await start(`/text/${id}`);
  expect(await screen.findByText("This text is no longer in the app.")).toBeOnTheScreen();
});

test("Japanese: no spaces, readings over the words; and Vietnamese labels", async () => {
  await start("/text", "ja-vi");
  await act(async () => useProgress.setState({ uiLanguage: "vi" }));
  await paste("昨日、友達と図書館で本を読みました。");
  expect(await screen.findByTestId("story-word-ja:w:yomu")).toBeOnTheScreen();
  expect(screen.getByTestId("own-text-share")).toHaveTextContent("Bạn biết khoảng 0% số từ trong bài.");
});
