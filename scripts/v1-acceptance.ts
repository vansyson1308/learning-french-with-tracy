/**
 * The measured half of release/V1_ACCEPTANCE.md (definition: plan/prompts/00-MASTER-PROMPT-v2.md, "v1.0 perfect build").
 *   bun scripts/v1-acceptance.ts                  print the tables
 *   bun scripts/v1-acceptance.ts --write          put them between the markers of release/V1_ACCEPTANCE.md
 *   bun scripts/v1-acceptance.ts --check          exit 1 while a measured condition fails
 *   --apk <file>  --dist <dir>                    also weigh a phone APK / a web export
 * What a machine cannot see (stores, devices, the owner's acceptance) is written by hand below the tables.
 */
import { existsSync, readFileSync, statSync, writeFileSync } from "fs";

import { ALL_COURSE_BUNDLES } from "../src/content/course-bundles";
import { registerCourseBundle } from "../src/lib/course-bundle";
import { dailyWordEntries } from "../src/lib/learning/daily-words";
import { examTracksFor } from "../src/lib/exam/content";
import { entrySize, WEB_ENTRY_BUDGET_BYTES } from "./check-web-entry";
import { courseIsBeta, courseReviewIsAi, safeResolve } from "./lib/pipeline";

export const V1_COURSES = ["fr-vi", "es-vi", "de-vi", "it-vi", "pt-vi", "ja-vi", "zh-vi", "ko-vi", "en-vi"] as const;
export const APK_BUDGET_BYTES = 150_000_000;
const MARK = ["<!-- measured:start -->", "<!-- measured:end -->"] as const;

const json = <T>(rel: string): T | null => (existsSync(safeResolve(rel)) ? (JSON.parse(readFileSync(safeResolve(rel), "utf8")) as T) : null);
const reportDir = (target: string) => (target === "fr" ? "content/reports" : `content/reports/${target}`);
const mb = (bytes: number) => `${(bytes / 1e6).toFixed(1)} MB`;

export type CourseRow = { id: string; lessons: number; words: number; a1: boolean; exam: string[]; formatChecked: boolean; stories: number; storiesWithClips: number; audioBytes: number; review: "accepted" | "beta" | "recorded" | "none" };

export function courseRow(id: string): CourseRow | null {
  const bundle = ALL_COURSE_BUNDLES.find((b) => b.id === id);
  if (!bundle) return null;
  registerCourseBundle(bundle);
  const target = id.split("-")[0]!;
  const gate = json<{ levels: { level: string; claimable: boolean }[] }>(`${reportDir(target)}/cefr-claim-gate.json`);
  const stories = json<{ order: string[]; byId: Record<string, { audio?: string }> }>(`src/content/stories/${target}-stories.json`);
  const syllabus = json<{ entries: unknown[] }>(`content/${target}/lexicon/syllabus-a1.json`) ?? json<{ entries: unknown[] }>(`content/${target}/lexicon/syllabus.json`);
  const size = json<{ languages: { language: string; bytes: number }[] }>("content/reports/audio-size.json");
  return {
    id,
    lessons: bundle.pack.sections.flatMap((s) => s.units).flatMap((u) => u.lessons).length,
    words: syllabus?.entries.length ?? dailyWordEntries(id).length,
    a1: gate?.levels.some((l) => l.level === "A1" && l.claimable) ?? false,
    exam: examTracksFor(id).map((t) => t.id),
    formatChecked: examTracksFor(id).every((t) => t.formatSource.checkedAgainstOfficialGuide),
    stories: stories?.order.length ?? 0,
    storiesWithClips: Object.values(stories?.byId ?? {}).filter((s) => s.audio !== "device-voice").length,
    audioBytes: size?.languages.find((l) => l.language === target)?.bytes ?? 0,
    review: courseIsBeta(id) ? "beta" : courseReviewIsAi(id) ? "accepted" : existsSync(safeResolve(`content/${target}/REVIEW-AI.md`)) ? "recorded" : "none",
  };
}

export type Condition = { name: string; value: string; ok: boolean };

export function conditions(options: { apk?: string; dist?: string } = {}): Condition[] {
  const rows = V1_COURSES.map((id) => [id, courseRow(id)] as const);
  const missing = rows.filter(([, r]) => r === null).map(([id]) => id);
  const present = rows.flatMap(([, r]) => (r ? [r] : []));
  const not = (bad: string[], good: string) => ({ ok: bad.length === 0, value: bad.length === 0 ? good : `missing: ${bad.join(", ")}` });
  const size = json<{ totalBytes: number; budgetBytesTotal: number; budgetBytesPerLanguage: number; languages: { language: string; bytes: number }[] }>("content/reports/audio-size.json")!;
  const loud = size.languages.filter((l) => l.bytes > size.budgetBytesPerLanguage).map((l) => l.language);
  const limits = readFileSync(safeResolve("release/KNOWN_LIMITATIONS.md"), "utf8");
  const out: Condition[] = [
    { name: "Nine courses from Vietnamese", ...not(missing, "9 of 9") },
    { name: "A1 may be claimed (claim gate)", ...not([...missing, ...present.filter((r) => !r.a1).map((r) => r.id)], "9 of 9") },
    { name: "Exam track", ...not([...missing, ...present.filter((r) => r.exam.length === 0).map((r) => r.id)], "9 of 9") },
    {
      name: "Exam format checked against the official guide",
      ok: present.length === V1_COURSES.length && present.every((r) => r.formatChecked),
      value: `${present.filter((r) => r.formatChecked).length} of 9; not checked: ${present.filter((r) => !r.formatChecked).map((r) => r.id).join(", ") || "none"}`,
    },
    { name: "Stories", ...not([...missing, ...present.filter((r) => r.stories === 0).map((r) => r.id)], "9 of 9") },
    { name: `Audio at most ${mb(size.budgetBytesPerLanguage)} a language, ${mb(size.budgetBytesTotal)} in all`, ok: loud.length === 0 && size.totalBytes <= size.budgetBytesTotal, value: loud.length === 0 ? mb(size.totalBytes) : `over: ${loud.join(", ")}` },
    { name: "No open P0 or P1 (declared in KNOWN_LIMITATIONS.md, not measured)", ok: limits.includes("**Open P0: none. Open P1: none.**"), value: /\*\*Open P0:[^*]*\*\*/.exec(limits)?.[0].replaceAll("*", "") ?? "line not found" },
  ];
  if (options.dist) {
    const { bytes } = entrySize(options.dist) as { bytes: number };
    out.push({ name: `Web entry at most ${mb(WEB_ENTRY_BUDGET_BYTES)}`, ok: bytes <= WEB_ENTRY_BUDGET_BYTES, value: mb(bytes) });
  }
  if (options.apk) {
    const { size: bytes } = statSync(options.apk);
    out.push({ name: `Phone APK at most ${mb(APK_BUDGET_BYTES)}`, ok: bytes <= APK_BUDGET_BYTES, value: mb(bytes) });
  }
  return out;
}

export function render(options: { apk?: string; dist?: string } = {}): string {
  const rows = V1_COURSES.map((id) => courseRow(id) ?? id);
  return [
    "| Course | Lessons | A1 words | A1 claim gate | Exam track | Stories (with bundled voice) | Audio | Review |",
    "|---|---|---|---|---|---|---|---|",
    ...rows.map((r) =>
      typeof r === "string"
        ? `| ${r} | not in the app |  |  |  |  |  |  |`
        : `| ${r.id} | ${r.lessons} | ${r.words} | ${r.a1 ? "passed" : "not passed"} | ${r.exam.join(", ") || "none"}${r.formatChecked ? "" : " (format not checked against the official guide)"} | ${r.stories} (${r.storiesWithClips}) | ${r.audioBytes === 0 ? "device voice" : mb(r.audioBytes)} | ${r.review === "accepted" ? "AI review, accepted by the owner" : r.review === "beta" ? "AI review recorded; beta label until the owner accepts" : r.review === "recorded" ? "AI review recorded, waits for the owner" : "none recorded"} |`
    ),
    "",
    "| Condition | Measured | |",
    "|---|---|---|",
    ...conditions(options).map((c) => `| ${c.name} | ${c.value} | ${c.ok ? "ok" : "**open**"} |`),
  ].join("\n");
}

if (import.meta.main) {
  const flag = (name: string) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined);
  const options = { apk: flag("--apk"), dist: flag("--dist") };
  const text = render(options);
  if (process.argv.includes("--write")) {
    const rel = safeResolve("release/V1_ACCEPTANCE.md");
    const page = readFileSync(rel, "utf8");
    const [from, to] = [page.indexOf(MARK[0]), page.indexOf(MARK[1])];
    if (from < 0 || to < from) throw new Error("release/V1_ACCEPTANCE.md has no measured markers");
    writeFileSync(rel, `${page.slice(0, from + MARK[0].length)}\n${text}\n${page.slice(to)}`);
  } else console.log(text);
  if (process.argv.includes("--check") && conditions(options).some((c) => !c.ok)) process.exit(1);
}
