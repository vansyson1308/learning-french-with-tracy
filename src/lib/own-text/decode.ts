/**
 * P5c: bytes of a text file → text. UTF-8 (a few damaged bytes are replaced) and UTF-16 (with or without a mark), else the Windows code page the bytes
 * fit: 1258 (Vietnamese) or 1252 (Western Europe). East Asian code pages need tables the device may have
 * (TextDecoder); without them the file is refused with the advice to save it as UTF-8. Never throws.
 */
export type Decoded = { ok: true; text: string } | { ok: false; reason: "binary" | "encoding" };

/** 0x80–0x9F of Windows-1252; the rest of the page is Latin-1. */
const CP1252_HIGH = "€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ";
/** Where Windows-1258 differs from 1252: Ă Đ Ơ Ư ă đ ơ ư ₫ and the five combining tone marks. */
const CP1258: Record<number, string> = {
  0xc3: "Ă", 0xcc: "\u0300", 0xd0: "Đ", 0xd2: "\u0309", 0xd5: "Ơ", 0xdd: "Ư", 0xde: "\u0303",
  0xe3: "ă", 0xec: "\u0301", 0xf0: "đ", 0xf2: "\u0323", 0xf5: "ơ", 0xfd: "ư", 0xfe: "₫",
};
const TONE_BYTES = new Set([0xcc, 0xd2, 0xde, 0xec, 0xf2]);
const CHUNK = 8192;

function fromUnits(units: ArrayLike<number> & { subarray(a: number, b: number): Uint16Array }, length: number): string {
  let out = "";
  for (let i = 0; i < length; i += CHUNK) out += String.fromCharCode(...units.subarray(i, Math.min(i + CHUNK, length)));
  return out;
}

/** Marks what could not be read; the reader screen says so where a text has one. */
export const UNREADABLE = "\ufffd";

/**
 * UTF-8, with how much of it is UTF-8: sequences of several bytes that are `good`, bytes that are `bad` (overlong
 * forms and surrogates included), and whether the file starts or ends inside a sequence, as a cut file does. Every
 * run of unreadable bytes becomes one U+FFFD.
 */
function readUtf8(bytes: Uint8Array, from: number): { text: string; good: number; bad: number; cut: boolean } {
  const units = new Uint16Array(bytes.length - from);
  let n = 0;
  let good = 0;
  let bad = 0;
  let cut = false;
  const unreadable = () => {
    if (n === 0 || units[n - 1] !== 0xfffd) units[n++] = 0xfffd;
  };
  for (let i = from; i < bytes.length; ) {
    const b = bytes[i]!;
    if (b < 0x80) {
      units[n++] = b;
      i += 1;
      continue;
    }
    const size = b >= 0xf0 && b < 0xf5 ? 4 : b >= 0xe0 && b < 0xf0 ? 3 : b >= 0xc2 && b < 0xe0 ? 2 : 0;
    let cp = b & (0xff >> (size + 1));
    let k = 1;
    for (; k < size && i + k < bytes.length && (bytes[i + k]! & 0xc0) === 0x80; k++) cp = (cp << 6) | (bytes[i + k]! & 0x3f);
    const malformed = size === 0 || k < size || (size === 3 && (cp < 0x800 || (cp >= 0xd800 && cp < 0xe000))) || (size === 4 && (cp < 0x10000 || cp > 0x10ffff));
    if (malformed) {
      if ((k < size && i + k === bytes.length) || (i - from < 3 && n <= 1 && (b & 0xc0) === 0x80)) cut = true;
      else bad += 1;
      unreadable();
      i += size === 0 ? 1 : k;
      continue;
    }
    good += 1;
    if (cp >= 0x10000) {
      units[n++] = 0xd800 + ((cp - 0x10000) >> 10);
      units[n++] = 0xdc00 + ((cp - 0x10000) & 0x3ff);
    } else units[n++] = cp;
    i += size;
  }
  return { text: fromUnits(units, n), good, bad, cut };
}

/** Of the letters beyond ASCII this share must read as UTF-8; in other code pages hardly any does. */
const GOOD_PER_BAD = 3;
/** The same for a file that says it is UTF-8. */
const GOOD_PER_BAD_DECLARED = 1;

/** The text when the bytes are UTF-8, a few damaged ones apart; null when they are something else. */
export function decodeUtf8(bytes: Uint8Array, from = 0, goodPerBad = GOOD_PER_BAD): string | null {
  const { text, good, bad, cut } = readUtf8(bytes, from);
  if (bad === 0 && !cut) return text;
  return good > 0 && good >= goodPerBad * bad ? text : null;
}

function decodeUtf16(bytes: Uint8Array, from: number, littleEndian: boolean): string {
  const n = Math.floor((bytes.length - from) / 2);
  const units = new Uint16Array(n);
  for (let i = 0; i < n; i++) {
    const a = bytes[from + 2 * i]!;
    const b = bytes[from + 2 * i + 1]!;
    units[i] = littleEndian ? a | (b << 8) : (a << 8) | b;
  }
  return fromUnits(units, n);
}

/** UTF-16 without a mark shows as text whose every other byte is mostly zero. */
function utf16Guess(bytes: Uint8Array): "le" | "be" | null {
  const n = Math.min(bytes.length & ~1, 4096);
  if (n < 4) return null;
  let even = 0;
  let odd = 0;
  for (let i = 0; i < n; i += 2) {
    if (bytes[i] === 0) even += 1;
    if (bytes[i + 1] === 0) odd += 1;
  }
  const half = n / 2;
  if (odd > half * 0.3 && even < half * 0.05) return "le";
  if (even > half * 0.3 && odd < half * 0.05) return "be";
  return null;
}

/** In Windows-1258 a tone mark follows its vowel; the same bytes in 1252 (Italian ì, ò) follow consonants. */
function looksVietnamese(bytes: Uint8Array): boolean {
  let tones = 0;
  let afterVowel = 0;
  let barred = 0;
  const n = Math.min(bytes.length, 100_000);
  for (let i = 1; i < n; i++) {
    if (bytes[i] === 0xf0 || bytes[i] === 0xd0) barred += 1;
    if (!TONE_BYTES.has(bytes[i]!)) continue;
    const before = bytes[i - 1]!;
    // "iò" ends an Italian past tense (cominciò) as often as it is a Vietnamese ị.
    if (bytes[i] === 0xf2 && before === 0x69) continue;
    tones += 1;
    if (/[aeiouyâêôăơư]/i.test(CP1258[before] ?? String.fromCharCode(before))) afterVowel += 1;
  }
  // đ is ð in 1252, a letter of none of the languages here: with it one tone mark is enough.
  return tones >= (barred > 0 ? 1 : 3) && afterVowel / tones > 0.8;
}

function decodeSingleByte(bytes: Uint8Array): string {
  const vietnamese = looksVietnamese(bytes);
  const units = new Uint16Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i]!;
    const ch = (vietnamese ? CP1258[b] : undefined) ?? (b >= 0x80 && b < 0xa0 ? CP1252_HIGH[b - 0x80]! : undefined);
    units[i] = ch === undefined ? b : ch.charCodeAt(0);
  }
  return fromUnits(units, bytes.length);
}

/** More than one in fifty of the first characters. */
function many(text: string, is: (code: number) => boolean): boolean {
  let hits = 0;
  const n = Math.min(text.length, 20_000);
  for (let i = 0; i < n; i++) if (is(text.charCodeAt(i))) hits += 1;
  return hits > 1 && hits / n > 0.02;
}
/** Control characters no text has. */
const isControl = (c: number) => (c < 32 && c !== 9 && c !== 10 && c !== 13 && c !== 12) || c === 0x7f || c === 0xffff;

type TextDecoderLike = new (label: string, options?: { fatal?: boolean }) => { decode(bytes: Uint8Array): string };

function decodeEastAsian(bytes: Uint8Array, labels: readonly string[]): string | null {
  const Ctor = (globalThis as { TextDecoder?: TextDecoderLike }).TextDecoder;
  if (typeof Ctor !== "function") return null;
  for (const label of labels) {
    try {
      return new Ctor(label, { fatal: true }).decode(bytes);
    } catch {
      // Not this code page, or the device does not know it.
    }
  }
  return null;
}

/**
 * GB 18030 reads almost any Big5 file without an error, as nonsense. In Big5 two in five second bytes are below 0x80 and
 * common characters start at 0xA4; simplified text in GB has neither, traditional text in GBK has first bytes below 0xA1.
 */
function looksBig5(bytes: Uint8Array): boolean {
  let pairs = 0;
  let low = 0;
  let early = 0;
  const n = Math.min(bytes.length, 100_000);
  for (let i = 0; i + 1 < n; i++) {
    if (bytes[i]! < 0x80) continue;
    pairs += 1;
    if (bytes[i]! < 0xa1) early += 1;
    if (bytes[i + 1]! < 0x80) low += 1;
    i += 1;
  }
  return pairs > 0 && low / pairs > 0.15 && early / pairs < 0.05;
}

/** Old code pages of a script other than Latin, most common first. */
const EAST_ASIAN: Record<string, readonly string[]> = {
  japanese: ["shift_jis", "euc-jp"],
  han: ["gb18030", "big5"],
  hangul: ["euc-kr"],
};

export function decodeText(bytes: Uint8Array, script = "latin", goodPerBad = GOOD_PER_BAD): Decoded {
  let text: string | null = null;
  if (bytes[0] === 0xff && bytes[1] === 0xfe) text = decodeUtf16(bytes, 2, true);
  else if (bytes[0] === 0xfe && bytes[1] === 0xff) text = decodeUtf16(bytes, 2, false);
  else {
    const guess = utf16Guess(bytes);
    if (guess !== null) text = decodeUtf16(bytes, 0, guess === "le");
    else text = decodeUtf8(bytes, bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf ? 3 : 0, goodPerBad);
  }
  if (text === null) {
    const labels = script === "han" && looksBig5(bytes) ? ["big5", "gb18030"] : EAST_ASIAN[script];
    if (labels !== undefined) {
      text = decodeEastAsian(bytes, labels);
      if (text === null) return { ok: false, reason: "encoding" };
    } else text = decodeSingleByte(bytes);
  }
  if (many(text, isControl)) return { ok: false, reason: "binary" };
  if (many(text, (c) => c === 0xfffd)) return { ok: false, reason: "encoding" };
  // NFC joins the tone marks of Windows-1258 with their vowels.
  return { ok: true, text: text.normalize("NFC") };
}

/** The script whose code pages a declared encoding belongs to; the Latin ones are told apart by their bytes. */
const DECLARED: readonly (readonly [RegExp, string])[] = [
  [/^(?:shift|sjis|x-sjis|windows-31j|euc-jp)/, "japanese"],
  [/^(?:gb|big5|x-gbk)/, "han"],
  [/^(?:euc-kr|ks_c|cp949|windows-949)/, "hangul"],
];

/** A page of a book. It should be UTF-8; where it is not, the page itself says what it is. */
export function decodePage(bytes: Uint8Array): Decoded {
  const head = String.fromCharCode(...bytes.subarray(0, 1024));
  const declared = /(?:encoding|charset)\s*=\s*["']?([\w-]+)/i.exec(head)?.[1]?.toLowerCase() ?? "";
  return decodeText(bytes, DECLARED.find(([re]) => re.test(declared))?.[1] ?? "latin", /^(?:utf-?8)?$/.test(declared) ? GOOD_PER_BAD_DECLARED : GOOD_PER_BAD);
}
