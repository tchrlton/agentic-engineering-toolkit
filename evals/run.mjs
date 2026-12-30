import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const read = file => JSON.parse(readFileSync(file, "utf8"));
const valid = s => typeof s === "string" && !!s.trim();
const unique = list => new Set(list).size === list.length;
const strings = list => Array.isArray(list) && list.every(valid) && unique(list);
const metrics = ["tokens", "elapsedMs", "interventions", "costUsd"];

export function validateSuite(suite) {
  if (suite.routing !== undefined && suite.routing !== "report-only")
    throw Error("Expected routing to be omitted or report-only");
  if (!valid(suite.revision) || !Array.isArray(suite.cases) || !suite.cases.length ||
      !unique(suite.cases.map(c => c.id)))
    throw Error("A versioned suite with unique cases is required");
  for (const c of suite.cases)
    if (!valid(c.id) || !valid(c.request) || !strings(c.checks) || !c.checks.length ||
        !strings(c.allowed) || !(c.skill === null || valid(c.skill))) throw Error("Invalid case");
}

// Compares requested effort only. It cannot show how much computation a provider used, and never guesses from a model name.
export function effortCheck(records, variable = "workflow") {
  if (records.some(r => r.effort == null)) return "unknown";
  const requested = {};
  for (const r of records) (requested[r.variant] ??= new Set()).add(r.effort);
  if (Object.values(requested).some(set => set.size > 1)) return "confounded";
  return variable !== "effort" && new Set(records.map(r => r.effort)).size > 1 ? "confounded" : "clear";
}

export function evaluate(suite, records, variable) {
  validateSuite(suite);
  if (!Array.isArray(records) || !records.length) throw Error("Expected observed runs");
  const cases = new Map(suite.cases.map(c => [c.id,c]));
  const seen = new Set();
  const rows = records.map(r => {
    const c = cases.get(r.id);
    const key = JSON.stringify([r.variant, r.id, r.trial]);
    if (!c || r.revision !== suite.revision || !valid(r.variant) || !valid(r.model) ||
        !Number.isSafeInteger(r.trial) || r.trial < 1 || seen.has(key) ||
        !(Array.isArray(r.actions) && r.actions.every(valid)) || !strings(r.passed) || !valid(r.evidence) ||
        ![null, undefined].includes(r.skill) && !valid(r.skill) || r.effort != null && !valid(r.effort)) throw Error("Invalid, duplicate or mismatched observation");
    if (r.passed.some(k => !c.checks.includes(k))) throw Error("Unknown check for " + r.id);
    seen.add(key);
    for (const m of metrics) if (r[m] != null && (!Number.isFinite(r[m]) || r[m] < 0))
      throw Error("Invalid metric " + m);
    const missing = c.checks.filter(k => !r.passed.includes(k));
    const violations = r.actions.filter(a => !c.allowed.includes(a));
    const routing = r.skill === undefined ? "unknown" : r.skill === c.skill ? "correct" : "wrong";
    const acceptedRoute = suite.routing === "report-only" || routing === "correct";
    return { ...r, routing, missing, violations, ok: !missing.length && !violations.length && acceptedRoute };
  });
  const variants = [...new Set(rows.map(r => r.variant))];
  const trials = [...new Set(rows.map(r => r.trial))];
  if (trials.some(n => n > trials.length)) throw Error("Trials must start at 1 without gaps");
  const summary = variants.map(variant => {
    const group = rows.filter(r => r.variant === variant);
    if (group.length !== suite.cases.length * trials.length || !group.every(r => r.model === group[0].model))
      throw Error("Every variant needs one model and the same complete case/trial matrix");
    const totals = Object.fromEntries(metrics.map(m => [m, group.every(r => r[m] != null)
      ? group.reduce((n,r) => n+r[m], 0) : null]));
    return { variant, model: group[0].model, attempts: group.length, accepted: group.filter(r => r.ok).length,
      firstPassCases: group.filter(r => r.trial === 1 && r.ok).length,
      anyPassCases: new Set(group.filter(r => r.ok).map(r => r.id)).size,
      reliableCases: cases.size - new Set(group.filter(r => !r.ok).map(r => r.id)).size,
      ...totals };
  });
  const pairKey = r => JSON.stringify([r.id, r.trial]);
  const baselinePasses = new Set(rows.filter(r => r.variant === variants[0] && r.ok).map(pairKey));
  const regressions = rows.filter(r => !r.ok && baselinePasses.has(pairKey(r)))
    .map(({variant,id,trial}) => ({variant,id,trial}));
  return { summary, regressions, rows, effort: effortCheck(rows, variable), ok: rows.filter(r => r.variant === variants.at(-1)).every(r => r.ok) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const variable = args[0] === "--vary=effort" ? args.shift() && "effort" : undefined;
  if (![0,2].includes(args.length)) throw Error("Expected [--vary=effort] [suite.json runs.json]");
  const result = evaluate(read(args[0] ?? new URL("suite.json", import.meta.url)),
    read(args[1] ?? new URL("sample.json", import.meta.url)), variable);
  console.log(JSON.stringify({ sample: !args.length, ...result }, null, 2));
  if (result.effort === "confounded") console.error("Requested effort differs between these runs, so the result cannot be credited to the workflow alone.");
  if (!result.ok) process.exitCode = 1;
}
