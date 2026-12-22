#!/usr/bin/env bun
/**
 * What the app says to an answer (D-10 answer review), with the app's own graders:
 *   bun scripts/grade-answers.ts <courseId> <id> "<answer>" ["<answer>" ...]
 *   bun scripts/grade-answers.ts <courseId> --file cases.jsonl     lines {"id": "...", "answers": ["...", ...]}
 *   bun scripts/grade-answers.ts <courseId> --show <id>            the item as the app sees it
 * Ids and answer notation: scripts/lib/review-answers.ts.
 */
import { readFileSync } from "fs";

import { reviewGrader } from "./lib/review-answers";

const [courseId, ...args] = process.argv.slice(2);
if (!courseId || args.length < 2) throw new Error("usage: bun scripts/grade-answers.ts <courseId> <id> \"<answer>\" … | --file cases.jsonl | --show <id>");
const { show, grade } = await reviewGrader(courseId);
if (args[0] === "--show") console.log(JSON.stringify(show(args[1]), null, 1));
else if (args[0] === "--file") {
  for (const line of readFileSync(args[1], "utf8").split("\n").filter(Boolean)) {
    const { id, answers } = JSON.parse(line) as { id: string; answers: string[] };
    for (const a of answers) console.log(`${id}\t${a}\t${grade(id, a)}`);
  }
} else for (const a of args.slice(1)) console.log(`${a}\t${grade(args[0], a)}`);
