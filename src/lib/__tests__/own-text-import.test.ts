/** P5c: files a learner may bring, the broken and hostile ones included: each gives text or a plain reason, in bounded time. */
import { describe, expect, test } from "bun:test";
import { deflateRawSync } from "zlib";

import { decodePage, decodeText } from "../own-text/decode";
import { importFile, importPasted, OWN_TEXT_LIMITS, sizeProblem, titleOfFile, type ImportResult } from "../own-text/import";
import { paragraphsOf } from "../own-text/markup";
import { MAX_SENTENCE_CHARS, paragraphsOfText, sentencesOf } from "../own-text/sentences";
import { subtitleLines } from "../own-text/subtitles";
import { inflate, readZipEntry, zipEntries, ZipError } from "../own-text/zip";
import { epubOf, page, zipOf } from "./helpers/epub";

const utf8 = (s: string) => new TextEncoder().encode(s);
const utf16 = (s: string, bigEndian = false, mark = true) => {
  const text = mark ? `\ufeff${s}` : s;
  const out = new Uint8Array(text.length * 2);
  const v = new DataView(out.buffer);
  for (let i = 0; i < text.length; i++) v.setUint16(2 * i, text.charCodeAt(i), !bigEndian);
  return out;
};
const text = (r: ImportResult) => {
  if (r.kind !== "text") throw new Error(JSON.stringify(r));
  return r.sentences;
};
const reason = (r: { kind: string; reason?: string }) => (r.kind === "problem" ? r.reason : r.kind);
const parts = (r: ImportResult) => {
  if (r.kind !== "parts") throw new Error(JSON.stringify(r));
  return r;
};

describe("encodings", () => {
  const spanish = "El niño comió piñas. ¿Dónde está?";
  test("UTF-8 and UTF-16, with and without a mark", () => {
    for (const bytes of [utf8(spanish), utf8(`\ufeff${spanish}`), utf16(spanish), utf16(spanish, true), utf16(spanish, false, false), utf16(spanish, true, false)]) {
      expect(decodeText(bytes)).toEqual({ ok: true, text: spanish });
    }
  });

  test("Windows-1252 keeps Italian and French letters", () => {
    const italian = "Perché no? È così, però può andare più giù. “Sì”, disse.";
    const cp: Record<string, number> = { "“": 0x93, "”": 0x94 };
    expect(decodeText(Uint8Array.from(italian, (c) => cp[c] ?? c.charCodeAt(0)))).toEqual({ ok: true, text: italian });
  });

  test("a damaged or cut UTF-8 file stays UTF-8; what cannot be read is marked, never turned into other letters", () => {
    const whole = "El niño come piñas. Está bien. ".repeat(10);
    const damaged = utf8(whole);
    damaged[60] = 0xe9;
    const read = decodeText(damaged);
    expect(read.ok && read.text.includes("El niño come piñas.")).toBe(true);
    expect(read.ok && /[ÃÂ]/.test(read.text)).toBe(false);
    expect(read.ok && [...read.text].filter((c) => c === "\ufffd").length).toBe(1);
    for (const [script, s] of [["latin", "Mañana está aquí, señó"], ["hangul", "오늘은 날씨가 좋아요"], ["japanese", "今日は天気がいいです"], ["han", "今天天气很好"]] as const) {
      const bytes = utf8(s.repeat(5));
      for (const cut of [bytes.slice(0, -1), bytes.slice(1)]) {
        const r = decodeText(cut, script);
        expect([script, r.ok && r.text.includes(s)]).toEqual([script, true]);
      }
    }
    // Half of it damaged is another encoding.
    expect(decodeText(Uint8Array.from([0xc3, 0xb1, 0xe9, 0x20, 0xe1, 0x20]))).toEqual({ ok: true, text: "Ã±é á " });
  });

  test("Big5 is told from GB 18030, in both directions", () => {
    // 今天天氣很好。我們去公園吧。
    const big5 = Uint8Array.from("a4 b5 a4 d1 a4 d1 ae f0 ab dc a6 6e a1 43 a7 da ad cc a5 68 a4 bd b6 e9 a7 61 a1 43".split(" "), (x) => parseInt(x, 16));
    expect(decodeText(big5, "han")).toEqual({ ok: true, text: "今天天氣很好。我們去公園吧。" });
    // 今天天气很好。 and the traditional 今天天氣很好。 in GBK.
    const gb = Uint8Array.from("bd f1 cc ec cc ec c6 f8 ba dc ba c3 a1 a3".split(" "), (x) => parseInt(x, 16));
    expect(decodeText(gb, "han")).toEqual({ ok: true, text: "今天天气很好。" });
    const gbk = Uint8Array.from("bd f1 cc ec cc ec 9a e2 ba dc ba c3 a1 a3".split(" "), (x) => parseInt(x, 16));
    expect(decodeText(gbk, "han")).toEqual({ ok: true, text: "今天天氣很好。" });
  });

  test("a page of a book that is no UTF-8 is read as it says it is", () => {
    const sjis = Uint8Array.from([...utf8('<?xml version="1.0" encoding="Shift_JIS"?><p>'), 0x93, 0xfa, 0x96, 0x7b, 0x8c, 0xea, ...utf8("</p>")]);
    expect(decodePage(sjis)).toMatchObject({ ok: true, text: expect.stringContaining("日本語") });
    // Short, and it says UTF-8: one bad byte in four is still damage.
    const bad = utf8(page("<p>El niño come. ¿Dónde estáX?</p>"));
    bad[bad.lastIndexOf(0x58)] = 0xff;
    expect(decodePage(bad)).toMatchObject({ ok: true, text: expect.stringContaining("El niño come. ¿Dónde está\ufffd?") });
    const latin = Uint8Array.from([...utf8('<?xml version="1.0" encoding="ISO-8859-1"?><p>ni'), 0xf1, ...utf8("o</p>")]);
    expect(decodePage(latin)).toMatchObject({ ok: true, text: expect.stringContaining("niño") });
  });

  test("Windows-1258, as old Vietnamese programs wrote it: composed vowels, tone marks apart, bilingual lines", () => {
    // From the code page, not from our own table: "đ" F0, "ư" FD, "ơ" F5, "ă" E3; huyền CC, hỏi D2, ngã DE, sắc EC, nặng F2.
    const bytes = (s: string) => Uint8Array.from(s.match(/<[0-9a-f]{2}>|[^<]/g)!, (x) => (x.length > 1 ? parseInt(x.slice(1, 3), 16) : x.charCodeAt(0)));
    for (const [raw, expected] of [
      ["Xin ch<e0>o c<e1>c ba<f2>n, ch<fa>c mo<f2>i ng<fd><f5><cc>i", "Xin chào các bạn, chúc mọi người"],
      ["T<f4>i <f0>ang ho<f2>c", "Tôi đang học"],
      ["1. perro: con ch<f3>. 2. ma<f1>ana: ng<e0>y mai, bu<f4><d2>i s<e1>ng <f0><ea><ec>n s<f5><ec>m", "1. perro: con chó. 2. ma\u00f1ana: ngày mai, buổi sáng đến sớm"],
      ["<d0><fd><f5><cc>ng ph<f4><ec>, qu<e3>ng tr<fd><f5><cc>ng, <f0>e<f2>p", "Đường phố, quăng trường, đẹp"],
    ] as const) expect(decodeText(bytes(raw))).toEqual({ ok: true, text: expected });
    // Italian has the same bytes after an i, and stays Italian.
    expect(decodeText(bytes("Cominci<f2>, mangi<f2>, lasci<f2>, cambi<f2>."))).toEqual({ ok: true, text: "Cominciò, mangiò, lasciò, cambiò." });
  });

  test("Windows-1258 is Vietnamese again, with its tone marks joined", () => {
    // "Tiếng Việt rất đẹp, tôi học mỗi ngày": vowel byte, then tone byte.
    const bytes = Uint8Array.from([
      ...[0x54, 0x69, 0xea, 0xec, 0x6e, 0x67, 0x20, 0x56, 0x69, 0xea, 0xf2, 0x74, 0x20],
      ...[0x72, 0xe2, 0xec, 0x74, 0x20, 0xf0, 0x65, 0xf2, 0x70, 0x2c, 0x20],
      ...[0x74, 0xf4, 0x69, 0x20, 0x68, 0x6f, 0xf2, 0x63, 0x20, 0x6d, 0xf4, 0xde, 0x69, 0x20, 0x6e, 0x67, 0x61, 0xcc, 0x79],
    ]);
    expect(decodeText(bytes)).toEqual({ ok: true, text: "Tiếng Việt rất đẹp, tôi học mỗi ngày" });
  });

  test("an old Japanese file is read where the device knows the code page, and refused with advice where it does not", () => {
    const sjis = Uint8Array.from([0x93, 0xfa, 0x96, 0x7b, 0x8c, 0xea, 0x81, 0x42]);
    expect(decodeText(sjis, "japanese")).toEqual({ ok: true, text: "日本語。" });
    const kept = globalThis.TextDecoder;
    (globalThis as { TextDecoder?: unknown }).TextDecoder = undefined;
    try {
      expect(decodeText(sjis, "japanese")).toEqual({ ok: false, reason: "encoding" });
    } finally {
      globalThis.TextDecoder = kept;
    }
  });

  test("a picture is not a text; malformed UTF-8 never throws", () => {
    const png = Uint8Array.from({ length: 4000 }, (_, i) => (i * 37) % 256);
    expect(reason(importFile(png, "a.txt", "latin"))).toBe("binary");
    for (const bad of [[0xc0, 0xaf], [0xed, 0xa0, 0x80], [0xf5, 0x80, 0x80, 0x80], [0xe2, 0x82]]) expect(() => decodeText(Uint8Array.from(bad))).not.toThrow();
  });
});

describe("plain text", () => {
  test("wrapped lines are one paragraph, an empty line starts another", () => {
    const wrapped = "Era una mañana fría de invierno y nadie quería salir de\r\nla casa grande.\r\n\r\nLuego salió el sol.";
    expect(paragraphsOfText(wrapped)).toEqual(["Era una mañana fría de invierno y nadie quería salir de la casa grande.", "Luego salió el sol."]);
    expect(paragraphsOfText("uno\ndos\ntres")).toEqual(["uno", "dos", "tres"]);
  });

  test("sentences end where they end in each language", () => {
    expect(sentencesOf("Mr. Smith paid 3.50 dollars. \"Really?\" she asked. Yes!")).toEqual(["Mr. Smith paid 3.50 dollars.", "\"Really?\" she asked.", "Yes!"]);
    expect(sentencesOf("Am 3. Mai kommt er z. B. mit dem Zug. Gut.")).toEqual(["Am 3. Mai kommt er z. B. mit dem Zug.", "Gut."]);
    expect(sentencesOf("「行きますか。」と聞いた。はい！")).toEqual(["「行きますか。」と聞いた。", "はい！"]);
    expect(sentencesOf("你好吗？我很好。")).toEqual(["你好吗？", "我很好。"]);
  });

  test("nothing is longer than a block the reader shows, and no character is lost", () => {
    const long = Array.from({ length: 400 }, (_, i) => `palabra${i}`).join(" ");
    const cut = sentencesOf(long);
    expect(Math.max(...cut.map((s) => s.length))).toBeLessThanOrEqual(MAX_SENTENCE_CHARS);
    expect(cut.join(" ")).toBe(long);
    const emoji = "😀".repeat(400);
    expect(sentencesOf(emoji).join("")).toBe(emoji);
    expect(sentencesOf(emoji).every((s) => !/[\ud800-\udbff]$/.test(s))).toBe(true);
  });

  test("empty text, spaces and numbers only", () => {
    for (const empty of ["", " \n\n\t", "123 456\n***", "\u200b\ufeff"]) expect(reason(importPasted(empty))).toBe("empty");
    expect(reason(importFile(new Uint8Array(0), "a.txt", "latin"))).toBe("empty");
  });

  test("a text above the cap comes in parts that together are the whole text", () => {
    const line = "Los niños juegan en el parque y comen pan con queso. ";
    const long = line.repeat(8000);
    const r = parts(importFile(utf8(long), "novela_larga.txt", "latin"));
    expect(r.title).toBe("novela larga");
    expect(r.parts.length).toBeGreaterThan(2);
    const back = r.parts.flatMap((_, i) => {
      const part = r.read(i);
      if (part.kind !== "text") throw new Error(JSON.stringify(part));
      expect(part.sentences.join("").length).toBeLessThanOrEqual(OWN_TEXT_LIMITS.textChars);
      return part.sentences;
    });
    expect(back).toHaveLength(8000);
    expect(reason(r.read(99))).toBe("empty");
  });

  test("5 MB is read, more is refused, and nothing hangs", () => {
    const started = Date.now();
    const five = new Uint8Array(OWN_TEXT_LIMITS.fileBytes).fill(0x61);
    expect(importFile(five, "a.txt", "latin").kind).toBe("parts");
    expect(reason(importFile(new Uint8Array(OWN_TEXT_LIMITS.fileBytes + 1).fill(0x61), "a.txt", "latin"))).toBe("fileTooLarge");
    for (const nasty of ["<", "[", "(", "{\\", "&", "a.", "\n", "-->", "<p", "\"", "( "]) importFile(utf8(`00:01 --> 00:02\n${nasty.repeat(200_000)}`), "a.srt", "latin");
    expect(Date.now() - started).toBeLessThan(20_000);
    expect(sizeProblem("a.epub", OWN_TEXT_LIMITS.bookBytes + 1)).toBe("bookTooLarge");
    expect(sizeProblem("a.srt", OWN_TEXT_LIMITS.fileBytes + 1)).toBe("fileTooLarge");
    expect(sizeProblem("a.srt", undefined)).toBeNull();
  });

  test("a file that is one paragraph, or one of open style marks, takes linear time", () => {
    const quickest = (work: () => void) =>
      Math.min(
        ...[1, 2, 3].map(() => {
          const at = performance.now();
          work();
          return performance.now() - at;
        })
      );
    const cases: [string, (n: number) => void][] = [
      ["wrapped lines", (n) => void paragraphsOfText(("palabra ".repeat(9) + "\n").repeat(n * 800))],
      ["style marks", (n) => void subtitleLines(`00:01 --> 00:02\n${"{\\".repeat(n * 2000)}`)],
      ["short style marks", (n) => void subtitleLines(`00:01 --> 00:02\n${`${"{\\".repeat(900)}\n`.repeat(n * 5)}`)],
      ["cues that go on", (n) => void subtitleLines("00:01 --> 00:02\nhola a\n\n00:02 --> 00:03\ntodos los\n\n".repeat(n * 300))],
    ];
    for (const [name, work] of cases) {
      const quarter = quickest(() => work(16));
      const whole = quickest(() => work(64));
      // Four times the text: 4 when linear, 16 when quadratic. What takes no time at all proves nothing.
      expect([name, whole < 250 || whole / quarter < 9]).toEqual([name, true]);
    }
  });

  test("titles", () => {
    expect(titleOfFile("content://x/mi_libro.es.txt")).toBe("mi libro.es");
    const r = importPasted("Una frase bastante larga que no cabe en el título de la lista. Otra.");
    expect(r.kind === "text" && r.title).toBe("Una frase bastante larga que no cabe en…");
  });
});

describe("subtitles", () => {
  const srt = `1\r\n00:00:01,000 --> 00:00:02,500\r\n<i>Hola, {\\an8}Marta.</i>\r\n\r\n2\r\n00:00:03,000 --> 00:00:04,000\r\n[música]\r\n\r\n3\r\n00:00:05,000 --> 00:00:06,000\r\n<font color="#ff0000">No sé dónde</font>\r\n\r\n4\r\n00:00:06,000 --> 00:00:07,000\r\nestá mi perro.\r\n\r\n5\r\n00:00:08,000 --> 00:00:09,000\r\n- ¿Vienes?\r\n- Sí &amp; no.\r\n`;
  test("srt: no numbers, times, tags or sounds; a sentence over two cues is one", () => {
    expect(text(importFile(utf8(srt), "peli.srt", "latin"))).toEqual(["Hola, Marta.", "No sé dónde está mi perro.", "¿Vienes?", "Sí & no."]);
  });

  test("vtt: header, notes, settings, voices and rolling captions", () => {
    const vtt = `WEBVTT - x\n\nNOTE this is\na note\n\nSTYLE\n::cue { color: red }\n\nintro\n00:01.000 --> 00:02.000 align:start\n<v Ana>Buenos <00:01.500><c>días</c>\n\n00:02.000 --> 00:03.000\nBuenos días\n\n00:03.000 --> 00:04.000\n♪ La la ♪\n`;
    const r = importFile(utf8(vtt), "x.vtt", "latin");
    expect(r.kind === "text" && r.source).toBe("subtitles");
    expect(text(r)).toEqual(["Buenos días", "La la"]);
  });

  test("vtt: rolling captions, as video sites write them, say each line once", () => {
    const cue = (a: string, b: string, lines: string) => `00:00:0${a} --> 00:00:0${b}\n${lines}\n\n`;
    const rolling =
      "WEBVTT\nKind: captions\n\n" +
      cue("0.000", "2.000", " \nhola<00:00:00.5><c> a</c><c> todos</c>") +
      cue("2.000", "2.010", "hola a todos\n ") +
      cue("2.010", "4.000", "hola a todos\nbienvenidos<00:00:03><c> al</c><c> canal</c>") +
      cue("4.000", "4.010", "bienvenidos al canal\n ") +
      cue("4.010", "6.000", "bienvenidos al canal\nHoy<c> vamos</c>");
    expect(subtitleLines(rolling)).toEqual(["hola a todos bienvenidos al canal", "Hoy vamos"]);
    const growing = cue("0.000", "1.000", "Hoy vamos") + cue("1.000", "2.000", "Hoy vamos a cocinar") + cue("2.000", "3.000", "Hoy vamos a cocinar arroz.");
    expect(subtitleLines(growing)).toEqual(["Hoy vamos a cocinar arroz."]);
    // Not rolling: what a speaker says again later, and a longer answer after a full stop, stay.
    const plainTalk = cue("0.000", "1.000", "Sí.") + cue("1.000", "2.000", "Sí. Vamos.") + cue("2.000", "3.000", "Sí.");
    expect(subtitleLines(plainTalk)).toEqual(["Sí.", "Sí. Vamos.", "Sí."]);
  });

  test("Japanese cues join without a space; pasted subtitles are recognised", () => {
    expect(subtitleLines("1\n00:00:01,000 --> 00:00:02,000\n明日は\n雨です。")).toEqual(["明日は雨です。"]);
    expect(text(importPasted(srt))[0]).toBe("Hola, Marta.");
  });
});

describe("zip", () => {
  test("what zlib packs comes back, at every level and size", () => {
    for (const size of [0, 1, 300, 70_000]) {
      const raw = Uint8Array.from({ length: size }, (_, i) => (i * i) % 251);
      for (const level of [0, 1, 9]) expect(inflate(new Uint8Array(deflateRawSync(raw, { level })), 1 << 20)).toEqual(raw);
    }
  });

  const problemOf = (work: () => unknown) => {
    try {
      work();
    } catch (e) {
      if (e instanceof ZipError) return e.reason;
      throw e;
    }
    return "none";
  };
  const read = (zip: Uint8Array, name: string, limit = 1 << 20) => readZipEntry(zip, zipEntries(zip).get(name)!, limit);

  test("a bomb stops at the limit, whatever size it claims", () => {
    const zeros = new Uint8Array(50_000_000);
    expect(problemOf(() => read(zipOf([{ name: "a", data: zeros }]), "a"))).toBe("tooLarge");
    expect(problemOf(() => read(zipOf([{ name: "a", data: zeros, lie: { size: 10 } }]), "a"))).not.toBe("none");
    expect(problemOf(() => inflate(new Uint8Array(deflateRawSync(zeros)), 1000))).toBe("tooLarge");
  });

  test("a wrong checksum, a locked entry, a cut file and noise are refused", () => {
    expect(problemOf(() => read(zipOf([{ name: "a", data: "hola", lie: { crc: 1 } }]), "a"))).toBe("damaged");
    expect(problemOf(() => read(zipOf([{ name: "a", data: "hola", lie: { flags: 1 } }]), "a"))).toBe("encrypted");
    const whole = zipOf([{ name: "a", data: "hola ".repeat(500) }]);
    for (let n = 0; n < whole.length; n += 7) expect(problemOf(() => read(whole.slice(0, n), "a"))).toBe("damaged");
    for (let seed = 1; seed < 200; seed++) {
      const noisy = whole.slice();
      noisy[(seed * 7919) % noisy.length]! ^= 1 + (seed % 255);
      expect(() => {
        try {
          const e = zipEntries(noisy).get("a");
          if (e !== undefined) readZipEntry(noisy, e, 1 << 20);
        } catch (err) {
          if (!(err instanceof ZipError)) throw err;
        }
      }).not.toThrow();
    }
  });
});

describe("epub", () => {
  test("title, language, chapters by name, text of one chapter; pages without a name go with the chapter before", () => {
    const r = parts(
      importFile(
        epubOf({ title: "Don &amp; Co", language: "es-ES", chapters: [{ title: "Uno", body: "<h1>Uno</h1><p>El perro duerme. El gato come.</p>" }, { body: "<p>Sigue el cap&iacute;tulo.</p>" }, { title: "Dos", body: "<p>Fin.</p>" }] }),
        "x.epub",
        "latin"
      )
    );
    expect([r.title, r.language, r.parts]).toEqual(["Don & Co", "es-es", [{ title: "Uno" }, { title: "Dos" }]]);
    expect(r.read(0)).toEqual({ kind: "text", sentences: ["Uno", "El perro duerme.", "El gato come.", "Sigue el capítulo."] });
    expect(r.read(1)).toEqual({ kind: "text", sentences: ["Fin."] });
  });

  test("scripts, styles, hidden readings and pictures give no text; broken markup still gives its words", () => {
    const body = `<script>if (a < b) { document.write("<p>malo</p>") }</script><p onclick="alert('x')">Hola <b>mun</b>do<!-- <p>no</p> --></p><svg><text>no</text></svg><p>私は<ruby>本<rp>(</rp><rt>ほん</rt><rp>)</rp></ruby>が好き。<p>sin cerrar <a href="javascript:alert(1)">aquí</a> 1 < 2`;
    expect(paragraphsOf(body)).toEqual(["Hola mundo", "私は本が好き。", "sin cerrar aquí 1 < 2"]);
  });

  test("a book under DRM is refused as such; hidden fonts are not DRM", () => {
    const enc = (algorithm: string) => [{ name: "META-INF/encryption.xml", data: `<encryption><enc:EncryptedData><enc:EncryptionMethod Algorithm="${algorithm}"/></enc:EncryptedData></encryption>` }];
    const chapters = [{ title: "Uno", body: "<p>Hola.</p>" }];
    expect(reason(importFile(epubOf({ chapters, extra: enc("http://www.w3.org/2001/04/xmlenc#aes128-cbc") }), "x.epub", "latin"))).toBe("encrypted");
    expect(importFile(epubOf({ chapters, extra: enc("http://www.idpf.org/2008/embedding") }), "x.epub", "latin").kind).toBe("parts");
  });

  test("a zip that is no book, a book without pages, an empty and an oversized chapter", () => {
    expect(reason(importFile(zipOf([{ name: "a.txt", data: "hola" }]), "x.epub", "latin"))).toBe("damaged");
    expect(reason(importFile(epubOf({ chapters: [], opf: "<package><manifest/><spine/></package>" }), "x.epub", "latin"))).toBe("empty");
    // Numbered lines: one line 9,000 times packs so well that the guard against bombs stops it with some zlib builds.
    const lines = Array.from({ length: 9000 }, (_, i) => `Hola a los ${i} amigos de aquí.`);
    const r = parts(importFile(epubOf({ chapters: [{ title: "Foto", body: "<img src='a.png'/>" }, { title: "Bomba", body: "<p>a</p>".repeat(700_000) }, { title: "Largo", body: lines.map((l) => `<p>${l}</p>`).join("") }] }), "x.epub", "latin"));
    expect(reason(r.read(0))).toBe("empty");
    expect(reason(r.read(1))).toBe("bookTooLarge");
    // A chapter above the cap is offered in parts like a long plain text, and the parts are the whole chapter.
    const long = r.read(2);
    if (long.kind !== "parts") throw new Error(JSON.stringify(long));
    const pieces = long.parts.map((_, i) => text({ source: "epub", title: "", ...long.read(i) } as ImportResult));
    expect(pieces.length).toBeGreaterThan(1);
    expect(pieces.flat()).toEqual(lines);
  });
});
