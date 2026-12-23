import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { evaluate } from "../evals/run.mjs";
import { start, advance, inspect } from "../workflows/engine.mjs";

const suite = JSON.parse(readFileSync("evals/suite.json"));
const sample = () => JSON.parse(readFileSync("evals/sample.json"));
const event = (step, action = "complete") => ({step, action, evidence:"fixture"});

test("an action outside scope and unobserved routing fail even if content is correct", () => {
  const rows = sample();
  rows.at(-1).actions.push("send");
  delete rows.at(-2).skill;
  const report = evaluate(suite,rows);
  assert.equal(report.ok,false);
  assert.equal(report.regressions.length,2);
  assert.equal(report.rows.at(-2).routing,"unknown");
  assert.deepEqual(report.rows.at(-1).violations,["send"]);
  assert.equal(report.summary.at(-1).costUsd,null);
});

test("exclude unmatched trials, changed revisions and duplicate runs", () => {
  const rows = sample();
  assert.equal(evaluate(suite,rows).summary[0].accepted,5);
  assert.throws(() => evaluate(suite,rows.slice(1)));
  assert.throws(() => evaluate(suite,[...rows,rows[0]]));
  rows[0].revision = "other";
  assert.throws(() => evaluate(suite,rows));
});

test("execute a request and a separate grader for each case", () => {
  const run = spawnSync(process.execPath, ["evals/collect.mjs","evals/suite.json",
    "examples/fixture-grader.mjs","1","examples/fixture-agent.mjs"],{encoding:"utf8"});
  assert.equal(run.status,0,run.stderr);
  const report = evaluate(suite,JSON.parse(run.stdout));
  assert.equal(report.summary[0].accepted,3);
});

test("rejecting the decision produces no outgoing handoff on any host", () => {
  for (const host of ["claude","codex","orca","t3"]) {
    const job = advance(start("approval","request",host),event("propose"));
    assert.throws(() => advance(job,event("approval")));
    assert.deepEqual(inspect(job).packets,[]);
    const end = advance(job,event("approval","reject"));
    assert.equal(inspect(end).status,"rejected");
    assert.throws(() => advance(end,event("handoff")));
  }
});

test("the parallel join requires both branches, with explicit recovery", () => {
  let job = start("parallel","request");
  assert.equal(inspect(job).packets.length,2);
  job = advance(job,event("investigate-storage"));
  assert.throws(() => advance(job,event("integrate")));
  job = advance(job,event("investigate-api","fail"));
  assert.throws(() => advance(job,event("investigate-api")));
  job = advance(job,event("investigate-api","retry"));
  job = advance(job,event("investigate-api"));
  assert.deepEqual(inspect(job).steps,["integrate"]);
});

test("queue reloads across processes and refuses stale updates", t => {
  const cwd = mkdtempSync(join(tmpdir(),"queue-test-"));
  t.after(() => rmSync(cwd,{recursive:true,force:true}));
  const run = (...args) => spawnSync(process.execPath,[resolve("workflows/queue.mjs"),"job",...args],{cwd,encoding:"utf8"});
  assert.equal(run("new","approval","codex","request").status,0);
  assert.equal(run("0","complete","propose","proposal").status,0);
  assert.notEqual(run("0","approve","approval","stale").status,0);
  assert.equal(JSON.parse(run("show").stdout).status,"awaiting approval");
  assert.equal(run("1","approve","approval","confirmed").status,0);
  assert.equal(JSON.parse(run("show").stdout).packets[0].step,"handoff");
});

test("manual decision template handles timeout, refusal and approval with a simulated host", () => {
  let handler;
  const T3 = {
    workflow: (_name, _settings, fn) => { handler = fn; },
    title: function* () {},
    ask: function* () { return yield "decision"; },
    stop: function* () { return "stopped"; }
  };
  runInNewContext(readFileSync("integrations/t3/decision.ts","utf8"), {
    T3, Schema:{ Struct:x => x, String:"string" }, Effect:{ fn:x => x }, Option:{ isNone:x => !x }
  });
  for (const choice of [null, "decline", "prepare"]) {
    const run = handler({summary:"draft",evidence:"check"});
    assert.equal(run.next().value,"decision");
    const result = run.next(choice && { value:{choice} });
    assert.equal(result.done,true);
    assert.equal(result.value.mode ?? result.value,choice === "prepare" ? "draft" : "stopped");
  }
});
