/** P5f: a build without EXPO_PUBLIC_TUTOR=1 holds nothing of the AI help, and the check of a build output would notice. */
import { describe, expect, test } from "bun:test";
import { spawnSync } from "child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import path from "path";

import { scanForDiagnostics, TUTOR_MARKERS } from "../check-diagnostics-export";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const gate = require("../lib/tutor-gate") as {
  TUTOR_ROUTE: string;
  TUTOR_GATE: string;
  tutorEnabled: (env: Record<string, string | undefined>) => boolean;
  tutorBlockList: () => RegExp[];
  withoutTutor: (next?: unknown) => (context: { originModulePath: string; resolveRequest: () => unknown }, name: string, platform: string) => unknown;
};
const ROOT = path.resolve(import.meta.dir, "../..");
const read = (file: string) => readFileSync(path.join(ROOT, file), "utf8");

describe("tutor gate (scripts/lib/tutor-gate.js)", () => {
  test("only the exact flag value builds it in", () => {
    expect([{}, { EXPO_PUBLIC_TUTOR: "0" }, { EXPO_PUBLIC_TUTOR: "true" }, { EXPO_PUBLIC_TUTOR: "" }].map(gate.tutorEnabled)).toEqual([false, false, false, false]);
    expect(gate.tutorEnabled({ EXPO_PUBLIC_TUTOR: "1" })).toBe(true);
  });

  test("the screen is hidden and the gate leads nowhere, on POSIX and Windows paths; nothing else changes", () => {
    const blocked = (p: string) => gate.tutorBlockList().some((re) => re.test(p));
    expect(["/w/lft/src/app/tutor.tsx", "C:\\src\\lft\\src\\app\\tutor.tsx", "src/app/tutor.tsx"].map(blocked)).toEqual([true, true, true]);
    expect(["/w/lft/src/app/trial.tsx", "/w/lft/src/app/tutor.tsx.snap", "/w/lft/src/lib/tutor/flag.ts", "/w/lft/src/components/tutor/gate.tsx"].map(blocked)).toEqual([false, false, false, false]);
    const resolve = gate.withoutTutor();
    const from = (originModulePath: string) => ({ originModulePath, resolveRequest: () => "metro" });
    expect(resolve(from("/w/lft/src/components/tutor/gate.tsx"), "./surface", "android")).toEqual({ type: "empty" });
    expect(resolve(from("C:\\src\\lft\\src\\components\\tutor\\gate.tsx"), "./surface", "android")).toEqual({ type: "empty" });
    expect(resolve(from("/w/lft/src/lib/privacy-policy.ts"), "./tutor/policy", "android")).toEqual({ type: "empty" });
    expect(resolve(from("/w/lft/src/lib/privacy-policy.ts"), "./tutor/flag", "android")).toBe("metro");
    expect(resolve(from("/w/lft/src/components/tutor/gate.tsx"), "react", "android")).toBe("metro");
    expect(resolve(from("/w/lft/src/components/other/gate.tsx"), "./surface", "android")).toBe("metro");
  });

  test("the files the gate names are the ones the app has", () => {
    expect(existsSync(path.join(ROOT, gate.TUTOR_ROUTE))).toBe(true);
    expect(read(gate.TUTOR_GATE)).toContain('require("./surface")');
    expect(read("src/lib/privacy-policy.ts")).toContain('from "./tutor/policy"');
  });

  // metro.config.js reads the flag when it loads: each case runs in its own process.
  const metro = (flag?: string) => {
    const code = `const c = require(${JSON.stringify(path.join(ROOT, "metro.config.js"))}); const route = [].concat(c.resolver.blockList).some((re) => re.test(${JSON.stringify(path.join(ROOT, gate.TUTOR_ROUTE))})); let surface = "metro"; if (c.resolver.resolveRequest) surface = c.resolver.resolveRequest({ originModulePath: ${JSON.stringify(path.join(ROOT, gate.TUTOR_GATE))}, resolveRequest: () => "metro" }, "./surface", "android"); console.log(JSON.stringify({ route, surface }));`;
    const env: NodeJS.ProcessEnv = { ...process.env };
    delete env.EXPO_PUBLIC_TUTOR;
    if (flag !== undefined) env.EXPO_PUBLIC_TUTOR = flag;
    const r = spawnSync(process.execPath, ["-e", code], { cwd: ROOT, env, encoding: "utf8" });
    expect(r.status).toBe(0);
    return JSON.parse(r.stdout.trim().split("\n").pop() ?? "{}") as unknown;
  };
  test("metro.config.js: left out by default, built in with the flag", () => {
    expect(metro()).toEqual({ route: true, surface: { type: "empty" } });
    expect(metro("1")).toEqual({ route: false, surface: "metro" });
  }, 60000);
});

describe("check-diagnostics-export knows the AI help", () => {
  test("its markers are strings of the AI help and of nothing else in the app", () => {
    const own = read("src/lib/tutor/remote.ts") + read("src/lib/tutor/policy.ts") + read(gate.TUTOR_ROUTE);
    for (const m of TUTOR_MARKERS) expect(own).toContain(m);
    for (const file of ["src/lib/i18n/catalog/en.json", "src/lib/i18n/catalog/vi.json", "src/lib/privacy-policy.ts", gate.TUTOR_GATE]) {
      for (const m of TUTOR_MARKERS) expect({ file, m, hit: read(file).includes(m) }).toEqual({ file, m, hit: false });
      // The texts of these files are in every build, so they name no provider.
      expect({ file, names: read(file).match(/openai|anthropic|gemini/gi) }).toEqual({ file, names: null });
    }
    expect(scanForDiagnostics([{ rel: "index.android.bundle", bytes: new Uint8Array(Buffer.from("\u0000https://api.anthropic.com/v1")) }], "", TUTOR_MARKERS)).toEqual([{ file: "index.android.bundle", kind: "marker api.anthropic.com" }]);
  });

  test("--absent fails on a build that holds it, and passes when the flag asked for it", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "tutor-gate-"));
    try {
      writeFileSync(path.join(dir, "a.js"), 'const u="https://api.openai.com/v1"');
      const run = (flag?: string) => {
        const env: NodeJS.ProcessEnv = { ...process.env };
        delete env.EXPO_PUBLIC_TUTOR;
        if (flag !== undefined) env.EXPO_PUBLIC_TUTOR = flag;
        return spawnSync(process.execPath, ["scripts/check-diagnostics-export.ts", dir, "--absent"], { cwd: ROOT, env, encoding: "utf8" }).status;
      };
      expect(run()).toBe(1);
      expect(run("1")).toBe(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 30000);
});
