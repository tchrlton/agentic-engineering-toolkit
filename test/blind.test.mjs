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
