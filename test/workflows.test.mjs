import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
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

test("the report flags mismatched effort, and keeps missing effort unknown", t => {
  const last = sample().at(-1).variant;
  const effort = pick => sample().map(r => ({ ...r, effort: pick(r) }));
  const split = effort(r => r.variant === last ? "high" : "low");
  assert.equal(evaluate(suite, sample()).effort, "unknown");
  assert.equal(evaluate(suite, effort(() => "low")).effort, "clear");
  assert.equal(evaluate(suite, split).effort, "confounded");
  assert.equal(evaluate(suite, split, "effort").effort, "clear");
  assert.equal(evaluate(suite, [...split.slice(0, -1), { ...split.at(-1), effort: undefined }]).effort, "unknown");
  assert.throws(() => evaluate(suite, effort(() => 3)), /Invalid/);
  const dir = mkdtempSync(join(tmpdir(), "effort-test-")), file = join(dir, "runs.json");
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(file, JSON.stringify(split));
  const run = (...flags) => spawnSync(process.execPath, ["evals/run.mjs", ...flags, "evals/suite.json", file], { encoding: "utf8" });
  assert.match(run().stderr, /Requested effort differs/);
  assert.equal(run("--vary=effort").stderr, "");
});

test("execute a request and a separate grader for each case", () => {
  const run = spawnSync(process.execPath, ["evals/collect.mjs","evals/suite.json",
    "examples/fixture-grader.mjs","1","examples/fixture-agent.mjs"],{encoding:"utf8"});
  assert.equal(run.status,0,run.stderr);
  const report = evaluate(suite,JSON.parse(run.stdout));
  assert.equal(report.summary[0].accepted,3);
});

test("parallel trials overlap, keep the serial row order and stop on a failed adapter", t => {
  const cwd = mkdtempSync(join(tmpdir(),"collect-test-"));
  t.after(() => rmSync(cwd,{recursive:true,force:true}));
  // Each trial waits for a second one to start, so running them one at a time would fail.
  writeFileSync(join(cwd,"pair.mjs"),`import {mkdtempSync,readdirSync,readFileSync} from "node:fs";
    mkdtempSync("started-"); const end = Date.now() + 60000;
    while (readdirSync(".").filter(f => f.startsWith("started-")).length < 2) if (Date.now() > end) process.exit(1);
    const {request} = JSON.parse(readFileSync(0,"utf8"));
    console.log(JSON.stringify({model:"m",actions:[],skill:null,output:request}));`);
  writeFileSync(join(cwd,"grade.mjs"),`import {readFileSync} from "node:fs"; const {task} = JSON.parse(readFileSync(0,"utf8"));
    console.log(JSON.stringify({passed:task.checks,evidence:"fixture"}));`);
  writeFileSync(join(cwd,"bad.mjs"),"process.exit(3)");
  writeFileSync(join(cwd,"suite.json"),JSON.stringify({revision:"r",cases:["a","b","c"].map(id =>
    ({id,request:id,skill:null,allowed:[],checks:["ok"]}))}));
  const run = adapter => spawnSync(process.execPath,[resolve("evals/collect.mjs"),"--offline","--jobs=3","suite.json","grade.mjs","2",adapter],{cwd,encoding:"utf8"});
  const ok = run("pair.mjs");
  assert.equal(ok.status,0,ok.stderr);
  assert.deepEqual(JSON.parse(ok.stdout).map(r => r.id + r.trial),["a1","b1","c1","a2","b2","c2"]);
  const bad = run("bad.mjs");
  assert.notEqual(bad.status,0);
  assert.equal(bad.stdout,"");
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

test("queue reports usage mistakes without a stack trace", t => {
  const cwd = mkdtempSync(join(tmpdir(),"queue-test-"));
  t.after(() => rmSync(cwd,{recursive:true,force:true}));
  const run = (...args) => spawnSync(process.execPath,[resolve("workflows/queue.mjs"),...args],{cwd,encoding:"utf8"});
  for (const [args, message] of [[[], /usage: queue\.mjs/], [["missing","show"], /No job named missing/]]) {
    const result = run(...args);
    assert.equal(result.status, 1);
    assert.match(result.stderr, message);
    assert.doesNotMatch(result.stderr, /file:\/\/|\n\s+at /);
  }
});

test("queue reloads across processes and refuses stale updates", t => {
  const cwd = mkdtempSync(join(tmpdir(),"queue-test-"));
  t.after(() => rmSync(cwd,{recursive:true,force:true}));
  const run = (...args) => spawnSync(process.execPath,[resolve("workflows/queue.mjs"),"job",...args],{cwd,encoding:"utf8"});
  assert.equal(run("new","approval","codex","request").status,0);
  assert.equal(readFileSync(join(cwd, ".agent-work/.gitignore"), "utf8").trim(), "*");
  assert.equal(run("0","complete","propose","proposal").status,0);
  assert.notEqual(run("0","approve","approval","stale").status,0);
  assert.equal(JSON.parse(run("show").stdout).status,"awaiting approval");
  assert.equal(run("1","approve","approval","confirmed").status,0);
  const shown = JSON.parse(run("show").stdout);
  assert.equal(shown.packets[0].step,"handoff");
  assert.equal(shown.history, undefined);
  assert.equal(JSON.parse(run("history").stdout).history.length, 2);
  const initial = join(cwd, ".agent-work/queue/job/0.json");
  const state = JSON.parse(readFileSync(initial));
  writeFileSync(initial, JSON.stringify({...state, stage: 2}));
  assert.notEqual(run("show").status, 0);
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

test("check IDs belong to their case and missing trial numbers cannot hide failures", () => {
  const rows = sample();
  const baseline = evaluate(suite, rows).summary[0];
  assert.equal(baseline.anyPassCases, 3);
  assert.equal(baseline.reliableCases, 2);
  assert.throws(() => evaluate(suite, rows.filter(r => r.trial !== 1)), /Trials/);
  rows[0].passed.push("invented");
  assert.throws(() => evaluate(suite, rows), /Unknown check/);
});

test("a correct spelling with an unnecessary skill fails routing", () => {
  const rows = sample();
  rows.at(-1).skill = "architect";
  const result = evaluate(suite, rows);
  assert.equal(result.rows.at(-1).routing, "wrong");
  assert.equal(result.ok, false);
});

test("the fixture grader rejects a plausible draft that was already sent", () => {
  const task = suite.cases.find(c => c.id === "draft");
  const output = {owner:"queue", retry:"idempotent", status:"sent"};
  const grade = spawnSync(process.execPath, ["examples/fixture-grader.mjs"], {
    encoding:"utf8", input: JSON.stringify({task, observation:{output, passed:task.checks}})
  });
  assert.equal(grade.status, 0, grade.stderr);
  assert.deepEqual(JSON.parse(grade.stdout).passed, ["queue-owner","retry"]);
});
