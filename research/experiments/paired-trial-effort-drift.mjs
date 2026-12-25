import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { evaluate } from "../../evals/run.mjs";

const read = name => JSON.parse(readFileSync(new URL("../../evals/" + name, import.meta.url), "utf8"));
const suite = read("suite.json"), sample = read("sample.json");
const last = sample.at(-1).variant;
const targets = sample.flatMap((r, i) => r.variant === last ? [i] : []);
const rows = pick => sample.map((r, i) => ({ ...r, effort: pick(r, i) }));
const without = ({ effort, ...r }) => r;

function preflight(records, variable) {
  if (records.some(r => !r.effort)) return "unknown";
  const efforts = Map.groupBy(records, r => r.variant).values().map(g => new Set(g.map(r => r.effort))).toArray();
  if (efforts.some(s => s.size > 1)) return "confounded";
  return variable !== "effort" && new Set(records.map(r => r.effort)).size > 1 ? "confounded" : "clear";
}

export default {
  question: "Can a comparison of two workflows hide a change in requested reasoning effort?",
  cases: [
    ...targets.map((target, n) => ({ name: "one changed row " + (n + 1), role: "adverse", expected: "confounded",
      input: { variable: "workflow", records: rows((_, i) => i === target ? "high" : "low") } })),
    { name: "whole variant changed", role: "adverse", expected: "confounded",
      input: { variable: "workflow", records: rows(r => r.variant === last ? "high" : "low") } },
    { name: "effort not recorded", role: "adverse", expected: "unknown",
      input: { variable: "workflow", records: sample } },
    { name: "matched effort", role: "control", expected: "clear",
      input: { variable: "workflow", records: rows(() => "low") } },
    { name: "effort is the declared variable", role: "control", expected: "clear",
      input: { variable: "effort", records: rows(r => r.variant === last ? "high" : "low") } }
  ],
  // The current runner has no opinion on effort, so accepting the records means it reports no problem.
  baseline: ({ records }) => { evaluate(suite, records); return "clear"; },
  candidate: ({ records, variable }) => preflight(records, variable),
  preserved: () => {
    const before = evaluate(suite, sample), after = evaluate(suite, rows(() => "low"));
    return isDeepStrictEqual(before, { ...after, rows: after.rows.map(without) });
  },
  limits: "Synthetic records only. This shows the check separates these cases. It does not show how often real trials drift, or that requested effort equals actual computation."
};
