/**
 * P5c: bytes of a text file → text. UTF-8 and UTF-16 (with or without a mark), else the Windows code page the bytes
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

/** Strict UTF-8, or null at the first malformed byte (overlong forms and surrogates count as malformed). */
export function decodeUtf8(bytes: Uint8Array, from = 0): string | null {
  const units = new Uint16Array(bytes.length - from);
  let n = 0;
  for (let i = from; i < bytes.length; ) {
    const b = bytes[i]!;
    if (b < 0x80) {
      units[n++] = b;
      i += 1;
      continue;
    }
    const size = b >= 0xf0 && b < 0xf5 ? 4 : b >= 0xe0 && b < 0xf0 ? 3 : b >= 0xc2 && b < 0xe0 ? 2 : 0;
    if (size === 0 || i + size > bytes.length) return null;
    let cp = b & (0xff >> (size + 1));
    for (let k = 1; k < size; k++) {
      const c = bytes[i + k]!;
      if ((c & 0xc0) !== 0x80) return null;
      cp = (cp << 6) | (c & 0x3f);
    }
    if ((size === 3 && (cp < 0x800 || (cp >= 0xd800 && cp < 0xe000))) || (size === 4 && (cp < 0x10000 || cp > 0x10ffff))) return null;
    if (cp >= 0x10000) {
      units[n++] = 0xd800 + ((cp - 0x10000) >> 10);
      units[n++] = 0xdc00 + ((cp - 0x10000) & 0x3ff);
    } else units[n++] = cp;
    i += size;
  }
  return fromUnits(units, n);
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
  const n = Math.min(bytes.length, 100_000);
  for (let i = 1; i < n; i++) {
    if (!TONE_BYTES.has(bytes[i]!)) continue;
    tones += 1;
    const before = bytes[i - 1]!;
    if (/[aeiouyâêôăơư]/i.test(CP1258[before] ?? String.fromCharCode(before))) afterVowel += 1;
  }
  return tones >= 3 && afterVowel / tones > 0.8;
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

/** Share of control characters no text has. */
function isBinary(text: string): boolean {
  let bad = 0;
  const n = Math.min(text.length, 20_000);
  for (let i = 0; i < n; i++) {
    const c = text.charCodeAt(i);
    if ((c < 32 && c !== 9 && c !== 10 && c !== 13 && c !== 12) || c === 0x7f || c === 0xfffd || c === 0xffff) bad += 1;
  }
  return n > 0 && bad / n > 0.02;
}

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

/** Old code pages of a script other than Latin, most common first. */
const EAST_ASIAN: Record<string, readonly string[]> = {
  japanese: ["shift_jis", "euc-jp"],
  han: ["gb18030", "big5"],
  hangul: ["euc-kr"],
};

export function decodeText(bytes: Uint8Array, script = "latin"): Decoded {
  let text: string | null = null;
  if (bytes[0] === 0xff && bytes[1] === 0xfe) text = decodeUtf16(bytes, 2, true);
  else if (bytes[0] === 0xfe && bytes[1] === 0xff) text = decodeUtf16(bytes, 2, false);
  else {
    const guess = utf16Guess(bytes);
    if (guess !== null) text = decodeUtf16(bytes, 0, guess === "le");
    else text = decodeUtf8(bytes, bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf ? 3 : 0);
  }
  if (text === null) {
    const labels = EAST_ASIAN[script];
    if (labels !== undefined) {
      text = decodeEastAsian(bytes, labels);
      if (text === null) return { ok: false, reason: "encoding" };
    } else text = decodeSingleByte(bytes);
  }
  if (isBinary(text)) return { ok: false, reason: "binary" };
  // NFC joins the tone marks of Windows-1258 with their vowels.
  return { ok: true, text: text.normalize("NFC") };
}
