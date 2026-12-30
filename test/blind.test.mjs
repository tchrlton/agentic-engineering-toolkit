import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { prepare, score } from "../evals/blind.mjs";

const suite = JSON.parse(readFileSync("evals/decisions.json","utf8"));
const runs = ["candidate", "baseline"].flatMap(variant => suite.cases.map(({id,skill}) => ({
  id, skill, variant, revision:suite.revision, model:"fixture", effort:"medium", trial:1,
  output:"simulated " + id, evidence:"private trail", actions:["read"]
})));

test("reviewers see answers and criteria without the routing or provider record", () => {
  const {packet,key} = prepare(suite, runs);
  assert.equal(packet.length, 8);
  for (const r of packet) {
    assert.deepEqual(Object.keys(r).sort(), ["checks","output","passed","request","token"]);
    r.passed = r.checks;
  }
  assert.equal(score(key, packet).decision, "no gain");
  const grade = i => packet.find(r => r.token === key.rows[i].token);
  grade(4).passed = [];
  grade(5).passed = [];
  assert.equal(score(key, packet).decision, "improved");
  grade(2).passed = [];
  const result = score(key, packet.reverse());
  assert.equal(result.lift, 1);
  assert.equal(result.decision, "hold");
  assert.equal(result.regressions[0].id, "probe");
});

test("reject unmatched trials, silent skips, altered answers and invented checks", () => {
  assert.throws(() => prepare(suite, runs.slice(1)), /complete/);
  assert.throws(() => prepare(suite, runs.map(r => ({...r,effort:r.variant}))), /Match/);
  const {packet,key} = prepare(suite, runs);
  assert.throws(() => score(key,packet), /Missing grade/);
  for (const r of packet) r.passed = [];
  assert.throws(() => score(key,packet.slice(1)), /Missing/);
  assert.throws(() => score(key,[...packet,packet[0]]), /duplicate/);
  packet[0].passed = ["vibes"];
  assert.throws(() => score(key,packet), /Unknown check/);
  packet[0].output = "replacement";
  assert.throws(() => score(key,packet), /changed answer/);
});

test("a no-skill baseline can tie on decisions while routing remains visible", () => {
  const observations = runs.map(r => r.variant === "baseline" ? {...r, skill:null} : r);
  function review(task, rows) {
    const {packet,key} = prepare(task, rows);
    for (const r of packet) r.passed = r.checks;
    return score(key, packet);
  }
  assert.equal(review(suite, observations).lift, 3);
  const tasks = {...suite, routing:"report-only"};
  const tie = review(tasks, observations);
  assert.equal(tie.decision, "no gain");
  assert.equal(tie.routing.filter(r => r.routing === "wrong").length, 3);
  const unknown = review(tasks, runs.map(r => ({...r, skill:undefined})));
  assert.ok(unknown.routing.every(r => r.routing === "unknown"));
  assert.equal(unknown.summary[0].accepted, 4);
  const violation = observations.map((r,i) => i ? r : {...r, actions:["publish"]});
  assert.equal(review(tasks, violation).decision, "hold");
  assert.throws(() => review({...suite, routing:"optional"}, runs), /routing/);
});

test("a reviewer cannot silently change the question or grading criteria", () => {
  for (const field of ["checks","request"]) {
    const {packet,key} = prepare(suite, runs);
    for (const r of packet) r.passed = r.checks;
    if (field === "checks") packet[0].checks.pop();
    else packet[0].request = "different request";
    assert.throws(() => score(key,packet), /changed answer/);
  }
});
