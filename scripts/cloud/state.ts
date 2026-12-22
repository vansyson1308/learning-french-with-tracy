/**
 * plan/harness/STATE.json — the one small file that says where the long run is.
 * STATUS.md stays the history for the owner; this is what a fresh context reads first.
 *
 *   bun scripts/cloud/state.ts brief             short resume brief (SessionStart hook)
 *   bun scripts/cloud/state.ts check             validate
 *   bun scripts/cloud/state.ts done <id>         mark a milestone done and start the next open one
 *   bun scripts/cloud/state.ts block <id> <why>  park a milestone (owner-only or external cause)
 */
import { existsSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";

const ROOT = join(import.meta.dir, "..", "..");
const FILE = join(ROOT, "plan/harness/STATE.json");

export type Milestone = {
  id: string;
  title: string;
  prompt: string;
  status: "todo" | "in_progress" | "blocked" | "done";
  after?: string[];
  why?: string;
};
export type State = {
  version: 1;
  goal: string;
  updated: string;
  current: { id: string; branch: string; next: string[] };
  queue: Milestone[];
  research: { file: string; pending: string[] };
};

const STATUSES = ["todo", "in_progress", "blocked", "done"];

export function problems(s: State, exists: (rel: string) => boolean = (rel) => existsSync(join(ROOT, rel))): string[] {
  const out: string[] = [];
  const ids = s.queue.map((m) => m.id);
  if (new Set(ids).size !== ids.length) out.push("duplicate milestone id");
  for (const m of s.queue) {
    if (!STATUSES.includes(m.status)) out.push(`${m.id}: unknown status ${m.status}`);
    if (!exists(m.prompt)) out.push(`${m.id}: prompt ${m.prompt} does not exist`);
    if (m.status === "blocked" && !m.why) out.push(`${m.id}: blocked without a reason`);
    for (const dep of m.after ?? []) {
      if (!ids.includes(dep)) out.push(`${m.id}: unknown dependency ${dep}`);
    }
  }
  const open = s.queue.some((m) => m.status !== "done");
  if (open) {
    const cur = s.queue.find((m) => m.id === s.current.id);
    if (!cur) out.push(`current ${s.current.id} is not in the queue`);
    else if (cur.status === "done") out.push(`current ${cur.id} is already done`);
    if (s.current.next.length === 0) out.push("current.next is empty: name the exact next step");
  }
  if (!exists(s.research.file)) out.push(`research file ${s.research.file} does not exist`);
  return out;
}

/** First open milestone whose dependencies are done; the queue order is the priority order. */
export function nextOpen(s: State): Milestone | undefined {
  const done = new Set(s.queue.filter((m) => m.status === "done").map((m) => m.id));
  return s.queue.find((m) => (m.status === "todo" || m.status === "in_progress") && (m.after ?? []).every((d) => done.has(d)));
}

export function finish(s: State, id: string, today: string): State {
  if (!s.queue.some((m) => m.id === id)) throw new Error(`unknown milestone ${id}`);
  return advance({ ...s, updated: today, queue: s.queue.map((m) => (m.id === id ? { ...m, status: "done" } : m)) });
}

export function block(s: State, id: string, why: string, today: string): State {
  if (!s.queue.some((m) => m.id === id)) throw new Error(`unknown milestone ${id}`);
  if (!why) throw new Error("a blocked milestone needs a reason");
  return advance({ ...s, updated: today, queue: s.queue.map((m) => (m.id === id ? { ...m, status: "blocked", why } : m)) });
}

function advance(s: State): State {
  const cur = s.queue.find((m) => m.id === s.current.id);
  if (cur && cur.status === "in_progress") return s;
  const next = nextOpen(s);
  if (!next) return s;
  return {
    ...s,
    queue: s.queue.map((m) => (m.id === next.id ? { ...m, status: "in_progress" } : m)),
    current: { id: next.id, branch: "", next: [`Read ${next.prompt}, choose a branch name, write the first steps here`] },
  };
}

export function brief(s: State): string {
  const count = (st: Milestone["status"]) => s.queue.filter((m) => m.status === st).length;
  const cur = s.queue.find((m) => m.id === s.current.id);
  return [
    `milestone: ${s.current.id} — ${cur?.title ?? "?"} (branch ${s.current.branch || "not created yet"}); ${count("done")} done, ${count("todo")} to do, ${count("blocked")} blocked`,
    ...s.current.next.map((n, i) => `  ${i + 1}. ${n}`),
    ...s.queue.filter((m) => m.status === "blocked").map((m) => `  blocked ${m.id}: ${m.why}`),
    ...(s.research.pending.length ? [`research waiting in ${s.research.file}: ${s.research.pending.join(", ")}`] : []),
  ].join("\n");
}

if (import.meta.main) {
  const state = JSON.parse(readFileSync(FILE, "utf8")) as State;
  const [cmd, id, ...rest] = process.argv.slice(2);
  const today = new Date().toISOString().slice(0, 10);
  const save = (s: State) => writeFileSync(FILE, JSON.stringify(s, null, 2) + "\n");
  if (cmd === "brief") console.log(brief(state));
  else if (cmd === "check") {
    const found = problems(state);
    found.forEach((p) => console.error(p));
    process.exit(found.length ? 1 : 0);
  } else if (cmd === "done" && id) {
    const s = finish(state, id, today);
    save(s);
    console.log(brief(s));
  } else if (cmd === "block" && id) {
    const s = block(state, id, rest.join(" "), today);
    save(s);
    console.log(brief(s));
  } else {
    console.error("usage: state.ts brief | check | done <id> | block <id> <why>");
    process.exit(2);
  }
}
