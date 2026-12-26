// Shared by the other tools: repository root, optional config and a private state folder.
import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trimEnd();
export const root = () => git("rev-parse", "--show-toplevel");

// One argument is a shell command line. Several are quoted so their spaces survive.
export function commandLine(args) {
  const quote = (s) => {
    if (/^[\w@%+=:,./\\-]+$/.test(s)) return s;
    return process.platform === "win32" ? `"${s.replaceAll('"', '\\"')}"` : `'${s.replaceAll("'", "'\\''")}'`;
  };
  return args.length === 1 ? args[0] : args.map(quote).join(" ");
}

export const DEFAULTS = {
  base: "main",
  // Runs before every PR unless only documentation changed.
  check: null,
  // Paths matching any of these regular expressions count as documentation.
  docs: ["^docs/.*\\.md$", "^(README\\.md|CHANGELOG\\.md|LICENSE)$"],
  // Extra checks: [{ "paths": ["^src/save/"], "run": "npm run test:save" }]
  rules: [],
  // Used by the optional Stop hook. Keep it under about a minute.
  stopCheck: null,
};

export function loadConfig(dir = root()) {
  const file = join(dir, "agent-tools.json");
  const own = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
  for (const key of Object.keys(own))
    if (key !== "$comment" && !Object.hasOwn(DEFAULTS, key)) throw Error(`agent-tools.json: unknown key "${key}"`);
  const config = { ...DEFAULTS, ...own };
  const patterns = values => Array.isArray(values) && values.every(p => typeof p === "string" && p.trim());
  if (typeof config.base !== "string" || !config.base.trim() || config.base.startsWith("-") ||
      !patterns(config.docs) || !Array.isArray(config.rules) ||
      config.rules.some(r => !patterns(r?.paths) || !r.paths.length || typeof r.run !== "string" || !r.run.trim()))
    throw Error("agent-tools.json: invalid base, docs or rules");
  return config;
}

// The folder ignores itself, so installing the tools never edits the project's .gitignore.
export function stateDir(dir = root()) {
  const state = join(dir, ".agent-work");
  mkdirSync(state, { recursive: true, mode: 0o700 });
  if (!lstatSync(state).isDirectory()) throw Error("Unsafe state directory");
  const ignore = join(state, ".gitignore");
  if (!existsSync(ignore)) writeFileSync(ignore, "*\n", { flag: "wx" });
  if (!lstatSync(ignore).isFile() || readFileSync(ignore, "utf8").trim() !== "*")
    throw Error("Expected .agent-work/.gitignore containing only *");
  return state;
}
