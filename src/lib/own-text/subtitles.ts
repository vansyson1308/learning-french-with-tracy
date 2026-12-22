/**
 * P5c: the spoken lines of a subtitle file (.srt, .vtt): no numbers, times, styling or sound notes. A line cut over
 * two cues is joined when the next one plainly goes on (no closing mark, then a small letter).
 */
import { decodeEntities } from "./markup";

const TIMING = /^\s*(?:\d{1,3}:)?\d{1,2}:\d{2}[.,]\d{1,3}\s*-->\s*(?:\d{1,3}:)?\d{1,2}:\d{2}[.,]\d{1,3}/;
export const looksLikeSubtitles = (text: string) => /^\s*WEBVTT/.test(text) || text.slice(0, 5000).split(/\r\n?|\n/).some((l) => TIMING.test(l));

/** "[music]", "(door closes)", "♪ la la ♪", "（笑）" alone on a cue. */
const SOUND_ONLY = /^[\s♪♫#*-]*(?:(?:\[[^\]]*\]|\([^)]*\)|（[^）]*）|【[^】]*】)[\s♪♫#*.-]*)+$/;
const CLOSES = /[.!?…。！？♪"”»」』)]$/;

function clean(line: string): string {
  return decodeEntities(line.replace(/\{\\[^}]*\}/g, "").replace(/<\/?[^<>]{0,80}>/g, ""))
    .replace(/[♪♫]/g, "")
    .replace(/[\s\u200b-\u200f\ufeff]+/g, " ")
    .trim();
}

export function subtitleLines(text: string): string[] {
  const lines = text.replace(/^\ufeff/, "").split(/\r\n?|\n/);
  const cues: string[] = [];
  let cue: string[] | null = null;
  const close = () => {
    if (cue !== null) {
      // Two speakers in one cue each start with a dash.
      const spoken: string[] = [];
      for (const raw of cue) {
        const line = clean(raw);
        if (line === "" || SOUND_ONLY.test(line)) continue;
        const dash = /^[-–—]\s*(?=\S)/.exec(line);
        if (dash !== null || spoken.length === 0) spoken.push(dash === null ? line : line.slice(dash[0].length));
        else spoken[spoken.length - 1] += (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]$/u.test(spoken[spoken.length - 1]!) ? "" : " ") + line;
      }
      cues.push(...spoken);
    }
    cue = null;
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (TIMING.test(line)) {
      // A file without blank lines: the number above this time belongs to the next cue.
      if (cue !== null && /^\s*\d+\s*$/.test(cue[cue.length - 1] ?? "")) cue.pop();
      close();
      cue = [];
    } else if (line.trim() === "") close();
    else if (cue !== null) cue.push(line);
  }
  close();
  const out: string[] = [];
  for (const line of cues) {
    const last = out[out.length - 1];
    if (last === line) continue; // rolling captions repeat a line
    if (last !== undefined && !CLOSES.test(last) && /^\p{Ll}/u.test(line)) out[out.length - 1] = `${last} ${line}`;
    else out.push(line);
  }
  return out;
}
