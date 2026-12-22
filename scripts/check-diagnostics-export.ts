#!/usr/bin/env bun
/**
 * Proves whether a build output holds the acceptance-only Opus diagnostics
 * (the route src/app/diagnostics/opus.tsx and its fixture
 * assets/diagnostics/opus/story-sentence-16k.opus).
 *
 *   bun scripts/check-diagnostics-export.ts <dir> --absent    release outputs (web export, unzipped APK/AAB)
 *   bun scripts/check-diagnostics-export.ts <dir> --present   the LFT_ACCEPTANCE_DIAGNOSTICS=1 build
 *
 * Release outputs are also searched for the optional AI help (P5f): the
 * providers' hosts and its screen. They may be there only when the build,
 * and so this check, ran with EXPO_PUBLIC_TUTOR=1.
 *
 * Evidence is content, not names (Metro renames assets, Hermes compiles the
 * JS): a file whose bytes are the fixture's, or a file that carries the
 * route's marker strings (its testID and its log tag survive minification
 * and Hermes bytecode).
 */
import { createHash } from "crypto";
import { readdirSync, readFileSync, statSync } from "fs";
import path from "path";

const ROOT = path.resolve(import.meta.dir, "..");
export const FIXTURE_PATH = "assets/diagnostics/opus/story-sentence-16k.opus";
/** Strings only the diagnostics route contains. */
export const ROUTE_MARKERS = ["diag-opus-screen", "LFT_DIAG_OPUS"] as const;

/** Strings only the optional AI help contains (src/lib/tutor/remote.ts, src/app/tutor.tsx, src/lib/tutor/policy.ts). */
export const TUTOR_MARKERS = ["api.openai.com", "api.anthropic.com", "tutor-screen", "AI help (off until you turn it on)"] as const;

export type Finding = { file: string; kind: "fixture bytes" | `marker ${string}` };

const sha256 = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");

/** Every diagnostics trace in a set of files, and every trace of the other `markers` asked for (pure; tested). */
export function scanForDiagnostics(files: Iterable<{ rel: string; bytes: Uint8Array }>, fixtureSha256: string, also: readonly string[] = []): Finding[] {
  const found: Finding[] = [];
  const markers = [...ROUTE_MARKERS, ...also].map((m) => ({ m, b: Buffer.from(m, "utf8") }));
  for (const { rel, bytes } of files) {
    if (sha256(bytes) === fixtureSha256) found.push({ file: rel, kind: "fixture bytes" });
    const buf = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    for (const { m, b } of markers) if (buf.includes(b)) found.push({ file: rel, kind: `marker ${m}` });
  }
  return found;
}

function* walk(dir: string, base = dir): Generator<{ rel: string; bytes: Uint8Array }> {
  for (const name of readdirSync(dir).sort()) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) yield* walk(full, base);
    else yield { rel: path.relative(base, full).split(path.sep).join("/"), bytes: readFileSync(full) };
  }
}

if (import.meta.main) {
  const [dir, mode] = process.argv.slice(2);
  if (!dir || (mode !== "--absent" && mode !== "--present")) {
    console.error("usage: check-diagnostics-export.ts <dir> --absent|--present");
    process.exit(2);
  }
  const fixtureSha = sha256(readFileSync(path.join(ROOT, FIXTURE_PATH)));
  const aiHelp = process.env.EXPO_PUBLIC_TUTOR === "1";
  const found = scanForDiagnostics(walk(dir), fixtureSha, mode === "--absent" && !aiHelp ? TUTOR_MARKERS : []);
  for (const f of found) console.log(`  ${f.kind}: ${f.file}`);
  const hasFixture = found.some((f) => f.kind === "fixture bytes");
  const hasRoute = found.some((f) => f.kind !== "fixture bytes");
  if (mode === "--absent") {
    const ai = found.filter((f) => (TUTOR_MARKERS as readonly string[]).includes(f.kind.replace("marker ", "")));
    if (ai.length > 0) {
      console.error(`FAIL ${dir}: the optional AI help, the app's only network code, is in this build (${ai.length} trace(s)); only an EXPO_PUBLIC_TUTOR=1 build may carry it (release/TUTOR.md)`);
      process.exit(1);
    }
    if (found.length > 0) {
      console.error(`FAIL ${dir}: the acceptance-only diagnostics are in this build (${found.length} trace(s)); only an LFT_ACCEPTANCE_DIAGNOSTICS=1 build may carry them`);
      process.exit(1);
    }
    console.log(`ok ${dir}: no diagnostics route and no Opus fixture (release build); AI help ${aiHelp ? "asked for by EXPO_PUBLIC_TUTOR=1" : "not in it"}`);
  } else {
    if (!hasFixture || !hasRoute) {
      console.error(`FAIL ${dir}: expected the diagnostics route and its fixture (route ${hasRoute}, fixture ${hasFixture})`);
      process.exit(1);
    }
    console.log(`ok ${dir}: diagnostics route and Opus fixture present (acceptance build)`);
  }
}
