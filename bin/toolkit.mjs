#!/usr/bin/env node
// Copies toolkit modules into your home folder or a project. No dependencies, no network.
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, renameSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, parse, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const USAGE = `usage:
  toolkit list
  toolkit find <what you want to do>                  suggest modules for a task, e.g. find merge my PR safely
  toolkit preview <home|project-folder> <module...>   show what would change, write nothing
  toolkit install <home|project-folder> <module...>   copy; stops if an installed file was changed
  toolkit audit   <home|project-folder> <module...>   compare; exit 1 if anything is missing or changed

options:
  --client claude|codex|both   which agent to install for (default both)
  --replace                    with install: overwrite changed files after backing them up
                               (files that are yours to edit are never overwritten)`;

class UsageError extends Error {}
// A mistyped module name. The full usage text would hide the suggestion.
class UnknownModule extends UsageError {}
const slash = (path) => path.split(sep).join("/");
const stat = (path) => lstatSync(path, { throwIfNoEntry: false });

// Every installable module: { scope, about, claude: [entry], codex: [entry] }.
export function loadModules(root = ROOT) {
  const { modules, skills } = JSON.parse(readFileSync(join(root, "toolkit.json"), "utf8"));
  const all = {};
  for (const [name, m] of Object.entries(modules)) {
    const shared = m.files ?? [];
    all[name] = { ...m, claude: [...shared, ...(m.claude ?? [])], codex: [...shared, ...(m.codex ?? [])] };
  }
  const skill = (from, folder, about, seed) => ({
    scope: "project",
    about,
    claude: [{ from, to: `.claude/skills/${folder}`, seed }],
    codex: [{ from, to: `.agents/skills/${folder}`, seed }],
  });
  for (const [name, s] of Object.entries(skills)) all[`skill/${name}`] = skill(s.from, name, s.about, s.seed);
  return all;
}

function sourceFiles(path) {
  if (!lstatSync(path).isDirectory()) return [""];
  return readdirSync(path, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => slash(relative(path, join(e.parentPath, e.name))))
    .sort();
}

// Words that name the same job. Lets "my PR is slow to land" find land-pr and optimize without exact wording.
const SENSES = [
  ["check", "test", "verify", "validate", "confirm", "prove", "qa", "run"],
  ["merge", "land", "ship", "pr", "pull"],
  ["design", "architecture", "architect", "plan", "structure", "approach", "option", "choice"],
  ["vague", "unclear", "fuzzy", "idea", "request", "feature", "problem"],
  ["slow", "cost", "latency", "expensive", "speed", "faster", "cheaper", "token", "optimize", "reduce"],
  ["fail", "failed", "broke", "broken", "incident", "outage", "crash", "postmortem", "went", "wrong"],
  ["doc", "documentation", "readme", "copy", "write", "writing", "prose", "portfolio"],
  ["explain", "visualize", "visualization", "diagram", "interactive", "html", "show", "page"],
  ["ticket", "handoff", "hand", "delegate", "dispatch", "brief", "package", "pass"],
  ["compare", "benchmark", "eval", "evaluation", "trial", "measure", "performance", "grading"],
  ["review", "regression", "diff", "change", "bug"],
  ["stress", "challenge", "risk", "decision", "doubt", "argue"],
  ["requirement", "spec", "specification", "acceptance", "criteria", "testable"],
  ["repeat", "repeated", "waste", "gap", "audit", "workflow", "recorded"],
  ["guard", "guardrail", "deny", "safety", "permission", "protect"],
  ["role", "subagent", "agent", "helper", "reviewer"],
  ["start", "starter", "setup", "new", "project", "template", "scaffold"],
];
const STOP = new Set("a an and the to of for in on my me i is it be with how what do does can want need help this that from into or".split(" "));
const stem = (w) => w.replace(/(ings?|ed|es|s)$/, "").replace(/(.)\1$/, "$1") || w;
const SENSE = new Map(SENSES.flatMap((group, i) => group.map((w) => [stem(w), i])));
const terms = (text) => {
  const words = text.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w && !STOP.has(w)).map(stem);
  return new Set(words.map((w) => (SENSE.has(w) ? `~${SENSE.get(w)}` : w)));
};

// Ranks modules by shared words and senses in their names, summaries and skill descriptions.
export function findModules(query, root = ROOT) {
  const wanted = terms(query);
  if (!wanted.size) return [];
  const ranked = [];
  for (const [name, m] of Object.entries(loadModules(root))) {
    let text = `${name.replace("skill/", "")} ${m.about}`;
    const file = name.startsWith("skill/") && join(root, m.claude[0].from, "SKILL.md");
    if (file && existsSync(file)) text += " " + (/^description: (.+)$/m.exec(readFileSync(file, "utf8"))?.[1] ?? "");
    const have = terms(text);
    const score = [...wanted].filter((t) => have.has(t)).length;
    if (score) ranked.push({ name, about: m.about, score });
  }
  // Break ties using the module name before incidental matches in the description.
  const nameScore = ({ name }) => [...terms(name.replace("skill/", ""))].filter((t) => wanted.has(t)).length;
  return ranked.sort((a, b) => b.score - a.score || nameScore(b) - nameScore(a) || a.name.localeCompare(b.name)).slice(0, 5);
}

// Edits needed to turn one word into the other.
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
    row = next;
  }
  return row[b.length];
}

// The module a mistyped name most likely meant, with or without "skill/". Allows one edit per three letters.
function closestModule(name, known) {
  const bare = (text) => text.toLowerCase().replace(/^skills?\//, "");
  const typed = bare(name);
  const [best] = known.map((k) => [k, distance(typed, bare(k))]).sort((a, b) => a[1] - b[1]);
  return best[1] <= Math.floor(typed.length / 3) ? best[0] : null;
}

// Resolves modules to a flat list: { to, data, seed, state }.
// state: missing | same | changed | yours (a seeded file that already exists)
export function plan({ target, names, clients, home = false, root = ROOT }) {
  const modules = loadModules(root);
  const files = new Map();
  for (const name of names) {
    const module = Object.hasOwn(modules, name) && modules[name];
    if (!module) {
      const close = closestModule(name, Object.keys(modules));
      throw new UnknownModule(`Unknown module "${name}". ${close ? `Did you mean ${close}?` : "Run: toolkit list"}`);
    }
    if ((module.scope === "home") !== home)
      throw new UsageError(`"${name}" installs to ${module.scope === "home" ? '"home"' : "a project folder"}.`);
    const entries = clients.flatMap((client) => module[client]);
    if (!entries.length) throw new UsageError(name + " is unavailable for this client.");
    for (const entry of entries) {
      for (const file of sourceFiles(join(root, entry.from))) {
        if (entry.skip?.includes(file)) continue;
        let data = readFileSync(join(root, entry.from, file));
        // Hook commands need an absolute path to the installed script.
        if (home && name === "roles" && data.includes("{{HOME}}")) {
          const escaped = JSON.stringify(slash(target)).slice(1, -1);
          data = Buffer.from(data.toString().replaceAll("{{HOME}}", () => escaped));
        }
        const to = slash(join(entry.to, file));
        const seed = Array.isArray(entry.seed) ? entry.seed.includes(file) : !!entry.seed;
        files.set(to, { to, data, seed });
      }
    }
  }
  if (files.size) {
    const to = ".agent-toolkit/LICENSE";
    files.set(to, { to, data: readFileSync(join(root, "LICENSE")), seed: false });
  }
  return [...files.values()].map((f) => ({ ...f, state: stateOf(target, f) }));
}

function stateOf(target, { to, data, seed }) {
  const parts = to.split("/");
  for (let i = 1; i < parts.length; i++) {
    const found = stat(join(target, ...parts.slice(0, i)));
    // A linked folder could send the write somewhere else.
    if (found && !found.isDirectory()) throw Error(`Not a regular folder: ${join(target, ...parts.slice(0, i))}`);
  }
  const path = join(target, to);
  const found = stat(path);
  if (!found) return "missing";
  if (!found.isFile()) throw Error(`Not a regular file: ${path}`);
  // Git may check files out with different line endings.
  const text = (bytes) => bytes.toString("latin1").replaceAll("\r\n", "\n");
  if (text(readFileSync(path)) === text(data)) return "same";
  return seed ? "yours" : "changed";
}

export function install(target, files, { replace = false, now = new Date() } = {}) {
  for (const file of files) {
    if (stateOf(target, file) !== file.state) throw Error("Target changed since preview: " + file.to);
  }
  const changed = files.filter((f) => f.state === "changed");
  if (changed.length && !replace)
    throw Error(`Nothing written. These files differ from the toolkit:\n${changed.map((f) => "  " + f.to).join("\n")}\nMerge by hand, or use --replace to back them up and overwrite.`);
  let backup = null;
  if (changed.length) {
    const dir = join(target, ".agent-toolkit-backup");
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    if (!stat(dir).isDirectory()) throw Error("Unsafe backup directory");
    const ignore = join(dir, ".gitignore");
    if (!stat(ignore)) writeFileSync(ignore, "*\n", { flag: "wx" });
    if (!stat(ignore).isFile() || readFileSync(ignore, "utf8").trim() !== "*")
      throw Error("Unsafe backup .gitignore");
    backup = mkdtempSync(join(dir, now.toISOString().replace(/[:.]/g, "-") + "-"));
    for (const f of changed) write(join(backup, f.to), readFileSync(join(target, f.to)), "wx");
  }
  for (const f of files) {
    if (f.state === "missing") write(join(target, f.to), f.data, "wx");
    if (f.state === "changed") {
      // Replace the directory entry so other hard links keep their original contents.
      const path = join(target, f.to);
      const staged = join(backup, ".replacement");
      writeFileSync(staged, f.data, { flag: "wx", mode: stat(path).mode & 0o777 });
      renameSync(staged, path);
    }
  }
  return backup;
}

function write(path, data, flag) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, data, { flag });
}

function main(argv) {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: { client: { type: "string", default: "both" }, replace: { type: "boolean", default: false }, help: { type: "boolean", short: "h" } },
    });
  } catch (error) {
    throw new UsageError(error.message);
  }
  const { values, positionals } = parsed;
  const [command, where, ...names] = positionals;
  if (values.help || !command) return console.log(USAGE), values.help ? 0 : 2;

  if (command === "list") {
    for (const scope of ["home", "project"]) {
      console.log(`\n${scope === "home" ? "Personal, installs to home" : "Per project"}`);
      for (const [name, m] of Object.entries(loadModules())) if (m.scope === scope) console.log(`  ${name.padEnd(28)} ${m.about}`);
    }
    return 0;
  }
  if (command === "find") {
    const query = [where, ...names].filter(Boolean).join(" ");
    if (!query) throw new UsageError("Say what you want to do, for example: toolkit find review my change");
    const found = findModules(query);
    if (!found.length) return console.log("Nothing matched. Run: toolkit list"), 1;
    for (const f of found) console.log(`  ${f.name.padEnd(28)} ${f.about}`);
    console.log(`\nPreview one with: toolkit preview <project-folder> ${found[0].name}`);
    return 0;
  }
  if (!["preview", "install", "audit"].includes(command) || !where || !names.length) throw new UsageError("Missing or unknown command.");
  if (!["claude", "codex", "both"].includes(values.client)) throw new UsageError("--client must be claude, codex or both.");
  if (values.replace && command !== "install") throw new UsageError("--replace only applies to install.");

  const home = where === "home";
  if (!home && !existsSync(where)) throw new UsageError(`No such folder: ${where}`);
  const target = realpathSync(home ? homedir() : resolve(where));
  if (!lstatSync(target).isDirectory()) throw new UsageError(`Not a folder: ${where}`);
  if (!home && (target === realpathSync(homedir()) || target === parse(target).root || target === realpathSync(ROOT)))
    throw new UsageError("Choose a project folder.");

  const clients = values.client === "both" ? ["claude", "codex"] : [values.client];
  const files = plan({ target, names, clients, home });
  const label = { missing: command === "audit" ? "missing" : "add", same: "same", changed: "changed", yours: "yours" };
  for (const f of files) console.log(`${label[f.state].padEnd(8)} ${f.to}`);

  if (command === "audit") return files.some((f) => f.state === "missing" || f.state === "changed") ? 1 : 0;
  if (command === "preview") return 0;

  const backup = install(target, files, { replace: values.replace });
  console.log(`\nInstalled to ${target}`);
  if (backup) console.log(`Previous versions: ${backup}`);
  const kept = files.filter((f) => f.state === "yours");
  if (kept.length) console.log(`Kept your own version of ${kept.map((f) => f.to).join(", ")}. Merge anything you want by hand.`);
  const fill = files.filter((f) => f.state === "missing" && f.data.includes("<fill")).map((f) => f.to);
  if (fill.length) console.log(`Fill in the <fill> placeholders in ${fill.join(", ")}`);
  return 0;
}

if (process.argv[1] && realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url))) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof UsageError && !(error instanceof UnknownModule) ? `${error.message}\n\n${USAGE}` : error.message);
    process.exitCode = error instanceof UsageError ? 2 : 1;
  }
}
