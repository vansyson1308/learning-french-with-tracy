/** P5c: small zip and EPUB files for the importer tests, written by hand so that broken ones can be made too. */
import { deflateRawSync } from "zlib";

import { crc32 } from "../../own-text/zip";

export type ZipItem = { name: string; data: string | Uint8Array; stored?: boolean; /** Wrong size, checksum or flag in the directory. */ lie?: Partial<{ size: number; crc: number; flags: number }> };

const bytesOf = (data: string | Uint8Array) => (typeof data === "string" ? new TextEncoder().encode(data) : data);

export function zipOf(items: readonly ZipItem[]): Uint8Array {
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  const add = (list: Uint8Array[], b: Uint8Array) => {
    list.push(b);
    return b.length;
  };
  for (const { name, data, stored, lie } of items) {
    const raw = bytesOf(data);
    const body = stored ? raw : new Uint8Array(deflateRawSync(raw));
    const nameBytes = bytesOf(name);
    const head = (signature: number, extra: number) => {
      const b = new Uint8Array(extra + nameBytes.length);
      const v = new DataView(b.buffer);
      v.setUint32(0, signature, true);
      const at = signature === 0x02014b50 ? 6 : 4;
      v.setUint16(at, 20, true);
      v.setUint16(at + 2, (lie?.flags ?? 0) | 0x800, true);
      v.setUint16(at + 4, stored ? 0 : 8, true);
      v.setUint32(at + 10, lie?.crc ?? crc32(raw), true);
      v.setUint32(at + 14, body.length, true);
      v.setUint32(at + 18, lie?.size ?? raw.length, true);
      v.setUint16(at + 22, nameBytes.length, true);
      if (signature === 0x02014b50) v.setUint32(42, offset, true);
      b.set(nameBytes, extra);
      return b;
    };
    central.push(head(0x02014b50, 46));
    offset += add(chunks, head(0x04034b50, 30)) + add(chunks, body);
  }
  const size = central.reduce((n, b) => n + b.length, 0);
  const end = new Uint8Array(22);
  const v = new DataView(end.buffer);
  v.setUint32(0, 0x06054b50, true);
  v.setUint16(8, items.length, true);
  v.setUint16(10, items.length, true);
  v.setUint32(12, size, true);
  v.setUint32(16, offset, true);
  const all = [...chunks, ...central, end];
  const out = new Uint8Array(all.reduce((n, b) => n + b.length, 0));
  let at = 0;
  for (const b of all) {
    out.set(b, at);
    at += b.length;
  }
  return out;
}

export const page = (body: string) => `<?xml version="1.0" encoding="utf-8"?><!DOCTYPE html><html xmlns="http://www.w3.org/1999/xhtml"><head><title>x</title><style>p{color:red}</style></head><body>${body}</body></html>`;

/** An EPUB 3 book: one page per chapter, named in the navigation page. */
export function epubOf(args: { title?: string; language?: string; chapters: { title?: string; body: string }[]; extra?: ZipItem[]; opf?: string }): Uint8Array {
  const { title = "Quyển sách", language = "es", chapters } = args;
  const items = chapters.map((_, i) => `<item id="c${i}" href="text/c%20${i}.xhtml" media-type="application/xhtml+xml"/>`).join("");
  const nav = page(`<nav epub:type="toc"><ol>${chapters.map((c, i) => (c.title === undefined ? "" : `<li><a href="text/c%20${i}.xhtml#top">${c.title}</a></li>`)).join("")}</ol></nav>`);
  return zipOf([
    { name: "mimetype", data: "application/epub+zip", stored: true },
    { name: "META-INF/container.xml", data: `<container><rootfiles><rootfile full-path="OEBPS/book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>` },
    {
      name: "OEBPS/book.opf",
      data:
        args.opf ??
        `<package><metadata xmlns:dc="x"><dc:title>${title}</dc:title><dc:language>${language}</dc:language></metadata><manifest><item id="nav" href="nav.xhtml" properties="nav" media-type="application/xhtml+xml"/>${items}</manifest><spine>${chapters.map((_, i) => `<itemref idref="c${i}"/>`).join("")}</spine></package>`,
    },
    { name: "OEBPS/nav.xhtml", data: nav },
    ...chapters.map((c, i) => ({ name: `OEBPS/text/c ${i}.xhtml`, data: page(c.body) })),
    ...(args.extra ?? []),
  ]);
}
