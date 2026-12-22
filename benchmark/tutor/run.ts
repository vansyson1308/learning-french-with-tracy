/**
 * Runs the prompts of prompts.json against one provider with the app's own request, answer reader and checks
 * (src/lib/tutor), one after the other, each once. It costs money on the account the key belongs to.
 *
 *   bun --preload ./src/lib/__tests__/setup.ts benchmark/tutor/run.ts --dry
 *   TUTOR_KEY=... TUTOR_VENDOR=anthropic bun --preload ./src/lib/__tests__/setup.ts benchmark/tutor/run.ts
 *
 * TUTOR_VENDOR: openai | gemini | anthropic. TUTOR_MODEL and TUTOR_BASE_URL (openai only): default as in the app.
 * The key is read from the environment, is sent to the provider and is written nowhere. The result goes to
 * benchmark/tutor/results/<vendor>-<model>.json; score it with RUBRIC.md. --dry prints the first requests and sends none.
 */
import { mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";

import { courseProfile } from "../../src/lib/course-profile";
import { evaluateWrittenAnswer } from "../../src/lib/grading";
import { grammarFor } from "../../src/lib/grammar/content";
import type { ExplainTask, HintsTask, TutorTask } from "../../src/lib/tutor/provider";
import { readSetup, RemoteByoKeyProvider, VENDORS, type Transport, type Vendor } from "../../src/lib/tutor/remote";
import { promptFor } from "../../src/lib/tutor/tasks";
import { writingTaskFor } from "../../src/lib/writing/content";

type ExplainItem = { id: string; course: string; rule: string; example: number };
type HintsItem = { id: string; course: string; task: string; text: string; about: string; clean?: true };
export type Prompts = { explain: ExplainItem[]; hints: HintsItem[] };

const DIR = import.meta.dir;
export const prompts = JSON.parse(readFileSync(path.join(DIR, "prompts.json"), "utf8")) as Prompts;

function explainTask(item: ExplainItem): ExplainTask {
  const rule = grammarFor(item.course)!.byId.get(item.rule)!;
  const example = rule.examples[item.example]!;
  return {
    kind: "explain", courseId: item.course, ruleId: rule.id, targetLanguage: courseProfile(item.course).targetLanguage, explainIn: "Vietnamese",
    rule: { title: rule.title, text: rule.explain }, meaning: example.native, wrong: example.wrong, right: [example.right, ...(example.accept ?? [])],
  };
}

function hintsTask(item: HintsItem): HintsTask {
  const task = writingTaskFor(item.course, item.task)!;
  const exercise = { type: "guidedWriting", id: item.id, writingTaskId: task.id, writingMode: task.mode, instruction: task.instruction, rubric: task.rubric, modelAnswers: task.modelAnswers } as const;
  const checked = evaluateWrittenAnswer(exercise, { written: true, kind: "text", text: item.text }, item.course)!;
  return {
    kind: "hints", targetLanguage: courseProfile(item.course).targetLanguage, explainIn: "Vietnamese",
    instruction: task.instruction, missing: checked.missingSlots.map((s) => s.description), text: item.text,
  };
}

export const tasks = (): { id: string; task: TutorTask }[] => [
  ...prompts.explain.map((item) => ({ id: item.id, task: explainTask(item) })),
  ...prompts.hints.map((item) => ({ id: item.id, task: hintsTask(item) })),
];

const send: Transport = async ({ url, headers, body }, signal) => {
  const response = await fetch(url, { method: "POST", headers, body, signal, redirect: "error" });
  return { status: response.status, body: response.ok ? await response.text() : "" };
};

if (import.meta.main) {
  const all = tasks();
  if (process.argv.includes("--dry")) {
    for (const { id, task } of [all[0]!, all[all.length - 1]!]) console.log(id, "\n", promptFor(task).system, "\n", promptFor(task).user, "\n");
    console.log(`${all.length} prompts, ${all.reduce((n, { task }) => n + promptFor(task).system.length + promptFor(task).user.length, 0)} characters; nothing was sent`);
    process.exit(0);
  }
  const vendor = (process.env.TUTOR_VENDOR ?? "") as Vendor;
  const key = process.env.TUTOR_KEY;
  if (!key || !Object.keys(VENDORS).includes(vendor)) {
    console.error("set TUTOR_KEY and TUTOR_VENDOR (openai, gemini or anthropic); --dry sends nothing");
    process.exit(2);
  }
  const setup = readSetup({ vendor, key, baseUrl: process.env.TUTOR_BASE_URL ?? VENDORS[vendor].baseUrl, model: process.env.TUTOR_MODEL ?? VENDORS[vendor].model });
  if (typeof setup === "string") {
    console.error(`the ${setup} cannot be used`);
    process.exit(2);
  }
  const provider = new RemoteByoKeyProvider(setup.config, async () => setup.key, send, 60_000);
  const items: { id: string; ms: number; outcome: unknown }[] = [];
  for (const { id, task } of all) {
    const start = Date.now();
    const outcome = await provider.ask(task);
    items.push({ id, ms: Date.now() - start, outcome });
    console.log(id, outcome.ok ? "shown" : `not shown: ${outcome.reason}`);
    // A key or a model that is refused is refused every time.
    if (!outcome.ok && (outcome.reason === "refusedKey" || outcome.reason === "badModel") && items.length === 1) process.exit(1);
  }
  mkdirSync(path.join(DIR, "results"), { recursive: true });
  const file = path.join(DIR, "results", `${vendor}-${setup.config.model.replace(/[^\w.-]/g, "_")}.json`);
  writeFileSync(file, `${JSON.stringify({ vendor, model: setup.config.model, date: new Date().toISOString().slice(0, 10), items }, null, 1)}\n`);
  console.log(`${items.filter((i) => (i.outcome as { ok: boolean }).ok).length} of ${items.length} shown; wrote ${file}`);
}
