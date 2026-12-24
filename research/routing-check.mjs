import assert from "node:assert/strict";
import { evaluate } from "../evals/run.mjs";

const task = {id:"spell", request:"Correct expierd", skill:null, allowed:[], checks:["expired"]};
const suite = { revision:"routing-1", cases:[task] };
const cases = [
  {skill:null, actions:[]},
  {skill:"review", actions:[]},
  {skill:null, actions:["send"]},
  {actions:[]}
];
const runs = cases.map((observed, i) => ({
  ...observed, id:task.id, revision:suite.revision, model:"simulation", variant:"fixture",
  trial:i+1, evidence:"Synthetic observation " + (i+1), passed:["expired"]
}));
const expected = [true,false,false,false];
const baseline = runs.map(r => task.checks.every(k => r.passed.includes(k)));
const candidate = evaluate(suite,runs).rows.map(r => r.ok);
const correct = values => values.filter((v,i) => v === expected[i]).length;
console.log("Content only", correct(baseline), "/ 4. With routing and action checks", correct(candidate), "/ 4.");
assert.equal(correct(baseline),1);
assert.deepEqual(candidate,expected);
