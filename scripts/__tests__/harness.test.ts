/**
 * D-17: the cloud harness. A cloud session only gets what is committed, so an ignored or
 * missing harness file fails here instead of silently leaving the run without its rules.
 */
import { describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";

import { commandVerdict, fileVerdict } from "../cloud/guard.mjs";
import { block, brief, finish, nextOpen, problems, type State } from "../cloud/state";

const ROOT = join(import.meta.dir, "..", "..");
const read = (rel: string) => readFileSync(join(ROOT, rel), "utf8");
const state = () => JSON.parse(read("plan/harness/STATE.json")) as State;
const cloud = { remote: true };

describe("harness files reach a cloud session", () => {
  test("settings, agents and skills are not git-ignored; local settings are", () => {
    const ignored = (rel: string) => Bun.spawnSync(["git", "check-ignore", "-q", "--no-index", rel], { cwd: ROOT }).exitCode === 0;
    const shared = [
      ".claude/settings.json",
      ...readdirSync(join(ROOT, ".claude/agents")).map((f) => `.claude/agents/${f}`),
      ...readdirSync(join(ROOT, ".claude/skills")).map((d) => `.claude/skills/${d}/SKILL.md`),
      ".claude/workflows/any.js",
      "plan/harness/LOOP.md",
      "plan/research/EVIDENCE.md",
    ];
    for (const f of shared) expect(ignored(f), f).toBe(false);
    for (const f of [".claude/settings.local.json", ".claude/worktrees/x/a.ts"]) expect(ignored(f), f).toBe(true);
  });

  test("every hook points at a script that exists", () => {
    const hooks = JSON.parse(read(".claude/settings.json")).hooks as Record<string, { hooks: { command: string }[] }[]>;
    const commands = Object.values(hooks).flatMap((groups) => groups.flatMap((g) => g.hooks.map((h) => h.command)));
    expect(commands.length).toBeGreaterThan(0);
    for (const c of commands) {
      const script = /(scripts\/cloud\/[\w.-]+)/.exec(c)?.[1];
      expect(script && existsSync(join(ROOT, script)), c).toBe(true);
    }
  });

  test("the owner's prompt fits in one /goal (4,000 characters)", () => {
    const prompt = /```text\n([\s\S]*?)\n```/.exec(read("plan/prompts/00-MASTER-PROMPT-v3.md"))?.[1] ?? "";
    expect(prompt.startsWith("/goal ")).toBe(true);
    expect(prompt.length).toBeLessThanOrEqual(4000);
  });
});

describe("STATE.json", () => {
  test("is valid", () => {
    expect(problems(state())).toEqual([]);
  });

  const s: State = {
    version: 1,
    goal: "g",
    updated: "2026-01-01",
    current: { id: "a", branch: "x", next: ["go"] },
    queue: [
      { id: "a", title: "A", prompt: "p", status: "in_progress" },
      { id: "b", title: "B", prompt: "p", status: "todo", after: ["c"] },
      { id: "c", title: "C", prompt: "p", status: "todo" },
    ],
    research: { file: "r", pending: [] },
  };

  test("finishing a milestone starts the next one whose dependencies are done", () => {
    const one = finish(s, "a", "2026-01-02");
    expect(one.current.id).toBe("c");
    expect(finish(one, "c", "2026-01-03").current.id).toBe("b");
    expect(problems(one, () => true)).toEqual([]);
  });

  test("a blocked milestone needs a reason, is skipped, and blocks what depends on it", () => {
    expect(() => block(s, "a", "", "2026-01-02")).toThrow();
    const blocked = block(block(s, "a", "needs a key", "2026-01-02"), "c", "no licence", "2026-01-02");
    expect(nextOpen(blocked)).toBeUndefined();
    expect(brief(blocked)).toContain("blocked a: needs a key");
  });

  test("problems are found", () => {
    const bad: State = { ...s, current: { id: "zz", branch: "", next: [] }, queue: [...s.queue, { id: "a", title: "", prompt: "p", status: "todo", after: ["q"] }] };
    expect(problems(bad, () => false).length).toBeGreaterThanOrEqual(5);
  });
});

describe("guard", () => {
  test("main is only reached through a pull request", () => {
    for (const c of ["git push origin main", "git push -u origin HEAD:main", "cd x && git push origin +main", "git -c push.negotiate=true push origin a:refs/heads/main"]) {
      expect(commandVerdict(c), c).not.toBeNull();
    }
    expect(commandVerdict("git push --force origin phase-4/ko-vi")).not.toBeNull();
  });

  test("ordinary work passes", () => {
    for (const c of [
      "git push -u origin phase-4/ko-vi",
      "git push --force-with-lease origin phase-5/ear-lab",
      "git push",
      "git fetch origin main && git merge origin/main",
      "git push origin fix/main-menu",
      "git commit -m 'docs: why git push origin main is blocked'",
      "gh api repos/o/r/pulls",
      "cat > /tmp/b.md <<'EOF'\ngh pr create\ngit push origin main\nEOF\nbash scripts/cloud/pr.sh create t /tmp/b.md",
    ]) {
      expect(commandVerdict(c, cloud), c).toBeNull();
    }
  });

  test("gh pr is redirected in the cloud only", () => {
    expect(commandVerdict("GH_DEBUG=1 gh pr list", cloud)).toContain("pr.sh");
    expect(commandVerdict("gh pr list")).toBeNull();
  });

  test("generated files and keys are protected, sources are not", () => {
    for (const f of ["src/content/packs/ko-vi.json", "src\\content\\audio\\zh-vi.ts", "assets/lexicon/zh.db", "keys/upload.jks", "android/app/build.gradle"]) {
      expect(fileVerdict(f), f).not.toBeNull();
    }
    for (const f of ["content/courses/ko-vi.json", "src/lib/content.ts", "release/ANDROID_SIGNING.md"]) expect(fileVerdict(f), f).toBeNull();
  });
});

describe("stop check", () => {
  test("single-branch clone: pushed work passes; unpushed and uncommitted work is sent back once", () => {
    const dir = mkdtempSync(join(tmpdir(), "lft-stop-"));
    const git = (cwd: string, ...args: string[]) => {
      const r = Bun.spawnSync(["git", "-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", ...args], { cwd });
      if (r.exitCode !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`);
    };
    const stop = (cwd: string, input = "{}") =>
      Bun.spawnSync(["node", join(ROOT, "scripts/cloud/stop-check.mjs")], {
        cwd,
        env: { ...process.env, CLAUDE_CODE_REMOTE: "true", CLAUDE_PROJECT_DIR: cwd },
        stdin: Buffer.from(input),
      }).exitCode;
    try {
      git(dir, "init", "-q", "--bare", "-b", "main", "o.git");
      git(dir, "init", "-q", "-b", "main", "seed");
      git(join(dir, "seed"), "commit", "-q", "--allow-empty", "-m", "a");
      git(join(dir, "seed"), "push", "-q", join(dir, "o.git"), "main");
      git(dir, "clone", "-q", "--single-branch", "-b", "main", join(dir, "o.git"), "w");
      const w = join(dir, "w");
      expect(stop(w)).toBe(0);
      git(w, "switch", "-q", "-c", "work");
      git(w, "commit", "-q", "--allow-empty", "-m", "b");
      expect(stop(w)).toBe(2);
      expect(stop(w, '{"stop_hook_active":true}')).toBe(0);
      git(w, "push", "-q", "origin", "work");
      expect(stop(w)).toBe(0);
      writeFileSync(join(w, "f.txt"), "x");
      expect(stop(w)).toBe(2);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 30_000);
});
