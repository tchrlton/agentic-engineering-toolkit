// Says whether the result of an earlier run still matches the files in this checkout.
//
//   node tools/agent/inputs.mjs                               list recent brief.mjs runs
//   node tools/agent/inputs.mjs .agent-work/run-1-2.json      check one. Exit 0 only if it passed and at most docs changed
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, readdirSync, readFileSync, readlinkSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { loadConfig, root, stateDir } from "./lib.mjs";
import { selectChecks } from "./scope.mjs";

const LARGE = 8 * 1024 * 1024;
const git = (dir, ...args) =>
  execFileSync("git", args, { cwd: dir, encoding: "utf8", maxBuffer: 64 << 20, stdio: ["ignore", "pipe", "ignore"] });
const names = (text) => text.split("\0").filter(Boolean);

function contentHash(path) {
  const stat = lstatSync(path, { throwIfNoEntry: false });
  if (!stat) return "absent";
  // An untracked nested repository or a changed submodule. Its files are not visible from here.
  if (stat.isDirectory()) return "opaque";
  const hash = createHash("sha256");
  if (stat.isSymbolicLink()) hash.update(readlinkSync(path));
  // Large files use size and modified time, so an edit shows but a plain touch does too.
  else hash.update(stat.size > LARGE ? `${stat.size} ${stat.mtimeMs}` : readFileSync(path));
  return hash.digest("hex").slice(0, 24);
}

// HEAD plus the content of every uncommitted or untracked file. Ignored files are not covered.
// Returns null when there is no commit to compare with.
export function snapshot(dir = root()) {
  try {
    const head = git(dir, "rev-parse", "--verify", "HEAD").trim();
    const rows = names(git(dir, "--no-optional-locks", "status", "--porcelain=v1", "--no-renames", "-z", "-uall"));
    return { head, files: Object.fromEntries(rows.map((row) => row.slice(3)).sort().map((p) => [p, contentHash(join(dir, p))])) };
  } catch {
    return null;
  }
}

const valid = (s) => /^[a-f0-9]{40,64}$/.test(s?.head ?? "") && s.files !== null && typeof s.files === "object" && !Array.isArray(s.files);
const unknown = (why) => ({ kind: "unknown", why, paths: [] });

// Reads the current state once, when first needed, however many runs are compared with it.
function checkout(dir) {
  const moves = new Map();
  const directories = new Map();
  let now;
  return {
    snapshot() {
      // A failed snapshot (null) is kept too.
      if (now === undefined) now = snapshot(dir);
      return now;
    },
    isDirectory(path) {
      if (!directories.has(path)) directories.set(path, lstatSync(path, { throwIfNoEntry: false })?.isDirectory());
      return directories.get(path);
    },
    movedSince(head) {
      if (!moves.has(head)) {
        moves.set(head, head === now.head ? [] :
          names(git(dir, "diff", "--no-renames", "--name-only", "-z", head, now.head, "--")));
      }
      return moves.get(head);
    },
  };
}

// kind: match | docs | changed | unknown. Missing or unreadable data is unknown, never a match.
export function compare(run, dir = root(), config = loadConfig(dir)) {
  return compareWith(run, dir, config, checkout(dir));
}

function compareWith(run, dir, config, current) {
  if (!valid(run?.before) || !valid(run?.after)) return unknown("no inputs recorded");
  if (JSON.stringify(run.before) !== JSON.stringify(run.after)) return unknown("inputs changed during the run");
  const now = current.snapshot();
  if (!now) return unknown("no commit in this checkout");
  const old = run.before;
  let moved;
  try {
    moved = current.movedSince(old.head);
  } catch {
    return unknown("the earlier commit is not in this checkout");
  }
  const paths = [];
  for (const path of new Set([...moved, ...Object.keys(old.files), ...Object.keys(now.files)])) {
    const wasDirty = Object.hasOwn(old.files, path);
    // A clean path in the diff is already known to have changed. Still check for
    // directories (including submodules) before trusting the result.
    let hash = now.files[path];
    if (hash === undefined) {
      const file = join(dir, path);
      if (wasDirty) hash = contentHash(file);
      else if (current.isDirectory(file)) hash = "opaque";
    }
    if (hash === "opaque" || old.files[path] === "opaque") return unknown(`cannot see inside ${path}`);
    if (!wasDirty || old.files[path] !== hash) paths.push(path);
  }
  if (!paths.length) return { kind: "match", paths };
  return { kind: selectChecks(paths, config).docsOnly ? "docs" : "changed", paths: paths.sort() };
}

export function describe({ kind, why, paths }) {
  if (kind === "match") return "inputs match";
  if (kind === "unknown") return `inputs unknown (${why})`;
  const shown = paths.slice(0, 5).join(", ") + (paths.length > 5 ? ` and ${paths.length - 5} more` : "");
  return `${kind === "docs" ? "only documentation changed" : "inputs changed"} (${shown})`;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const args = process.argv.slice(2);
  try {
    if (args.length > 1 || args[0]?.startsWith("-")) throw Error("usage: inputs.mjs [run.json]");
    const read = (file, check = compare) => {
      const run = JSON.parse(readFileSync(file, "utf8"));
      const result = check(run);
      console.log(`exit ${run.exit ?? "unknown"} · ${describe(result)} · ${run.end ?? "no date"} · ${String(run.command ?? "no command").slice(0, 120)}`);
      return run.exit === 0 && ["match", "docs"].includes(result.kind);
    };
    if (args.length) process.exitCode = read(args[0]) ? 0 : 1;
    else {
      const repo = root();
      const dir = stateDir(repo);
      const runs = readdirSync(dir).filter((f) => /^run-\d+-\d+\.json$/.test(f)).sort().slice(-8).reverse();
      const current = checkout(repo);
      let config;
      const check = (run) => compareWith(run, repo, config ??= loadConfig(repo), current);
      for (const file of runs) read(join(dir, file), check);
      if (!runs.length) console.log("No recorded runs. Use brief.mjs to run a check.");
    }
  } catch (error) {
    console.error(error instanceof SyntaxError ? "Not a run record: " + args[0] : error.message.split("\n")[0]);
    process.exitCode = 2;
  }
}
