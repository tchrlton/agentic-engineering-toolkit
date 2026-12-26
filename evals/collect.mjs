import { readFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { evaluate, validateSuite } from "./run.mjs";

// Run only explicitly supplied, trusted local adapters. A suite cannot choose a command.
const args = process.argv.slice(2);
const jobs = args[0]?.startsWith("--jobs=") ? Number(args.shift().slice(7)) : 1;
const [suitePath, grader, repeats, ...adapters] = args;
const count = Number(repeats);
const timeout = Number(process.env.EVAL_TIMEOUT_MS ?? 120000);
if (!adapters.length || !Number.isSafeInteger(count) || count < 1 || new Set(adapters).size !== adapters.length ||
    !Number.isSafeInteger(jobs) || jobs < 1 || jobs > 16)
  throw Error("Expected [--jobs=1 to 16] suite.json grader.mjs repeat-count adapter.mjs [adapter2.mjs ...]");
if (!Number.isInteger(timeout) || timeout < 1 || timeout > 2147483647)
  throw Error("EVAL_TIMEOUT_MS must be a positive timeout in milliseconds");
const suite = JSON.parse(readFileSync(suitePath,"utf8"));
validateSuite(suite);
const LIMIT = 1024 * 1024;
const running = new Set();
function call(script, data) {
  return new Promise((done, reject) => {
    const child = spawn(process.execPath, ["--", script], { timeout, stdio: ["pipe", "pipe", "inherit"] });
    running.add(child);
    let text = "";
    // One failure ends the collection, so stop the other trials instead of leaving them behind.
    const fail = cause => { for (const other of running) other.kill(); reject(Error("Local adapter failed: " + script, { cause })); };
    child.on("error", fail);
    child.stdin.on("error", () => {}); // An adapter may exit without reading its input. Its status decides.
    child.stdout.setEncoding("utf8").on("data", s => { if ((text += s).length > LIMIT) fail(Error("Too much output")); });
    child.on("close", status => {
      running.delete(child);
      if (status !== 0) return fail(Error("Exit " + status));
      try { done(JSON.parse(text)); } catch (error) { fail(error); }
    });
    child.stdin.end(JSON.stringify(data));
  });
}
async function trial({ adapter, i, trial, task }) {
  const started = performance.now();
  const observation = await call(adapter, {request: task.request, fixture: task.fixture});
  const elapsedMs = Math.round(performance.now() - started);
  const {passed, evidence} = await call(grader, {task, observation});
  const {model, actions, skill, tokens, interventions, costUsd} = observation;
  return {revision:suite.revision, variant:"adapter-" + (i+1), model, trial, id:task.id,
    skill, actions, tokens, interventions, costUsd, elapsedMs, passed, evidence};
}
const queue = adapters.flatMap((adapter, i) => Array.from({length: count}, (_, n) =>
  suite.cases.map(task => ({adapter, i, trial: n + 1, task}))).flat());
// Rows keep the serial order, so the first adapter stays the baseline whichever trial finishes first.
const rows = Array(queue.length);
let next = 0;
await Promise.all(Array.from({length: Math.min(jobs, queue.length)}, async () => {
  while (next < queue.length) {
    const n = next++;
    rows[n] = await trial(queue[n]);
  }
}));
const report = evaluate(suite, rows);
console.log(JSON.stringify(rows, null, 2));
if (!report.ok) process.exitCode = 1;
