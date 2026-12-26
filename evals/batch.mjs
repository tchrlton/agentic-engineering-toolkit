// One private checkpoint per live batch. A reservation survives a crash or failed grade.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { stateDir } from "../tools/lib.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
export const builtIn = name => join(root, "evals", "live", name + ".mjs");
const read = path => readFileSync(path, "utf8");
const digest = value => createHash("sha256").update(value).digest("hex");

export function fingerprint(suite, grader, adapters, count) {
  const files = [grader, ...adapters];
  const { EVAL_MODEL, EVAL_EFFORT, EVAL_SHELL, EVAL_BASE } = process.env;
  let base = EVAL_BASE;
  if (adapters.includes(builtIn("baseline"))) {
    base = execFileSync("git", ["rev-parse", "--verify", "--end-of-options", (base || "origin/main") + "^{commit}"],
      { cwd: root, encoding: "utf8" }).trim();
    process.env.EVAL_BASE = base; // Freeze a moving ref for all children of this collector.
  }
  if (adapters.includes(builtIn("candidate"))) {
    files.push(join(root, "toolkit.json"));
    for (const dir of ["bin", "instructions", "starter", "tools", "workflow", "guardrails", "skills"]) {
      for (const entry of readdirSync(join(root, dir), { recursive: true, withFileTypes: true }))
        if (entry.isFile()) files.push(join(entry.parentPath, entry.name));
    }
  }
  if (adapters.some(path => [builtIn("baseline"), builtIn("candidate")].includes(path)))
    files.push(builtIn("agent"), builtIn("fixture"));
  return digest(JSON.stringify([suite, count, EVAL_MODEL, EVAL_EFFORT, EVAL_SHELL, base,
    files.map(path => [path, digest(read(path))])]));
}

export function openBatch(resume, signature, preview) {
  const dir = resume ? resolve(resume) : preview ? null : mkdtempSync(join(stateDir(process.cwd()), "eval-"));
  const file = dir && join(dir, "batch.json");
  const lock = dir && join(dir, "active");
  if (!preview) writeFileSync(lock, String(process.pid), { flag: "wx", mode: 0o600 });
  const close = () => { if (!preview) rmSync(lock); };
  try {
    const batch = resume ? JSON.parse(read(file)) : { signature, attempts: [], completed: {} };
    if (batch.signature !== signature) throw Error("Batch inputs changed. Start a new comparison.");
    function save() {
      writeFileSync(file + ".tmp", JSON.stringify(batch) + "\n", { mode: 0o600 });
      renameSync(file + ".tmp", file);
    }
    return { dir, batch, save, close };
  } catch (error) {
    close();
    throw error;
  }
}

// Take only counters. Never serialize a provider event, request, output or error.
export const tokenFields = ["input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens", "output_tokens"];
export function usageOf(usage) {
  const counters = tokenFields.filter(k => Number.isSafeInteger(usage?.[k]) && usage[k] >= 0);
  return counters.length ? Object.fromEntries(counters.map(k => [k, usage[k]])) : undefined;
}

export function usageSummary(attempts) {
  const totals = {};
  for (const key of tokenFields) {
    const measured = attempts.filter(a => a.usage?.[key] != null);
    totals[key] = { measured: measured.length,
      total: measured.length ? measured.reduce((n, a) => n + a.usage[key], 0) : null };
  }
  return { attempts: attempts.length, totals };
}
