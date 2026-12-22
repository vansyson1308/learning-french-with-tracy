/**
 * P5c: one picked file or pasted text → sentences to keep, or a plain reason why not. A book, and a text longer than
 * the cap, come back as a list of parts: the learner picks one, and only that part is read.
 */
import { decodeText } from "./decode";
import { BookError, openBook } from "./epub";
import { MAX_SENTENCE_CHARS, paragraphsOfText, sentencesOf } from "./sentences";
import { looksLikeSubtitles, subtitleLines } from "./subtitles";
import { isZip } from "./zip";

export type OwnTextSource = "paste" | "txt" | "subtitles" | "epub";

export const OWN_TEXT_LIMITS = {
  /** A book file: most of it is pictures, which are never unpacked. */
  bookBytes: 30 * 1024 * 1024,
  fileBytes: 5 * 1024 * 1024,
  /** One text in the app: about 35,000 words, more than a long chapter. */
  textChars: 200_000,
  texts: 50,
  totalChars: 3_000_000,
} as const;
/** A longer plain text is offered in parts of this size. */
const PART_CHARS = 100_000;

export type ImportProblem = "empty" | "binary" | "encoding" | "damaged" | "encrypted" | "bookTooLarge" | "fileTooLarge";

export type ImportPart = { title: string | null };
export type ImportParts = { kind: "parts"; source: OwnTextSource; title: string; language: string; parts: ImportPart[]; read(part: number): PartResult };
export type ImportResult = { kind: "text"; source: OwnTextSource; title: string; sentences: string[] } | ImportParts | { kind: "problem"; reason: ImportProblem };
/** A chapter longer than the cap comes back as parts of its own. */
export type PartResult = { kind: "text"; sentences: string[] } | ImportParts | { kind: "problem"; reason: ImportProblem };

const problem = (reason: ImportProblem) => ({ kind: "problem", reason }) as const;
export const charsOf = (sentences: readonly string[]) => sentences.reduce((n, s) => n + s.length, 0);

const LETTER = /\p{L}/u;
const spoken = (paragraphs: readonly string[]) => paragraphs.flatMap(sentencesOf).filter((s) => LETTER.test(s));

/** The file name without its ending. */
export const titleOfFile = (name: string) => name.replace(/^.*[\\/]/, "").replace(/\.[a-z0-9]{2,5}$/i, "").replace(/_/g, " ").trim();

/** The first words of a text that came without a name. */
export function titleOfText(sentences: readonly string[]): string {
  const first = [...(sentences[0] ?? "")];
  return first.length <= 40 ? first.join("") : `${first.slice(0, 40).join("").trimEnd()}…`;
}

function plain(sentences: string[], source: OwnTextSource, title: string): ImportResult {
  if (sentences.length === 0) return problem("empty");
  const name = title === "" ? titleOfText(sentences) : title;
  if (charsOf(sentences) <= OWN_TEXT_LIMITS.textChars) return { kind: "text", source, title: name, sentences };
  const parts: string[][] = [];
  let size = Infinity;
  for (const s of sentences) {
    if (size + s.length > PART_CHARS) {
      parts.push([]);
      size = 0;
    }
    parts[parts.length - 1]!.push(s);
    size += s.length;
  }
  return {
    kind: "parts",
    source,
    title: name,
    language: "",
    parts: parts.map(() => ({ title: null })),
    read: (n) => (parts[n] === undefined ? problem("empty") : { kind: "text", sentences: parts[n] }),
  };
}

/** Pasted text; subtitles are recognised by their times. */
export function importPasted(text: string): ImportResult {
  if (text.length > OWN_TEXT_LIMITS.fileBytes) return problem("fileTooLarge");
  const clean = text.normalize("NFC");
  return looksLikeSubtitles(clean) ? plain(spoken(subtitleLines(clean)), "paste", "") : plain(spoken(paragraphsOfText(clean)), "paste", "");
}

function importBook(bytes: Uint8Array, fileTitle: string): ImportResult {
  const guarded = <T,>(work: () => T): T | { kind: "problem"; reason: ImportProblem } => {
    try {
      return work();
    } catch (e) {
      if (!(e instanceof BookError)) return problem("damaged");
      return problem(e.reason === "tooLarge" ? "bookTooLarge" : e.reason);
    }
  };
  return guarded((): ImportResult => {
    const book = openBook(bytes);
    return {
      kind: "parts",
      source: "epub",
      title: book.title === "" ? fileTitle : book.title.slice(0, MAX_SENTENCE_CHARS),
      language: book.language,
      parts: book.chapters,
      read: (n) =>
        guarded((): PartResult => {
          const sentences = spoken(book.read(n));
          if (sentences.length === 0) return problem("empty");
          const chapter = plain(sentences, "epub", book.chapters[n]?.title ?? "");
          return chapter.kind === "text" ? { kind: "text", sentences } : chapter;
        }),
    };
  });
}

/** What the size alone tells, before a file is read into memory. */
export function sizeProblem(name: string, size: number | undefined): ImportProblem | null {
  if (size === undefined) return null;
  if (/\.epub$/i.test(name)) return size > OWN_TEXT_LIMITS.bookBytes ? "bookTooLarge" : null;
  return size > OWN_TEXT_LIMITS.fileBytes ? "fileTooLarge" : null;
}

/** The kind comes from the bytes, not from the name: pickers and mail programs rename files. */
export function importFile(bytes: Uint8Array, name: string, script: string): ImportResult {
  const title = titleOfFile(name);
  if (isZip(bytes)) return bytes.length > OWN_TEXT_LIMITS.bookBytes ? problem("bookTooLarge") : importBook(bytes, title);
  if (bytes.length > OWN_TEXT_LIMITS.fileBytes) return problem("fileTooLarge");
  const decoded = decodeText(bytes, script);
  if (!decoded.ok) return problem(decoded.reason);
  return looksLikeSubtitles(decoded.text) ? plain(spoken(subtitleLines(decoded.text)), "subtitles", title) : plain(spoken(paragraphsOfText(decoded.text)), "txt", title);
}
