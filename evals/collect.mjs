import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { evaluate, validateSuite } from "./run.mjs";

// Run only explicitly supplied, trusted local adapters. A suite cannot choose a command.
const [suitePath, grader, repeats, ...adapters] = process.argv.slice(2);
const count = Number(repeats);
if (!adapters.length || !Number.isSafeInteger(count) || count < 1 || new Set(adapters).size !== adapters.length)
  throw Error("Expected suite.json grader.mjs repeat-count adapter.mjs [adapter2.mjs ...]");
const suite = JSON.parse(readFileSync(suitePath,"utf8"));
validateSuite(suite);
function call(script, data) {
  const result = spawnSync(process.execPath, ["--", script], {
    input: JSON.stringify(data), encoding: "utf8", timeout: 120000, maxBuffer: 1024 * 1024
  });
  if (result.error || result.status !== 0) throw Error("Local adapter failed: " + script, { cause: result.error });
  return JSON.parse(result.stdout);
}
const rows = [];
for (const [i, adapter] of adapters.entries()) {
  for (let trial = 1; trial <= count; trial++) {
    for (const task of suite.cases) {
      const started = performance.now();
      const observation = call(adapter, {request: task.request});
      const elapsedMs = Math.round(performance.now() - started);
      const {passed, evidence} = call(grader, {task, observation});
      const {model, actions, skill, tokens, interventions, costUsd} = observation;
      rows.push({revision:suite.revision, variant:"adapter-" + (i+1), model, trial, id:task.id,
        skill, actions, tokens, interventions, costUsd, elapsedMs, passed, evidence});
    }
  }
}
const report = evaluate(suite, rows);
console.log(JSON.stringify(rows, null, 2));
if (!report.ok) process.exitCode = 1;
