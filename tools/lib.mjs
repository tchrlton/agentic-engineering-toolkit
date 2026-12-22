// Shared by the other tools: repository root, optional config and a private state folder.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trimEnd();
export const root = () => git("rev-parse", "--show-toplevel");

export const DEFAULTS = {
  base: "main",
  // Runs before every PR unless only documentation changed.
  check: null,
  // Paths matching any of these regular expressions count as documentation.
  docs: ["^docs/", "\\.md$", "^LICENSE$", "^\\.agents/", "^\\.claude/skills/"],
  // Extra checks: [{ "paths": ["^src/save/"], "run": "npm run test:save" }]
  rules: [],
  // Used by the optional Stop hook. Keep it under about a minute.
  stopCheck: null,
};

export function loadConfig(dir = root()) {
  const file = join(dir, "agent-tools.json");
  const own = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
  for (const key of Object.keys(own))
    if (key !== "$comment" && !(key in DEFAULTS)) throw Error(`agent-tools.json: unknown key "${key}"`);
  return { ...DEFAULTS, ...own };
}

// The folder ignores itself, so installing the tools never edits the project's .gitignore.
export function stateDir(dir = root()) {
  const state = join(dir, ".agent-work");
  mkdirSync(state, { recursive: true });
  const ignore = join(state, ".gitignore");
  if (!existsSync(ignore)) writeFileSync(ignore, "*\n");
  return state;
}
