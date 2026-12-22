/**
 * P5c: a small reader for the zip container of an EPUB book (stored and deflated entries), so that no library is
 * needed for it. The file is untrusted: sizes in it are never believed. Output stops at a limit however small the
 * input is, and a damaged or oversized entry throws a ZipError the import turns into a message.
 */
export class ZipError extends Error {
  constructor(readonly reason: "damaged" | "encrypted" | "tooLarge") {
    super(`zip: ${reason}`);
  }
}

export type ZipEntry = { name: string; method: number; compressedSize: number; size: number; crc: number; offset: number; encrypted: boolean };

const MAX_ENTRIES = 10_000;
/** Deflate cannot shrink text more than about a thousand times; books stay far below this. */
const MAX_RATIO = 200;

const LENGTH_BASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LENGTH_EXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DIST_BASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const DIST_EXTRA = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const CODE_LENGTH_ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

type Huffman = { counts: Uint16Array; symbols: Uint16Array };

function huffman(lengths: ArrayLike<number>): Huffman {
  const counts = new Uint16Array(16);
  for (let i = 0; i < lengths.length; i++) counts[lengths[i]!]! += 1;
  counts[0] = 0;
  const offsets = new Uint16Array(16);
  let left = 1;
  for (let len = 1; len < 16; len++) {
    left = (left << 1) - counts[len]!;
    if (left < 0) throw new ZipError("damaged");
    offsets[len] = offsets[len - 1]! + counts[len - 1]!;
  }
  const symbols = new Uint16Array(lengths.length);
  for (let i = 0; i < lengths.length; i++) if (lengths[i] !== 0) symbols[offsets[lengths[i]!]!++] = i;
  return { counts, symbols };
}

let fixed: { literals: Huffman; distances: Huffman } | null = null;
function fixedTables() {
  if (fixed === null) {
    const lengths = new Uint8Array(288).fill(8, 0, 144).fill(9, 144, 256).fill(7, 256, 280).fill(8, 280);
    fixed = { literals: huffman(lengths), distances: huffman(new Uint8Array(30).fill(5)) };
  }
  return fixed;
}

/** RFC 1951. Throws once the output would pass `limit` bytes. */
export function inflate(input: Uint8Array, limit: number, sizeHint = 0): Uint8Array {
  let out = new Uint8Array(Math.max(1024, Math.min(limit, sizeHint || input.length * 3)));
  let n = 0;
  let at = 0;
  let hold = 0;
  let held = 0;
  const room = (more: number) => {
    if (n + more > limit) throw new ZipError("tooLarge");
    if (n + more <= out.length) return;
    const bigger = new Uint8Array(Math.min(limit, Math.max(out.length * 2, n + more)));
    bigger.set(out.subarray(0, n));
    out = bigger;
  };
  const bits = (count: number): number => {
    while (held < count) {
      if (at >= input.length) throw new ZipError("damaged");
      hold |= input[at++]! << held;
      held += 8;
    }
    const value = hold & ((1 << count) - 1);
    hold >>>= count;
    held -= count;
    return value;
  };
  const symbol = (table: Huffman): number => {
    let code = 0;
    let first = 0;
    let index = 0;
    for (let len = 1; len < 16; len++) {
      code |= bits(1);
      const count = table.counts[len]!;
      if (code - count < first) return table.symbols[index + (code - first)]!;
      index += count;
      first = (first + count) << 1;
      code <<= 1;
    }
    throw new ZipError("damaged");
  };
  let last = false;
  while (!last) {
    last = bits(1) === 1;
    const type = bits(2);
    if (type === 0) {
      hold = 0;
      held = 0;
      if (at + 4 > input.length) throw new ZipError("damaged");
      const length = input[at]! | (input[at + 1]! << 8);
      if (((input[at + 2]! | (input[at + 3]! << 8)) ^ 0xffff) !== length || at + 4 + length > input.length) throw new ZipError("damaged");
      room(length);
      out.set(input.subarray(at + 4, at + 4 + length), n);
      n += length;
      at += 4 + length;
      continue;
    }
    if (type === 3) throw new ZipError("damaged");
    let { literals, distances } = fixedTables();
    if (type === 2) {
      const literalCount = bits(5) + 257;
      const distanceCount = bits(5) + 1;
      const codeCount = bits(4) + 4;
      const lengths = new Uint8Array(320);
      for (let i = 0; i < codeCount; i++) lengths[CODE_LENGTH_ORDER[i]!] = bits(3);
      const codes = huffman(lengths.subarray(0, 19));
      const all = new Uint8Array(literalCount + distanceCount);
      for (let i = 0; i < all.length; ) {
        const s = symbol(codes);
        if (s < 16) {
          all[i++] = s;
          continue;
        }
        if (s === 16 && i === 0) throw new ZipError("damaged");
        const value = s === 16 ? all[i - 1]! : 0;
        const repeat = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7);
        if (i + repeat > all.length) throw new ZipError("damaged");
        all.fill(value, i, i + repeat);
        i += repeat;
      }
      literals = huffman(all.subarray(0, literalCount));
      distances = huffman(all.subarray(literalCount));
    }
    for (;;) {
      const s = symbol(literals);
      if (s < 256) {
        room(1);
        out[n++] = s;
        continue;
      }
      if (s === 256) break;
      if (s > 285) throw new ZipError("damaged");
      const length = LENGTH_BASE[s - 257]! + bits(LENGTH_EXTRA[s - 257]!);
      const d = symbol(distances);
      if (d > 29) throw new ZipError("damaged");
      const distance = DIST_BASE[d]! + bits(DIST_EXTRA[d]!);
      if (distance > n) throw new ZipError("damaged");
      room(length);
      for (let i = 0; i < length; i++, n++) out[n] = out[n - distance]!;
    }
  }
  return out.subarray(0, n);
}

let crcTable: Uint32Array | null = null;
export function crc32(bytes: Uint8Array): number {
  if (crcTable === null) {
    crcTable = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
      crcTable[i] = c >>> 0;
    }
  }
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const u16 = (b: Uint8Array, i: number) => b[i]! | (b[i + 1]! << 8);
const u32 = (b: Uint8Array, i: number) => (b[i]! | (b[i + 1]! << 8) | (b[i + 2]! << 16) | (b[i + 3]! << 24)) >>> 0;

export const isZip = (bytes: Uint8Array) => bytes.length > 22 && u32(bytes, 0) === 0x04034b50;

/** The entries of the central directory, by name. The last of two entries with one name counts. */
export function zipEntries(bytes: Uint8Array): Map<string, ZipEntry> {
  let end = -1;
  for (let i = bytes.length - 22; i >= 0 && i >= bytes.length - 22 - 65_535; i--) {
    if (u32(bytes, i) === 0x06054b50) {
      end = i;
      break;
    }
  }
  if (end < 0) throw new ZipError("damaged");
  const count = u16(bytes, end + 10);
  let at = u32(bytes, end + 16);
  if (count > MAX_ENTRIES) throw new ZipError("tooLarge");
  const out = new Map<string, ZipEntry>();
  for (let i = 0; i < count; i++) {
    if (at + 46 > bytes.length || u32(bytes, at) !== 0x02014b50) throw new ZipError("damaged");
    const nameLength = u16(bytes, at + 28);
    const nameBytes = bytes.subarray(at + 46, at + 46 + nameLength);
    let name = "";
    for (const b of nameBytes) name += String.fromCharCode(b);
    try {
      name = decodeURIComponent(escapeBytes(nameBytes));
    } catch {
      // Not UTF-8: the bytes as they are.
    }
    out.set(name, {
      name,
      method: u16(bytes, at + 10),
      crc: u32(bytes, at + 16),
      compressedSize: u32(bytes, at + 20),
      size: u32(bytes, at + 24),
      offset: u32(bytes, at + 42),
      encrypted: (u16(bytes, at + 8) & 1) === 1,
    });
    at += 46 + nameLength + u16(bytes, at + 30) + u16(bytes, at + 32);
  }
  return out;
}

const escapeBytes = (bytes: Uint8Array) => [...bytes].map((b) => `%${b.toString(16).padStart(2, "0")}`).join("");

/** The content of one entry, at most `limit` bytes of it. */
export function readZipEntry(bytes: Uint8Array, entry: ZipEntry, limit: number): Uint8Array {
  if (entry.encrypted) throw new ZipError("encrypted");
  if (entry.offset + 30 > bytes.length || u32(bytes, entry.offset) !== 0x04034b50) throw new ZipError("damaged");
  const start = entry.offset + 30 + u16(bytes, entry.offset + 26) + u16(bytes, entry.offset + 28);
  const data = bytes.subarray(start, start + entry.compressedSize);
  if (data.length !== entry.compressedSize) throw new ZipError("damaged");
  let content: Uint8Array;
  if (entry.method === 0) {
    if (data.length > limit) throw new ZipError("tooLarge");
    content = data;
  } else if (entry.method === 8) {
    if (entry.size > limit) throw new ZipError("tooLarge");
    content = inflate(data, Math.min(limit, Math.max(64 * 1024, data.length * MAX_RATIO)), entry.size);
  } else throw new ZipError("damaged");
  if (crc32(content) !== entry.crc) throw new ZipError("damaged");
  return content;
}
