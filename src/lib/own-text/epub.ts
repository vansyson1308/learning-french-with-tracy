/**
 * P5c: reads an EPUB book: its title, its chapters in reading order, and the text of one chapter at a time, so that a
 * long book never has to be unpacked whole. A book under DRM is refused with its own reason; the obfuscation of
 * embedded fonts, which the format allows, is not DRM.
 */
import { decodeText } from "./decode";
import { localName, paragraphsOf, scanMarkup } from "./markup";
import { readZipEntry, zipEntries, ZipError, type ZipEntry } from "./zip";

export type BookProblem = "damaged" | "encrypted" | "tooLarge" | "empty";
export class BookError extends Error {
  constructor(readonly reason: BookProblem) {
    super(`epub: ${reason}`);
  }
}

export type Book = {
  title: string;
  /** BCP 47 tag the book gives, lower case; "" without one. */
  language: string;
  chapters: { title: string | null }[];
  /** The paragraphs of one chapter. Throws a BookError. */
  read(chapter: number): string[];
};

/** One page of a book, unpacked. */
const MAX_PAGE_BYTES = 4 * 1024 * 1024;
const FONT_OBFUSCATION = new Set(["http://www.idpf.org/2008/embedding", "http://ns.adobe.com/pdf/enc#rc"]);

function resolvePath(base: string, href: string): string {
  const path = decodeSafe(href.split("#")[0]!.split("?")[0]!);
  const parts = path.startsWith("/") ? [] : base.split("/").slice(0, -1);
  for (const part of path.split("/")) {
    if (part === "..") parts.pop();
    else if (part !== "." && part !== "") parts.push(part);
  }
  return parts.join("/");
}

function decodeSafe(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

export function openBook(bytes: Uint8Array): Book {
  let entries: Map<string, ZipEntry>;
  const textOf = (path: string): string => {
    const entry = entries.get(path) ?? [...entries.values()].find((e) => e.name.toLowerCase() === path.toLowerCase());
    if (entry === undefined) throw new BookError("damaged");
    const decoded = decodeText(readZipEntry(bytes, entry, MAX_PAGE_BYTES));
    if (!decoded.ok) throw new BookError("damaged");
    return decoded.text;
  };
  const guarded = <T>(work: () => T): T => {
    try {
      return work();
    } catch (e) {
      if (e instanceof ZipError) throw new BookError(e.reason);
      throw e;
    }
  };

  return guarded(() => {
    entries = zipEntries(bytes);
    if (entries.has("META-INF/encryption.xml")) {
      let locked = false;
      scanMarkup(textOf("META-INF/encryption.xml"), {
        tag: ({ name, attributes, kind }) => {
          if (kind !== "close" && localName(name) === "encryptionmethod" && !FONT_OBFUSCATION.has((attributes().algorithm ?? "").toLowerCase())) locked = true;
        },
        text: () => {},
      });
      if (locked) throw new BookError("encrypted");
    }
    let opfPath = "";
    scanMarkup(textOf("META-INF/container.xml"), {
      tag: ({ name, attributes }) => {
        if (localName(name) === "rootfile" && opfPath === "") opfPath = decodeSafe(attributes()["full-path"] ?? "");
      },
      text: () => {},
    });
    if (opfPath === "") throw new BookError("damaged");

    const manifest = new Map<string, { path: string; type: string; properties: string }>();
    const spine: string[] = [];
    let title = "";
    let language = "";
    let ncxId = "";
    let inside = "";
    scanMarkup(textOf(opfPath), {
      tag: ({ name, attributes: attributesOf, kind }) => {
        const tag = localName(name);
        inside = kind === "open" ? tag : "";
        if (kind === "close") return;
        const attributes = attributesOf();
        if (tag === "item" && attributes.id !== undefined && attributes.href !== undefined) {
          manifest.set(attributes.id, { path: resolvePath(opfPath, attributes.href), type: attributes["media-type"] ?? "", properties: attributes.properties ?? "" });
        } else if (tag === "spine") ncxId = attributes.toc ?? "";
        else if (tag === "itemref" && attributes.idref !== undefined && attributes.linear !== "no") spine.push(attributes.idref);
      },
      text: (text) => {
        if (inside === "title" && title === "") title = text.replace(/\s+/g, " ").trim();
        if (inside === "language" && language === "") language = text.trim().toLowerCase();
      },
    });

    const items = [...manifest.values()];
    const nav = items.find((i) => i.properties.split(/\s+/).includes("nav"));
    const ncx = manifest.get(ncxId) ?? items.find((i) => i.type === "application/x-dtbncx+xml");
    const titles = new Map<string, string>();
    // A book without a readable table of contents still has its pages.
    try {
      if (nav !== undefined) navTitles(textOf(nav.path), nav.path, titles);
      if (titles.size === 0 && ncx !== undefined) ncxTitles(textOf(ncx.path), ncx.path, titles);
    } catch {
      titles.clear();
    }

    const pages = spine.flatMap((id) => {
      const item = manifest.get(id);
      return item !== undefined && item !== nav && /xhtml|html/.test(item.type) && entries.has(item.path) ? [item.path] : [];
    });
    // Pages the contents do not name go with the chapter before them, as reading systems show them.
    const chapters: { title: string | null; pages: string[] }[] = [];
    for (const path of pages) {
      const named = titles.get(path);
      if (named === undefined && titles.size > 0 && chapters.length > 0 && chapters[chapters.length - 1]!.title !== null) chapters[chapters.length - 1]!.pages.push(path);
      else chapters.push({ title: named ?? null, pages: [path] });
    }
    if (chapters.length === 0) throw new BookError("empty");
    return {
      title,
      language,
      chapters: chapters.map(({ title: t }) => ({ title: t })),
      read: (n) => guarded(() => (chapters[n]?.pages ?? []).flatMap((path) => paragraphsOf(textOf(path)))),
    };
  });
}

/** EPUB 3: the links of the navigation page. */
function navTitles(xhtml: string, base: string, titles: Map<string, string>): void {
  let toc = false;
  let path: string | null = null;
  let label = "";
  scanMarkup(xhtml, {
    tag: ({ name: full, attributes, kind }) => {
      const name = localName(full);
      if (name === "nav") toc = kind === "open" && (attributes()["epub:type"] ?? "toc").split(/\s+/).includes("toc");
      if (!toc || name !== "a") return;
      if (kind === "open") {
        path = resolvePath(base, attributes().href ?? "");
        label = "";
      } else if (path !== null) {
        const text = label.replace(/\s+/g, " ").trim();
        if (text !== "" && !titles.has(path)) titles.set(path, text);
        path = null;
      }
    },
    text: (text) => {
      if (path !== null) label += text;
    },
  });
}

/** EPUB 2: the navPoints of toc.ncx; a label comes before its content. */
function ncxTitles(xml: string, base: string, titles: Map<string, string>): void {
  let inLabel = false;
  let label = "";
  scanMarkup(xml, {
    tag: ({ name: full, attributes, kind }) => {
      const name = localName(full);
      if (name === "navlabel") {
        inLabel = kind === "open";
        if (inLabel) label = "";
      } else if (name === "content" && kind !== "close") {
        const path = resolvePath(base, attributes().src ?? "");
        const text = label.replace(/\s+/g, " ").trim();
        if (text !== "" && !titles.has(path)) titles.set(path, text);
      }
    },
    text: (text) => {
      if (inLabel) label += text;
    },
  });
}
