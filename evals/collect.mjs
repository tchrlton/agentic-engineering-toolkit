import { spawn } from "node:child_process";
import { readFileSync, realpathSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { capacity, limited, reserve, stopLaunches, watchErrors } from "../tools/usage.mjs";
import { builtIn, fingerprint, openBatch, usageOf, usageSummary } from "./batch.mjs";
import { evaluate, validateSuite } from "./run.mjs";

// A suite cannot choose a command, an offline exemption or a larger budget.
const { values, positionals: [suitePath, graderPath, repeats, ...paths] } = parseArgs({
  allowPositionals: true, options: {
    jobs: { type: "string" }, "max-trials": { type: "string" }, resume: { type: "string" },
    preview: { type: "boolean" }, offline: { type: "boolean" }
  }
});
const count = Number(repeats), jobs = Number(values.jobs ?? 1), max = Number(values["max-trials"] ?? 10);
if (!paths.length || ![count, jobs, max].every(n => Number.isSafeInteger(n) && n > 0) || jobs > 16 || values.resume === "")
  throw Error("Expected [--preview] [--offline] [--jobs=1..16] [--max-trials=N] [--resume=dir] suite.json grader.mjs repeat-count adapter.mjs ...");
const suite = JSON.parse(readFileSync(suitePath, "utf8"));
validateSuite(suite);
const grader = realpathSync(graderPath), adapters = paths.map(path => realpathSync(path));
if (new Set(adapters).size !== adapters.length) throw Error("Duplicate adapter");
const example = fileURLToPath(new URL("../examples/fixture-agent.mjs", import.meta.url));
const offline = values.offline || adapters.every(path => path === example);
const bundledLive = adapters.some(path => [builtIn("baseline"), builtIn("candidate")].includes(path));
if (offline && (values.resume || bundledLive))
  throw Error("Offline mode cannot resume or run live adapters");
const total = suite.cases.length * adapters.length * count;
const timeout = Number(process.env.EVAL_TIMEOUT_MS ?? (offline ? 120000 : 600000));
if (!Number.isSafeInteger(total) || !Number.isInteger(timeout) || timeout < 1 || timeout > 2147483647)
  throw Error("Unsafe batch size or EVAL_TIMEOUT_MS");

const workers = Math.min(jobs, total, offline ? jobs : capacity);
const plan = { offline, cases: suite.cases.length, variants: adapters.length, repeats: count, total, workers,
  maxTrials: offline ? null : max, routing: bundledLive ? (await import("./live/agent.mjs")).routing() : undefined };
let failure;

// Drain work already in flight so a late success can be checkpointed. Never retry a provider.
function call(script, data, attempt) {
  return new Promise((done, reject) => {
    const child = spawn(process.execPath, ["--", script], { timeout,
      env: offline ? process.env : { ...process.env, AGENT_USAGE_ROLE: "eval" } });
    let text = "", overflow = false;
    child.once("error", reject);
    child.stdin.on("error", () => {}); // An adapter may exit without reading stdin.
    const quota = attempt && watchErrors(child.stderr);
    if (offline) child.stderr.pipe(process.stderr);
    else if (!attempt) child.stderr.resume();
    child.stdout.setEncoding("utf8").on("data", chunk => {
      if (!overflow && (text += chunk).length > 1024 * 1024) {
        overflow = true;
        child.kill();
      }
    });
    child.once("close", status => {
      try {
        let result;
        if (!overflow) try { result = JSON.parse(text); } catch { /* report without exposing provider text */ }
        if (attempt) {
          attempt.usage = usageOf(result?.usage);
          if (Number.isSafeInteger(result?.tokens) && result.tokens >= 0) attempt.tokens = result.tokens;
          if (quota(status) || limited(JSON.stringify(result?.error)) || (result?.is_error && limited(result.result))) {
            stopLaunches();
            throw Error("Shared quota stop. Check usage before reset and resume.");
          }
        }
        if (status !== 0 || overflow || !result || result.error || result.is_error) throw Error("Local adapter or grader failed");
        done(result);
      } catch (error) { reject(error); }
    });
    child.stdin.end(JSON.stringify(data));
  });
}

async function collect(state) {
  const batch = state?.batch;
  if (batch) {
    for (const [index, row] of Object.entries(batch.completed)) {
      const n = Number(index);
      if (!Number.isSafeInteger(n) || n < 0 || n >= total || String(n) !== index ||
          batch.attempts[row.receipt]?.index !== n) throw Error("Invalid batch receipt");
    }
  }
  const completed = Object.keys(batch?.completed ?? {}).length;
  const attempted = batch?.attempts.length ?? 0;
  const remaining = total - completed;
  const overBudget = !offline && remaining > 0 && attempted + remaining > max;
  const summary = { ...plan, attempted, completed, remaining, overBudget,
    usage: batch && usageSummary(batch.attempts) };
  if (values.preview) return console.log(JSON.stringify(summary));
  console.error(JSON.stringify(summary));
  if (overBudget) throw Error("Reduce the matrix or explicitly set --max-trials to cover all attempts");
  if (state) {
    state.save();
    console.error("Resume with --resume=" + state.dir);
  }
  const rows = [];
  let next = 0;
  async function worker() {
    while (!failure && next < total) {
      const n = next++;
      if (batch?.completed[n]) {
        const { receipt, ...row } = batch.completed[n];
        const { usage, tokens } = batch.attempts[receipt];
        rows[n] = { ...row, usage, tokens };
        continue;
      }
      const task = suite.cases[n % suite.cases.length];
      const round = Math.floor(n / suite.cases.length);
      const i = Math.floor(round / count), trial = round % count + 1;
      let release, attempt;
      try {
        if (batch) {
          const deadline = Date.now() + 30000;
          while (!(release = reserve())) {
            if (Date.now() >= deadline) throw Error("Usage slots busy. Resume later.");
            await delay(100);
            if (failure) return;
          }
          if (batch.attempts.length >= max) throw Error("Attempt budget exhausted");
          attempt = { index: n };
          batch.attempts.push(attempt);
          state.save();
        }
        const started = performance.now();
        const observation = await call(adapters[i], { request: task.request, fixture: task.fixture }, attempt);
        const elapsedMs = Math.round(performance.now() - started);
        state?.save();
        const { passed, evidence } = await call(grader, { task, observation });
        const { model, effort, actions, skill, tokens, interventions, costUsd } = observation;
        const row = { revision: suite.revision, variant: "adapter-" + (i + 1), model, effort, trial, id: task.id,
          skill, actions, tokens, usage: attempt?.usage, interventions, costUsd, elapsedMs, passed, evidence };
        if (batch) {
          evaluate({ ...suite, cases: [task] }, [{ ...row, trial: 1 }]);
          // Grader evidence can include commands and excerpts. Persist only the grading receipt.
          batch.completed[n] = { ...row, usage: undefined, tokens: undefined,
            receipt: batch.attempts.indexOf(attempt), evidence: "Saved check results in batch.json, row " + n };
          state.save();
        }
        rows[n] = row;
      } catch (error) {
        failure ??= error;
        state?.save();
      } finally {
        release?.();
      }
    }
  }
  await Promise.all(Array.from({ length: workers }, () => worker().catch(error => { failure ??= error; })));
  if (failure) throw failure;
  const report = evaluate(suite, rows);
  console.log(JSON.stringify(rows, null, 2));
  if (!report.ok) process.exitCode = 1;
}

if (!offline && ["helper", "eval"].includes(process.env.AGENT_USAGE_ROLE)) throw Error("Nested launch blocked");
const state = offline || (!values.resume && (values.preview || total > max)) ? null :
  openBatch(values.resume, fingerprint(suite, grader, adapters, count), values.preview);
try { await collect(state); } finally {
  state?.close();
  if (state && !values.preview) console.error(JSON.stringify(usageSummary(state.batch.attempts)));
}
