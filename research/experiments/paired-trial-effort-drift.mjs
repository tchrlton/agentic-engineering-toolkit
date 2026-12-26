import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { effortCheck, evaluate } from "../../evals/run.mjs";

const read = name => JSON.parse(readFileSync(new URL("../../evals/" + name, import.meta.url), "utf8"));
const suite = read("suite.json"), sample = read("sample.json");
const last = sample.at(-1).variant;
const targets = sample.flatMap((r, i) => r.variant === last ? [i] : []);
const rows = pick => sample.map((r, i) => ({ ...r, effort: pick(r, i) }));
const scores = ({ effort, rows, ...report }) => ({ ...report, rows: rows.map(({ effort, ...r }) => r) });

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
  // Scoring alone has no opinion on effort, so accepting the records means it reports no problem.
  baseline: ({ records }) => { evaluate(suite, records); return "clear"; },
  // The check now ships in the runner, so this tests the real one.
  candidate: ({ records, variable }) => effortCheck(records, variable),
  preserved: () => isDeepStrictEqual(scores(evaluate(suite, sample)), scores(evaluate(suite, rows(() => "low")))),
  limits: "Synthetic records only. This shows the check separates these cases. It does not show how often real trials drift, or that requested effort equals actual computation."
};
