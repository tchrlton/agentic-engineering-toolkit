import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { install, plan } from "../bin/toolkit.mjs";
import { packet } from "../integrations/packet.mjs";
import { readTrace, routing } from "../evals/live/agent.mjs";

const collect = resolve("evals/collect.mjs"), gate = resolve("tools/usage.mjs");
const read = file => JSON.parse(readFileSync(file, "utf8"));
const provider = `import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
const {request} = JSON.parse(readFileSync(0,"utf8"));
appendFileSync("calls", request + "\\n");
if (existsSync("hold")) {
  writeFileSync("ready", "");
  const until = Date.now() + 20000;
  while (existsSync("hold") && Date.now() < until) await delay(25);
}
const usage = {input_tokens:2,cache_creation_input_tokens:3,cache_read_input_tokens:5,output_tokens:7,extra:"PRIVATE"};
if (request === "a" && existsSync("wait-for-stop")) {
  const until = Date.now() + 10000;
  while (!existsSync(process.env.AGENT_USAGE_DIR + "/stopped") && Date.now() < until) await delay(25);
}
if (request === "b" && existsSync("limit")) {
  console.log(JSON.stringify({error:"rate_limit_error",usage}));
} else {
  console.log(JSON.stringify({model:"fake",actions:[],skill:null,usage,tokens:17,output:"PRIVATE"}));
}`;

function setup(t) {
  const root = mkdtempSync(join(tmpdir(), "usage-test-"));
  t.after(() => rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }));
  const env = { ...process.env, AGENT_USAGE_DIR: join(root, "shared") };
  delete env.AGENT_USAGE_ROLE;
  function project(name, ids) {
    const cwd = join(root, name);
    mkdirSync(cwd);
    const file = path => join(cwd, path);
    const put = (path, data = "") => writeFileSync(file(path), data);
    put("suite.json", JSON.stringify({revision:"r",cases:ids.map(id =>
      ({id,request:id,skill:null,allowed:[],checks:["ok"]}))}));
    put("grade.mjs", 'console.log(JSON.stringify({passed:["ok"],evidence:"PRIVATE"}))');
    put("a.mjs", provider);
    put("b.mjs", provider);
    const run = (...args) => spawnSync(process.execPath, args, { cwd, env, encoding:"utf8", timeout:30000 });
    const start = (...args) => {
      const child = spawn(process.execPath, args, { cwd, env, timeout:30000 });
      let stderr = "", stdout = "";
      child.stderr.on("data", s => stderr += s);
      child.stdout.on("data", s => stdout += s);
      return new Promise(resolve => child.on("close", status => resolve({status,stderr,stdout})));
    };
    const calls = () => existsSync(file("calls")) ? readFileSync(file("calls"), "utf8").trim().split(/\r?\n/).sort() : [];
    const batch = () => join(file(".agent-work"), readdirSync(file(".agent-work")).find(n => n.startsWith("eval-")));
    return { run, start, file, put, calls, batch };
  }
  return { project, env };
}
const matrix = ["suite.json", "grade.mjs", "1", "a.mjs"];

async function ready(file) {
  const until = Date.now() + 15000;
  while (!existsSync(file) && Date.now() < until) await delay(25);
  assert.ok(existsSync(file), "foreground job did not start");
}

test("the pilot applies across cases, variants and repeats, with explicit expansion and offline opt-out", t => {
  const p = setup(t).project("sample", ["a","b","c"]);
  const args = ["--jobs=4","suite.json","grade.mjs","2","a.mjs","b.mjs"];
  const preview = JSON.parse(p.run(collect, "--preview", ...args).stdout);
  assert.deepEqual([preview.total,preview.workers,preview.overBudget], [12,2,true]);
  assert.notEqual(p.run(collect, ...args).status, 0);
  assert.deepEqual(p.calls(), []);
  assert.ok(!existsSync(p.file(".agent-work")));
  const expanded = p.run(collect, "--max-trials=12", ...args);
  assert.equal(expanded.status, 0, expanded.stderr);
  assert.equal(p.calls().length, 12);
  assert.equal(JSON.parse(expanded.stdout).length, 12);
  const offline = p.run(collect, "--offline", ...args);
  assert.equal(offline.status, 0, offline.stderr);
  assert.equal(p.calls().length, 24);
  assert.notEqual(p.run(collect, "--offline", ...matrix.slice(0,3), resolve("evals/live/candidate.mjs")).status, 0);
});

test("a ten-attempt pilot admits only two simultaneous adapters and drains on quota", async t => {
  const p = setup(t).project("pilot", ["a","b","c","d","e"]);
  p.put("hold");
  p.put("limit");
  p.put("wait-for-stop");
  const run = p.start(collect, "--jobs=8", "suite.json", "grade.mjs", "2", "a.mjs");
  await ready(p.file("ready"));
  const until = Date.now() + 10000;
  while (p.calls().length < 2 && Date.now() < until) await delay(25);
  assert.deepEqual(p.calls(), ["a","b"]);
  rmSync(p.file("hold"));
  const result = await run;
  assert.match(result.stderr, /Shared quota stop/);
  assert.equal(result.stdout, "");
  const batch = read(join(p.batch(),"batch.json"));
  assert.equal(batch.attempts.length, 2);
  assert.equal(Object.keys(batch.completed).length, 1);
});

test("a quota error stops two projects, preserves in-flight grades and charges failed attempts on resume", async t => {
  const {project} = setup(t);
  const a = project("first", ["a","c"]), b = project("second", ["a","b","c"]);
  a.put("hold");
  const first = a.start(collect, ...matrix);
  await ready(a.file("ready"));
  const duplicate = a.run(collect, "--resume=" + a.batch(), ...matrix);
  assert.notEqual(duplicate.status, 0);
  b.put("limit");
  const second = b.run(collect, ...matrix);
  assert.match(second.stderr, /Shared quota stop/);
  assert.equal(second.stdout, "");
  assert.deepEqual(b.calls(), ["a","b"]);
  assert.notEqual(b.run(gate, "reset").status, 0);
  rmSync(a.file("hold"));
  assert.match((await first).stderr, /Shared quota stop/);
  assert.deepEqual(a.calls(), ["a"]);
  assert.equal(Object.keys(read(join(a.batch(),"batch.json")).completed).length, 1);
  const resume = "--resume=" + b.batch();
  assert.doesNotMatch(readFileSync(join(b.batch(), "batch.json"), "utf8"), /PRIVATE/);
  assert.notEqual(b.run(collect, resume, ...matrix).status, 0);
  assert.equal(b.run(gate, "reset").status, 0);
  rmSync(b.file("limit"));
  assert.notEqual(b.run(collect, resume, "--max-trials=3", ...matrix).status, 0);
  assert.deepEqual(b.calls(), ["a","b"]);
  const retry = b.run(collect, resume, "--max-trials=4", ...matrix);
  assert.equal(retry.status, 0, retry.stderr);
  assert.deepEqual(JSON.parse(retry.stdout).map(r => [r.id,r.tokens]), [["a",17],["b",17],["c",17]]);
  assert.equal(b.run(collect, resume, ...matrix).status, 0);
  assert.deepEqual(b.calls(), ["a","b","b","c"]);
  const report = JSON.parse(b.run(collect, "--preview", resume, ...matrix).stdout);
  assert.deepEqual(report.usage.totals.output_tokens, {measured:4,total:28});
  assert.equal(report.remaining, 0);
  b.put("a.mjs", provider + "\n");
  assert.match(b.run(collect, resume, ...matrix).stderr, /inputs changed/);
});

test("owner, one helper and evals contend for the same two slots across projects", async t => {
  const { project, env } = setup(t);
  const a = project("first", ["a","b"]), b = project("second", ["c"]);
  const target = b.file(".");
  install(target, plan({ target, names: ["tools"], clients: ["codex"] }));
  const installed = b.file("tools/agent/usage.mjs");
  const hold = 'require("fs").writeFileSync("ready","");setTimeout(()=>process.exit(1),20000);setInterval(()=>{if(require("fs").existsSync("done"))process.exit(0)},25)';
  const owner = a.start(gate, "run", process.execPath, "-e", hold);
  await ready(a.file("ready"));
  const helper = b.start(installed, "helper", process.execPath, "-e", hold);
  await ready(b.file("ready"));
  assert.match(a.run(gate, "run", process.execPath, "-v").stderr, /slot busy/);
  const evals = a.start(collect, "--jobs=4", ...matrix);
  await ready(a.file(".agent-work"));
  assert.deepEqual(a.calls(), []);
  b.put("done");
  assert.equal((await helper).status, 0);
  assert.equal((await evals).status, 0);
  assert.deepEqual(a.calls(), ["a","b"]);
  a.put("done");
  assert.equal((await owner).status, 0);
  assert.deepEqual(JSON.parse(a.run(gate, "status").stdout).slots, [null,null]);
  const args = ["one two", "quote'and&space"];
  const echoed = b.run(installed, "run", process.execPath, "-e", "console.log(JSON.stringify(process.argv.slice(1)))", ...args);
  assert.deepEqual(JSON.parse(echoed.stdout), args);
  env.AGENT_USAGE_ROLE = "helper";
  assert.match(a.run(gate, "helper", process.execPath, "-v").stderr, /Nested/);
  assert.match(a.run(collect, ...matrix).stderr, /Nested/);
  delete env.AGENT_USAGE_ROLE;
  rmSync(a.file("done"));
  const limited = a.start(gate, "run", process.execPath, "-e", 'console.error("HTTP 429");' + hold);
  await ready(join(env.AGENT_USAGE_DIR, "stopped"));
  assert.match(b.run(collect, ...matrix).stderr, /Shared quota stop/);
  assert.deepEqual(b.calls(), []);
  a.put("done");
  assert.equal((await limited).status, 0);
});

test("compact packets retain the request, approval and next step without replaying old failures", () => {
  const history = Array.from({length:20}, (_, i) => ({step:"check", action:i === 0 ? "approve" : "fail",
    evidence:i === 0 ? "local only" : "x".repeat(10000)}));
  const p = packet("t3","verify","accept if the check passes",history);
  assert.equal(p.evidence[0].evidence, "local only");
  assert.equal(p.request,"accept if the check passes");
  assert.equal(p.omitted,16);
  assert.ok(JSON.stringify(p).length < 3000);
  assert.equal(p.launch.helpers,0);
  assert.ok(p.returnFields.includes("nextAction"));
});

test("routing honors explicit settings and trace accounting uses terminal usage once", () => {
  assert.deepEqual(routing({}), {model:"sonnet",effort:"medium"});
  assert.deepEqual(routing({EVAL_MODEL:"other",EVAL_EFFORT:"high"}), {model:"other",effort:"high"});
  assert.throws(() => routing({EVAL_MODEL:"bad name"}));
  assert.throws(() => routing({EVAL_EFFORT:"unknown"}));
  const init = {type:"system",subtype:"init",model:"fake"};
  const usage = {input_tokens:2,cache_creation_input_tokens:3,cache_read_input_tokens:5,output_tokens:7,thinking_tokens:4};
  const end = {type:"result",usage};
  const trace = (...events) => readTrace([init,...events].map(e => JSON.stringify(e)).join("\n"));
  assert.equal(trace({type:"assistant",usage},end,end).tokens, 17);
  assert.equal(trace({type:"result",usage:{output_tokens:7}}).tokens, undefined);
  assert.throws(() => trace({ ...end,is_error:true,result:"Usage limit reached" }), e => e.quota && e.usage.output_tokens === 7);
  assert.throws(() => trace({type:"rate_limit_event",rate_limit_info:{status:"rejected"}}), e => e.quota);
});
