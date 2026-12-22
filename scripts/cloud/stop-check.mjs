// Stop hook, cloud only: a paused VM can be reclaimed, and then only pushed work survives.
// Sends Claude back once to commit and push; never loops (stop_hook_active).
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

if (process.env.CLAUDE_CODE_REMOTE !== "true") process.exit(0);
let input = {};
try {
  input = JSON.parse(readFileSync(0, "utf8"));
} catch {
  // no input: check anyway
}
if (input.stop_hook_active) process.exit(0);

const cwd = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const git = (...args) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
try {
  const dirty = git("status", "--porcelain").split("\n").filter(Boolean).length;
  let unpushed = Number(git("rev-list", "HEAD", "--not", "--remotes", "--count"));
  // A single-branch clone never updates refs/remotes for other branches: ask the server before complaining.
  if (unpushed && git("ls-remote", "origin", `refs/heads/${git("branch", "--show-current")}`).startsWith(git("rev-parse", "HEAD"))) unpushed = 0;
  if (dirty || unpushed) {
    process.stderr.write(
      `${dirty} uncommitted file(s) and ${unpushed} unpushed commit(s). This VM can be reclaimed while idle: ` +
        "commit what is worth keeping to your work branch and push it (WIP commits are fine on a branch), delete scratch files, " +
        "and make sure plan/harness/STATE.json names the exact next step.\n"
    );
    process.exit(2);
  }
} catch {
  // not a usable git state: do not trap the session
}
