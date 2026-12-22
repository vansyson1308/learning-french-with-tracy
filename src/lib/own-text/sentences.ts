/**
 * P5c: paragraphs → sentences, the units the reader shows and the device voice reads. They are stored as they are cut
 * here, so a later change of these rules never moves the notes of a text already imported.
 */
/** Nothing is read aloud or shown as one block beyond this. */
export const MAX_SENTENCE_CHARS = 300;

const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
/** A full stop after these ends no sentence. */
const ABBREVIATION =
  /(?:^|[\s("“«'’])(?:\p{L}|Mr|Mrs|Ms|Dr|Prof|St|Jr|Sr|vs|etc|No|Nr|Sra|Srta|Dra|Ud|Uds|Vd|Sig|Dott|Mme|Mlle|bzw|ca|usw|vgl|Hr|Fr|Str|Tel|z\.\s?B|d\.\s?h|p\.\s?ex|e\.\s?g|i\.\s?e|a\.\s?m|p\.\s?m)\.$/iu;

/** Lines of a plain text file → paragraphs: lines wrapped at a fixed width are joined again. */
export function paragraphsOfText(text: string): string[] {
  const out: string[] = [];
  // Pieces, not one growing string: only its last character is ever looked at, and a file can be one paragraph.
  let open: string[] = [];
  let end = "";
  const flush = () => {
    if (open.length > 0) out.push(open.join(""));
    open = [];
    end = "";
  };
  let lastWidth = 0;
  for (const raw of text.split(/\r\n?|[\n\f\u2028\u2029\u0085]/)) {
    const line = raw.replace(/[\s\u200b\ufeff]+/g, " ").trim();
    if (line === "") {
      flush();
      continue;
    }
    const cjk = CJK.test(end);
    const wrapped = open.length > 0 && lastWidth >= (cjk ? 20 : 50) && !/[.!?…。！？:："”»」』]/.test(end);
    if (!wrapped) flush();
    if (open.length > 0 && !cjk) open.push(" ");
    open.push(line);
    end = line.slice(-1);
    lastWidth = line.length;
  }
  flush();
  return out;
}

function cutLong(sentence: string): string[] {
  const out: string[] = [];
  let rest = sentence;
  while (rest.length > MAX_SENTENCE_CHARS) {
    const head = rest.slice(0, MAX_SENTENCE_CHARS);
    const at = Math.max(...["; ", ", ", "、", "，", "；", ": "].map((mark) => head.lastIndexOf(mark) + mark.length - (head.includes(mark) ? 0 : mark.length + 1)));
    const space = head.lastIndexOf(" ") + 1;
    let cut = at > 80 ? at : space > 80 ? space : MAX_SENTENCE_CHARS;
    // Never inside a surrogate pair.
    if (/[\ud800-\udbff]/.test(rest[cut - 1]!)) cut -= 1;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest !== "") out.push(rest);
  return out;
}

export function sentencesOf(paragraph: string): string[] {
  const out: string[] = [];
  let from = 0;
  for (const m of paragraph.matchAll(/[。！？]{1,8}[」』”’）)]{0,4}|[.!?…]{1,8}["”’»)\]]{0,4}(?=\s)/gu)) {
    const end = m.index + m[0].length;
    const next = paragraph.slice(end, end + 8).trimStart();
    const before = paragraph.slice(Math.max(from, end - 12), end);
    if (/^[.!?…]/.test(m[0])) {
      if (m[0] === "." && ABBREVIATION.test(before)) continue;
      // "der 3. Mai", "Wait... what": a number or a small letter goes on.
      if (m[0] === "." && /(?:^|\s)\d{1,2}\.$/.test(before)) continue;
      if (/^\p{Ll}/u.test(next)) continue;
    } else if (/[」』”’）)]$/.test(m[0]) && /^[とって、。]/.test(next)) continue; // 「…。」と言った。
    const sentence = paragraph.slice(from, end).trim();
    if (sentence !== "") out.push(sentence);
    from = end;
  }
  const rest = paragraph.slice(from).trim();
  if (rest !== "") out.push(rest);
  return out.flatMap(cutLong);
}
