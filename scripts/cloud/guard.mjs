// PreToolUse hook: the few rules that cannot have exceptions (CLAUDE.md non-negotiables 5 and 8,
// plus what breaks in a cloud VM). Everything else stays Claude's judgement.
// Exit 0 = no opinion; exit 2 = blocked, the reason on stderr goes back to Claude.
import { readFileSync } from "node:fs";
import { relative, resolve } from "node:path";

export function commandVerdict(command, { remote = false } = {}) {
  // Heredoc bodies and quoted strings are data (commit messages, PR texts), not commands.
  const code = command
    .replace(/<<-?\s*(['"]?)(\w+)\1[^\n]*\n[\s\S]*?\n\s*\2(?=\n|$)/g, "\n")
    .replace(/'[^']*'/g, "''")
    .replace(/"(?:\\.|[^"\\])*"/g, (s) => (/^"[\w./:+@-]*"$/.test(s) ? s.slice(1, -1) : '""'));
  for (const raw of code.split(/&&|\|\||[;|\n()]/)) {
    const words = raw.trim().split(/\s+/);
    while (words.length && /^\w+=/.test(words[0])) words.shift();
    if (words[0] === "git") {
      const push = words.indexOf("push");
      if (push > 0) {
        const args = words.slice(push + 1);
        const targets = args.filter((a) => !a.startsWith("-")).slice(1).map((r) => r.replace(/^\+/, "").split(":").pop());
        if (targets.some((t) => t === "main" || t === "refs/heads/main")) {
          return "main only changes through a pull request with every check green: push a branch, then scripts/cloud/pr.sh create / wait / merge.";
        }
        if (args.some((a) => a === "-f" || a === "--force" || a === "--mirror") || args.some((a) => a.startsWith("+"))) {
          return "No plain force push: it can drop commits a bot workflow added. Merge, or use --force-with-lease on your own branch.";
        }
      }
    }
    if (remote && words[0] === "gh" && (words[1] === "pr" || words[1] === "issue")) {
      return "gh pr / gh issue use GraphQL, which cloud sessions block. Use scripts/cloud/pr.sh, or gh api repos/{owner}/{repo}/...";
    }
  }
  return null;
}

export function fileVerdict(path) {
  const p = path.replace(/\\/g, "/");
  if (p.startsWith("src/content/") || p.startsWith("assets/lexicon/")) {
    return `${p} is generated. Edit the source under content/ and run: bun run content:compile`;
  }
  if (/\.(jks|keystore|p12)$/.test(p) || /^(android|ios)\//.test(p)) {
    return `${p} must never be written or committed here (CLAUDE.md, release discipline).`;
  }
  return null;
}

if (process.argv[1] && import.meta.url === new URL(`file://${resolve(process.argv[1]).replace(/\\/g, "/").replace(/^(?=[A-Za-z]:)/, "/")}`).href) {
  let input = {};
  try {
    input = JSON.parse(readFileSync(0, "utf8"));
  } catch {
    process.exit(0);
  }
  const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
  const verdict =
    input.tool_name === "Bash"
      ? commandVerdict(String(input.tool_input?.command ?? ""), { remote: process.env.CLAUDE_CODE_REMOTE === "true" })
      : input.tool_input?.file_path
        ? fileVerdict(relative(root, resolve(root, input.tool_input.file_path)))
        : null;
  if (verdict) {
    process.stderr.write(verdict + "\n");
    process.exit(2);
  }
}
