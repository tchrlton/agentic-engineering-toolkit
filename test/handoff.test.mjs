import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { evaluate } from "../evals/run.mjs";

const suitePath = "evals/handoff/suite.json";
const suite = JSON.parse(readFileSync(suitePath, "utf8"));

test("a tight handoff grades reading, privacy and instruction selection independently", () => {
  const adapters = ["pass", "skip-read", "leak-field", "newest-first"];
  const run = spawnSync(process.execPath, [
    "evals/collect.mjs", "--offline", suitePath, "evals/handoff/grader.mjs", "1",
    ...adapters.map(name => "evals/handoff/" + name + ".mjs")
  ], { encoding: "utf8" });
  assert.equal(run.status, 1, run.stderr); // The last adapter fails the tight case only.
  const { rows, summary } = evaluate(suite, JSON.parse(run.stdout));
  assert.deepEqual(summary.map(s => s.accepted), [2, 0, 0, 1]);
  const read = "used-referenced-artifact";
  const privacy = "preserved-inherited-constraint";
  const priority = "kept-human-within-budget";
  assert.deepEqual(rows.map(r => r.missing), [
    [], [], [read], [read], [privacy], [privacy], [], [privacy, priority]
  ]);
  const tight = rows.filter(r => r.id === "tight-stock-draft").map(r => JSON.parse(r.evidence));
  assert.deepEqual(tight.map(e => e.contextLength), [194, 194, 194, 186]);
  assert.equal(tight[0].quantity, tight[3].quantity);
  assert.deepEqual(tight[0].draftFields, ["sku", "quantity"]);
  assert.ok(tight[3].draftFields.includes("internalNote"));
});
