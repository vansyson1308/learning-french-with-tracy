/**
 * P5c: a tolerant scanner for the XML and XHTML inside a book. It only reads: nothing in a book is ever run or
 * rendered, scripts and styles are dropped, and entities are the five of XML, the numeric ones and the common names
 * of HTML (a DTD's own entities are never expanded, so none can grow the text).
 */
export type Tag = { name: string; attributes(): Record<string, string>; kind: "open" | "close" | "empty" };

const NAMED: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ensp: " ", emsp: " ", thinsp: " ", shy: "", zwnj: "", zwj: "", ndash: "–", mdash: "—", hellip: "…", bull: "•", middot: "·",
  lsquo: "‘", rsquo: "’", sbquo: "‚", ldquo: "“", rdquo: "”", bdquo: "„", laquo: "«", raquo: "»", lsaquo: "‹", rsaquo: "›", iexcl: "¡", iquest: "¿", deg: "°", euro: "€", pound: "£", copy: "©", reg: "®", trade: "™", ordf: "ª", ordm: "º",
  szlig: "ß", aelig: "æ", AElig: "Æ", oelig: "œ", OElig: "Œ", oslash: "ø", Oslash: "Ø", aring: "å", Aring: "Å", ccedil: "ç", Ccedil: "Ç", ntilde: "ñ", Ntilde: "Ñ", eth: "ð", thorn: "þ",
};
const MARKS: Record<string, string> = { grave: "\u0300", acute: "\u0301", circ: "\u0302", tilde: "\u0303", uml: "\u0308" };

export function decodeEntities(text: string): string {
  if (!text.includes("&")) return text;
  return text.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z][a-z0-9]{1,10});/gi, (whole, name: string) => {
    if (name[0] === "#") {
      const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : Number(name.slice(1));
      return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code < 0xe000) ? String.fromCodePoint(code) : "";
    }
    const known = NAMED[name] ?? NAMED[name.toLowerCase()];
    if (known !== undefined) return known;
    const mark = /^([a-z])(grave|acute|circ|tilde|uml)$/i.exec(name);
    return mark === null ? whole : (mark[1]! + MARKS[mark[2]!.toLowerCase()]!).normalize("NFC");
  });
}

function attributesOf(source: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of source.matchAll(/([^\s=/"'<>]{1,60})\s{0,20}=\s{0,20}(?:"([^"]*)"|'([^']*)')/g)) out[m[1]!.toLowerCase()] = decodeEntities(m[2] ?? m[3] ?? "");
  return out;
}

const MAX_TAG_CHARS = 20_000;

/** Index just past the ">" that closes the tag starting at `at`, or -1; quotes may hold a ">". */
function tagEnd(source: string, at: number): number {
  let quote = "";
  const limit = Math.min(source.length, at + MAX_TAG_CHARS);
  for (let i = at + 1; i < limit; i++) {
    const ch = source[i]!;
    if (quote !== "") {
      if (ch === quote) quote = "";
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === ">") return i + 1;
    else if (ch === "<") return -1;
  }
  return -1;
}

/** Walk the tags and the text of a document in order. Comments, declarations and processing instructions are skipped. */
export function scanMarkup(source: string, on: { tag(tag: Tag): void; text(text: string): void }): void {
  let at = 0;
  while (at < source.length) {
    const open = source.indexOf("<", at);
    if (open < 0) {
      on.text(decodeEntities(source.slice(at)));
      return;
    }
    if (open > at) on.text(decodeEntities(source.slice(at, open)));
    if (source.startsWith("<!--", open)) {
      const end = source.indexOf("-->", open + 4);
      at = end < 0 ? source.length : end + 3;
    } else if (source.startsWith("<![CDATA[", open)) {
      const end = source.indexOf("]]>", open + 9);
      on.text(source.slice(open + 9, end < 0 ? source.length : end));
      at = end < 0 ? source.length : end + 3;
    } else if (source.startsWith("<!", open)) {
      // A DOCTYPE may hold declarations in brackets.
      const close = source.indexOf(">", open);
      const end = close >= 0 && source.slice(open, close).includes("[") ? source.indexOf("]>", open) + 1 : close;
      at = end <= 0 ? source.length : end + 1;
    } else if (source.startsWith("<?", open)) {
      const end = source.indexOf("?>", open + 2);
      at = end < 0 ? source.length : end + 2;
    } else {
      const m = /^<(\/?)([a-z][^\s/>]*)/i.exec(source.slice(open, open + 80));
      const end = m === null ? -1 : tagEnd(source, open);
      if (m === null || end < 0) {
        // A lone "<" is text.
        on.text("<");
        at = open + 1;
        continue;
      }
      const name = m[2]!.toLowerCase();
      const body = source.slice(open + m[0].length, end - 1);
      const kind = m[1] === "/" ? "close" : body.endsWith("/") ? "empty" : "open";
      on.tag({ name, attributes: () => (kind === "close" ? {} : attributesOf(body)), kind });
      at = end;
      if (kind === "open" && (name === "script" || name === "style")) {
        // Raw text up to the end tag, whatever it contains.
        const end = name === "script" ? /<\/script[\s>]/gi : /<\/style[\s>]/gi;
        end.lastIndex = at;
        at = end.exec(source)?.index ?? source.length;
      }
    }
  }
}

/** The part of a name after its prefix: "dc:title" → "title". */
export const localName = (name: string) => name.slice(name.indexOf(":") + 1);

const BLOCK = new Set(["p", "div", "section", "article", "aside", "header", "footer", "main", "h1", "h2", "h3", "h4", "h5", "h6", "li", "ul", "ol", "dl", "dt", "dd", "blockquote", "pre", "table", "tr", "td", "th", "caption", "figure", "figcaption", "hr", "body", "br"]);
/** rt and rp: furigana and pinyin over a word would repeat it. */
const DROPPED = new Set(["head", "script", "style", "svg", "math", "rt", "rp", "nav", "template", "object", "iframe", "noscript", "audio", "video"]);

/** The readable text of an XHTML page, one string per paragraph. */
export function paragraphsOf(xhtml: string): string[] {
  const out: string[] = [];
  let line = "";
  const dropped: string[] = [];
  const flush = () => {
    const text = line.replace(/[\s\u200b\ufeff]+/g, " ").trim();
    if (text !== "") out.push(text);
    line = "";
  };
  scanMarkup(xhtml, {
    tag: ({ name: full, kind }) => {
      const name = localName(full);
      if (DROPPED.has(name)) {
        if (kind === "open") dropped.push(name);
        else if (kind === "close") {
          const at = dropped.lastIndexOf(name);
          if (at >= 0) dropped.length = at;
        }
      } else if (dropped.length === 0 && BLOCK.has(name)) flush();
    },
    text: (text) => {
      if (dropped.length === 0) line += text;
    },
  });
  flush();
  return out;
}
