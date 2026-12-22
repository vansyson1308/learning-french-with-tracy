/**
 * Every P0/P1 finding of every review round of pt-vi that was marked fixed or partly fixed, for the fresh reader of the fixes.
 * usage (repo root, after pt-pipeline.sh): bun content/pt/_drafts/review/fixes-all.ts     writes fixes-all.jsonl beside this file
 *
 * One row per finding: the finding, what the author says was done (`how`), and for every item it names `before` (the staged
 * pack in the commit the reviewer read) and `after` (the staged pack now). Only what changed is listed: a list of accepted
 * wordings is given as `removed` (refused now) and `added`. `quoted` holds the wordings the reviewer quoted, graded by the app now
 * (many are pieces or wrong answers the reviewer quoted: "refused" is not in itself a fault).
 * Exercise ids moved between the rounds; `now` is the same exercise today, found by its text inside the same lesson.
 */
import { execFileSync } from "child_process";
import { readFileSync, writeFileSync } from "fs";

import { reviewGrader } from "../../../../scripts/lib/review-answers";

const RV = "content/pt/_drafts/review/";
const STAGED = "content/pt/_drafts/staged/";
/** The commit whose staged pack each round read. */
const READ: [string, string][] = [
  ["a1-s123", "435a466c"], ["a1-s456", "435a466c"], ["a1-assess", "435a466c"], ["l1-teach", "435a466c"], ["l1-lessons", "435a466c"],
  ["a2-answers", "4a92ba30"], ["l2-recheck", "4a92ba30"], ["audit", "9421e5ce"],
];
const MOST = 60;
const rows = (p: string) => readFileSync(p, "utf8").split("\n").filter(Boolean).map((x) => JSON.parse(x));

type Pack = Map<string, any>;
function pack(read: (p: string) => string): Pack {
  const J = (p: string) => JSON.parse(read(STAGED + "content/" + p));
  const m: Pack = new Map();
  const walk = (x: any): void => {
    if (Array.isArray(x)) return x.forEach(walk);
    if (!x || typeof x !== "object") return;
    if (typeof x.id === "string" && !m.has(x.id)) m.set(x.id, x);
    Object.values(x).forEach(walk);
  };
  for (const f of ["courses/pt-vi.json", "pt/assessment/checkpoints.json", "pt/assessment/placement.json", "pt/speech/items.json", "pt/writing/tasks.json", "pt/interaction/scenarios.json", "pt/reception/listening.json", "pt/reception/reading.json", "pt/lexicon/lexemes.json", "pt/pedagogy/concepts.json", "pt/pedagogy/paradigms.json"]) walk(J(f));
  return m;
}
const now = pack((p) => readFileSync(p, "utf8"));
const old = new Map(READ.map(([, c]) => c).filter((c, i, a) => a.indexOf(c) === i).map((c) => [c, pack((p) => execFileSync("git", ["show", `${c}:${p}`], { encoding: "utf8", maxBuffer: 1 << 28 }))]));

const text = (e: any): string => [e.type, e.prompt, e.sentence, e.translation, e.question, e.instruction, e.speechItemId, e.writingTaskId, e.scenarioId, e.clipId, e.readingId, Array.isArray(e.answer) ? e.answer.join(" ") : e.answer].filter(Boolean).join(" ");
const grams = (s: string) => new Set(Array.from({ length: Math.max(0, s.length - 2) }, (_, i) => s.slice(i, i + 3)));
function likeness(a: string, b: string): number {
  const x = grams(a), y = grams(b);
  return (2 * [...x].filter((g) => y.has(g)).length) / (x.size + y.size || 1);
}
/** The same exercise today: the one of the lesson whose text is most like it (its own number wins a tie). */
function today(id: string, before: any): string {
  const lesson = /^(pt-vi:u\w-l\d+)-e\d+$/.exec(id)?.[1];
  if (!lesson || !before) return id;
  const mates = [...now.keys()].filter((k) => k.startsWith(lesson + "-e"));
  const score = (k: string) => likeness(text(before), text(now.get(k))) + (k === id ? 0.001 : 0);
  const best = mates.sort((a, b) => score(b) - score(a))[0];
  return best && score(best) > 0.4 ? best : id;
}
const { grade } = await reviewGrader("pt-vi", STAGED);
const LISTS = new Set(["alternatives", "acceptedVariants", "variants", "acceptedAnswers"]);
/** Every leaf of an item under its path; a list of wordings is one set. */
function flat(x: any, at = "", out: Record<string, any> = {}): Record<string, any> {
  if (Array.isArray(x)) {
    if (LISTS.has(at.split(".").pop()!)) out[at] = x.map((y) => (Array.isArray(y) ? y.join(" ") : String(y)));
    else if (x.every((y) => typeof y !== "object")) out[at] = x.join(" | ");
    else x.forEach((y, i) => flat(y, `${at}[${y?.id ?? i}]`, out));
  } else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) flat(v, at ? `${at}.${k}` : k, out);
  else if (x !== undefined && x !== null) out[at] = String(x);
  return out;
}
function some(list: string[]): any {
  if (list.length <= MOST) return list;
  const step = list.length / MOST;
  return { count: list.length, everyNth: Array.from({ length: MOST }, (_, i) => list[Math.floor(i * step)]) };
}
const HEAD = /^(prompt|answer|sentence|translation|question|instruction|target|audioTarget|instruction\.vi|surface|glosses\.vi|title\.vi|goal\.vi)$/;
const accepted = (id: string, say: string) => { try { return grade(id, say) === "true"; } catch { return false; } };
function change(b: any, a: any) {
  const B = flat(b ?? {}), A = flat(a ?? {});
  const before: Record<string, any> = {}, after: Record<string, any> = {};
  for (const k of new Set([...Object.keys(B), ...Object.keys(A)])) {
    if (/(^|\.)(id|clipId|audioTarget)$/.test(k) && B[k] !== undefined) continue;
    if (Array.isArray(B[k] ?? A[k])) {
      const was: string[] = B[k] ?? [], is: string[] = A[k] ?? [];
      const removed = was.filter((x) => !is.includes(x) && !accepted(a?.id ?? "", x)), added = is.filter((x) => !was.includes(x));
      if (removed.length) before[k + " removed"] = some(removed);
      if (added.length) after[k + " added"] = some(added);
      continue;
    }
    if (k === "guidebook") {
      const was = (B[k] ?? "").split("\n"), is = (A[k] ?? "").split("\n");
      if (B[k] !== A[k]) { before[k] = was.filter((x: string) => !is.includes(x)); after[k] = is.filter((x: string) => !was.includes(x)); }
      continue;
    }
    if (B[k] === A[k] && !HEAD.test(k)) continue;
    if (B[k] !== undefined) before[k] = B[k];
    if (A[k] !== undefined) after[k] = B[k] === A[k] ? "same" : A[k];
  }
  return { before, after };
}
/** Every id a text names, short exercise ids and unit names completed. */
function idsIn(s: string): string[] {
  const out = [
    ...[...s.matchAll(/\bpt\.(?:speak|write|scenario|read|clip|pli|cpi)\.[a-z0-9_]+(?:\.[a-z0-9_]+)?(?:\/l\d)?|\bpt:(?:w|concept|c):[a-z0-9-]+/g)].map((m) => m[0]),
    ...[...s.matchAll(/(?<![\w.])(?:pt-vi:)?(u\w-l\d+-e\d+)\b/g)].map((m) => "pt-vi:" + m[1]),
    ...[...s.matchAll(/\bunit-(\w)\b/g)].map((m) => `unit-${m[1]}`),
  ];
  return [...new Set(out)];
}
const verdict = (ids: string[], say: string): string | undefined => {
  if (/[ăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(say) && !ids.some((i) => /[đơưạ]/.test(String(now.get(i)?.answer ?? "")))) return undefined; // the prompt
  let seen: string | undefined;
  for (const i of ids) {
    const nodes = i.includes("scenario") && !i.includes("/") ? [0, 1, 2, 3].map((n) => `${i}/l${n}`) : [i];
    for (const n of nodes) {
      try {
        const g = grade(n, say);
        if (/^(not an option|cannot be built)/.test(g)) continue;
        if (g === "true" || (n.includes("/") && g !== "no match" && g !== "false")) return "accepted" + (n.includes("/") ? ` (${g})` : "");
        if (!/^pt\.write\./.test(i) && !now.get(i)?.writingTaskId) seen = "refused"; // a piece of a note is no answer to a writing task
      } catch { /* an id without a grader: a word, a card */ }
    }
  }
  return seen;
};
const out: any[] = [];
for (const [file, commit] of READ) {
  const F = rows(`${RV}findings/${file}.jsonl`), P = old.get(commit)!;
  for (const d of rows(`${RV}decisions/${file}.jsonl`)) {
    const x = F[d.finding - 1];
    if (!["P0", "P1"].includes(x.severity) || d.decision === "rejected") continue;
    const named = [...new Set([...idsIn(x.id), ...(x.alsoAffects ?? []).flatMap(idsIn)])];
    if (!named.length) named.push(...idsIn(x.problem + " " + (x.fix ?? x.suggestion)).slice(0, 6));
    const items = named.flatMap((id) => {
      const key = (p: Pack) => (p.has(id) ? id : id.split("/")[0]!);
      const b = P.get(key(P)), n = today(id, b), a = now.get(n) ?? now.get(n.split("/")[0]!);
      const refs = [a?.speechItemId, a?.writingTaskId, a?.scenarioId].filter(Boolean);
      return [{ id, ...(n !== id ? { now: n } : {}), ...change(b, a) }, ...refs.map((r: string) => ({ id: r, ...change(P.get(r), now.get(r)) }))];
    });
    const ids = items.map((i: any) => i.now ?? i.id);
    const said = [...new Set([...(x.quote ? [x.quote] : []), ...[...`${x.problem} ${x.fix ?? x.suggestion}`.matchAll(/(?<![\p{L}])['"“]([^'"”]{2,}?)['"”](?!\p{L})/gu)].map((m) => m[1]!.trim())])];
    const quoted = Object.fromEntries(said.map((q) => [q, verdict(ids, q)]).filter(([, v]) => v));
    out.push({ file, finding: d.finding, id: x.id, severity: x.severity, decision: d.decision, problem: x.problem, asked: x.fix ?? x.suggestion, how: d.how, items, ...(Object.keys(quoted).length ? { quoted } : {}) });
  }
}
writeFileSync(`${RV}fixes-all.jsonl`, out.map((r) => JSON.stringify(r)).join("\n") + "\n");
console.log(out.length, "fixes,", out.filter((r) => !r.items.length).length, "without an item id,", out.filter((r) => r.items.length && r.items.every((i: any) => !Object.keys(i.after).some((k) => i.after[k] !== "same") && !Object.keys(i.before).some((k) => k.endsWith("removed")))).map((r) => `${r.file}#${r.finding}`).join(" "), "unchanged");
