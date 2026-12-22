/**
 * P5c: the spoken lines of a subtitle file (.srt, .vtt): no numbers, times, styling or sound notes. A line cut over
 * two cues is joined when the next one plainly goes on (no closing mark, then a small letter).
 */
import { decodeEntities } from "./markup";

const TIMING = /^\s*(?:\d{1,3}:)?\d{1,2}:\d{2}[.,]\d{1,3}\s*-->\s*(?:\d{1,3}:)?\d{1,2}:\d{2}[.,]\d{1,3}/;
export const looksLikeSubtitles = (text: string) => /^\s*WEBVTT/.test(text) || text.slice(0, 5000).split(/\r\n?|\n/).some((l) => TIMING.test(l));

/** "[music]", "(door closes)", "♪ la la ♪", "（笑）" alone on a cue. */
const SOUND_ONLY = /^[\s♪♫#*-]*(?:(?:\[[^\]]*\]|\([^)]*\)|（[^）]*）|【[^】]*】)[\s♪♫#*.-]*)+$/;
const CLOSES = /[.!?…。！？♪"”»」』)]/;
const NO_SPACE_AFTER = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
/** A caption line longer than this is no caption; its styling is not looked for. */
const MAX_STYLED_CHARS = 2000;

function clean(line: string): string {
  const plain = line.length > MAX_STYLED_CHARS ? line : line.replace(/\{\\[^{}]{0,200}\}/g, "").replace(/<\/?[^<>]{0,80}>/g, "");
  return decodeEntities(plain)
    .replace(/[♪♫]/g, "")
    .replace(/[\s\u200b-\u200f\ufeff]+/g, " ")
    .trim();
}

/** Words of a line that a live caption still writes: "hola a" → "hola a todos". */
const growsFrom = (line: string, before: string) => line.length > before.length && before.includes(" ") && line.startsWith(`${before} `);

/** Text put together from pieces; only its last character is read, so a long file stays quick. */
class Joined {
  private readonly pieces: string[] = [];
  last = "";
  get end(): string {
    return this.last.slice(-1);
  }
  add(line: string, space: boolean): void {
    if (this.pieces.length > 0 && space) this.pieces.push(" ");
    this.pieces.push(line);
    this.last = line;
  }
  toString(): string {
    return this.pieces.join("");
  }
}

export function subtitleLines(text: string): string[] {
  const lines = text.replace(/^\ufeff/, "").split(/\r\n?|\n/);
  const cues: { text: string; dash: boolean }[][] = [];
  let cue: string[] | null = null;
  const close = () => {
    if (cue !== null)
      cues.push(
        cue.flatMap((raw) => {
          const line = clean(raw);
          if (line === "" || (line.length <= MAX_STYLED_CHARS && SOUND_ONLY.test(line))) return [];
          // Two speakers in one cue each start with a dash.
          const dash = /^[-–—]\s*(?=\S)/.exec(line);
          return [{ text: dash === null ? line : line.slice(dash[0].length), dash: dash !== null }];
        })
      );
    cue = null;
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (TIMING.test(line)) {
      // A file without blank lines: the number above this time belongs to the next cue.
      if (cue !== null && /^\s*\d+\s*$/.test(cue[cue.length - 1] ?? "")) cue.pop();
      close();
      cue = [];
    } else if (line.trim() === "" && !(line !== "" && cue?.length === 0)) close();
    else if (cue !== null) cue.push(line);
  }
  close();

  const out: Joined[] = [];
  let shown: { text: string; dash: boolean }[] = [];
  for (const cueLines of cues) {
    if (cueLines.length === 0) continue;
    // Rolling captions show the lines of the cue before again, on top of the new one.
    let again = Math.min(shown.length, cueLines.length, 8);
    while (again > 0 && !cueLines.slice(0, again).every((l, i) => l.text === shown[shown.length - again + i]!.text)) again -= 1;
    const fresh = cueLines.slice(again);
    const before = shown[shown.length - 1];
    shown = cueLines;
    fresh.forEach((line, i) => {
      const last = out[out.length - 1];
      if (last !== undefined && i === 0 && again === 0 && before !== undefined && last.last === before.text && growsFrom(line.text, before.text)) {
        last.add(line.text.slice(before.text.length).trim(), true);
        last.last = line.text;
        return;
      }
      const sameCue = i > 0 && !line.dash;
      // A sentence cut over two cues goes on with a small letter.
      const goesOn = last !== undefined && !line.dash && !CLOSES.test(last.end) && /^\p{Ll}/u.test(line.text);
      if (last !== undefined && (sameCue || goesOn)) last.add(line.text, !NO_SPACE_AFTER.test(last.end));
      else {
        const next = new Joined();
        next.add(line.text, false);
        out.push(next);
      }
    });
  }
  return out.map(String);
}
