import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { compare } from "../evals/compare.mjs";
const suite = JSON.parse(readFileSync("evals/suite.json"));
const runs = JSON.parse(readFileSync("evals/sample.json"));

test("reliable-case comparison keeps attempts together and reverses direction", () => {
  const report = compare(suite,runs);
  assert.equal(report.total,3);
  assert.equal(report.wins,1);
  assert.equal(report.reliableRateChange,1/3);
  const opposite = compare(suite,[...runs].reverse());
  assert.equal(opposite.losses,1);
  assert.equal(opposite.reliableRateChange,-1/3);
  assert.throws(() => compare(suite,runs.slice(1)));
  assert.throws(() => compare(suite,runs.filter(r => r.variant === "candidate")));
});

test("identical variants produce no estimated difference", () => {
  const tied = runs.filter(r => r.variant === "baseline");
  const result = compare(suite,[...tied,...tied.map(r=>({...r,variant:"repeat"}))]);
  assert.deepEqual(result.bootstrapRange95,[0,0]);
});
