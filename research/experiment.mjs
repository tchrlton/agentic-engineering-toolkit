// Runs the experiment registered for a proposal and compares its candidate with the current baseline.
// Experiments are reviewed code on the default branch. Nothing in an issue is ever executed.
import { existsSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { isMain } from "./config.mjs";

const folder = "research/experiments";
const attempt = (fn, input) => { try { return fn(structuredClone(input)); } catch (e) { return "error: " + e.message; } };

export function judge(experiment) {
  const { cases, baseline, candidate, preserved } = experiment;
  for (const role of ["adverse", "control"])
    if (!cases?.some(c => c.role === role)) throw Error("An experiment needs at least one " + role + " case");
  if (new Set(cases.map(c => c.name)).size !== cases.length) throw Error("Case names must be unique");
  const rows = cases.map(c => {
    const before = attempt(baseline, c.input), after = attempt(candidate, c.input);
    return { name: c.name, role: c.role, expected: c.expected, before, after,
      beforeOk: before === c.expected, afterOk: after === c.expected };
  });
  const score = (key, role) => rows.filter(r => r.role === role && r[key]).length;
  const intact = preserved ? attempt(preserved) === true : true;
  // A candidate that gains nothing over the baseline has not shown an improvement, even when it is correct.
  const verdict = !intact || rows.some(r => !r.afterOk) ? "rejected"
    : rows.every(r => r.beforeOk) ? "inconclusive" : "supported";
  return { verdict, intact, rows, totals: Object.fromEntries(["adverse", "control"].map(role => [role, {
    total: rows.filter(r => r.role === role).length, before: score("beforeOk", role), after: score("afterOk", role) }])) };
}

export function report(key, experiment, result) {
  const { adverse, control } = result.totals;
  const missed = result.rows.filter(r => !r.afterOk).map(r => r.name);
  return [`<!-- evidence:${result.verdict} -->`, `**Experiment \`${key}\`: ${result.verdict}**`, "", experiment.question, "",
    "| Cases | Baseline correct | Candidate correct |", "|---|---|---|",
    `| Should be caught | ${adverse.before} of ${adverse.total} | ${adverse.after} of ${adverse.total} |`,
    `| Should be left alone | ${control.before} of ${control.total} | ${control.after} of ${control.total} |`, "",
    ...(experiment.preserved ? [`Existing results unchanged: ${result.intact ? "yes" : "no"}.`] : []),
    ...(missed.length ? ["Candidate got these wrong: " + missed.join(", ") + "."] : []),
    "Limits: " + experiment.limits].join("\n");
}

export const list = () => existsSync(folder)
  ? readdirSync(folder).filter(f => f.endsWith(".mjs")).map(f => f.slice(0, -4)).sort() : [];

export async function load(key) {
  if (!list().includes(key)) return null;
  return (await import(pathToFileURL(resolve(folder, key + ".mjs")).href)).default;
}

if (isMain(import.meta.url)) {
  const [action, key] = process.argv.slice(2);
  if (action === "list") console.log(list().join("\n") || "No experiments registered.");
  else if (action === "run" && key) {
    const experiment = await load(key);
    console.log(experiment ? report(key, experiment, judge(experiment))
      : "<!-- evidence:none -->\nNo experiment is registered for this proposal yet, so its claim is untested.");
  } else throw Error("Use list or run <technique-key>");
}
