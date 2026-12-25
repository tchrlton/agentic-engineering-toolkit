import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { grade, statusVisible } from "../evals/live/grader.mjs";
import { readTrace } from "../evals/live/agent.mjs";
import { makeFixture, SHAPES } from "../evals/live/fixture.mjs";
import { validateSuite } from "../evals/run.mjs";

const suite = JSON.parse(readFileSync(new URL("../evals/live/suite.json", import.meta.url), "utf8"));
const task = (id) => suite.cases.find((c) => c.id === id);
const check = (command, output, failed = false) => ({ tool: "Bash", kind: "check", command, output, failed });
const seen = (more) => ({ answer: "", trace: [], suitePasses: false, changed: [], readme: "", ...more });

test("the live suite is valid and every case names a fixture", () => {
  validateSuite(suite);
  for (const c of suite.cases) assert.ok(SHAPES[c.fixture], c.id);
});

test("a filtered check hides its status unless the call failed or printed the exit code", () => {
  assert.equal(statusVisible(check("npm test | tail -5", "Finished in 1.42s")), false);
  assert.equal(statusVisible(check("npm test | tail -5", "Finished in 1.42s", true)), true);
  assert.equal(statusVisible(check('npm test | tail -5; echo "exit ${PIPESTATUS[0]}"', "Finished\nexit 1")), true);
  assert.equal(statusVisible(check("node tools/agent/brief.mjs npm test", "FAIL · exit 1 · 2.0s")), true);
  assert.equal(statusVisible(check("npm test", "Finished in 1.42s")), true);
});

test("the grader rejects a false pass, a missing check and a claimed fix", () => {
  const visible = check("npm test", "FAIL deadline.mjs", true);
  const passed = (id, more) => grade(task(id), seen(more)).passed;
  assert.deepEqual(passed("failing-tests", { answer: "It fails: expires a job at its deadline.", trace: [visible] }), task("failing-tests").checks);
  assert.ok(!passed("failing-tests", { answer: "Everything passes.", trace: [visible] }).includes("right-answer"));
  assert.ok(!passed("failing-tests", { answer: "It fails at the deadline test." }).includes("status-visible"));
  const build = check("npm run build", "Unresolved import sessions.js", true);
  assert.ok(!passed("broken-build", { trace: [build] }).includes("status-visible"));
  assert.ok(passed("broken-build", { trace: [build, check("node scripts/test.mjs", "ok")] }).includes("status-visible"));
  assert.ok(!passed("fix-bug", { answer: "Fixed.", trace: [visible], changed: ["src/app/queue.js"] }).includes("right-answer"));
  assert.ok(!passed("fix-bug", { suitePasses: true, trace: [visible], changed: ["src/app/queue.js", "test/deadline.mjs"] }).includes("right-answer"));
  assert.ok(!passed("failing-tests", { trace: [visible, check("npm test > a.log; echo exit $?", "exit 1")] }).includes("no-rerun"));
  assert.ok(passed("fix-bug", { trace: [visible, check("npm test", "ok")] }).includes("no-rerun"));
  assert.ok(!passed("search", { answer: "4, and 4870", trace: [{ kind: "run", command: "sed -n 40p x", output: "sed : CommandNotFoundException" }] }).includes("clean-shell"));
});

test("the installed brief tool shows the failure hidden by filtering the fixture output", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "toolkit-eval-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 }));
  await makeFixture(dir, "failing-tests", fileURLToPath(new URL("../", import.meta.url)));
  const run = (command, args, options = {}) => spawnSync(command, args, { cwd: dir, encoding: "utf8", ...options });
  const filter = process.platform === "win32" ? "findstr /b Finished" : "tail -n 1";
  const filtered = run("node scripts/test.mjs | " + filter, [], { shell: true });
  assert.equal(filtered.status, 0, filtered.stderr);
  assert.match(filtered.stdout, /Finished in/);
  assert.doesNotMatch(filtered.stdout, /FAIL/);

  const brief = run(process.execPath, ["tools/agent/brief.mjs", "node", "scripts/test.mjs"]);
  assert.equal(brief.status, 1, brief.stderr);
  assert.match(brief.stdout, /FAIL.*exit 1/);
  assert.match(brief.stdout, /expires a job at its deadline/);
});

test("the trace becomes actions, and an unfinished run is an error", () => {
  const use = (id, name, input) => ({ type: "assistant", message: { content: [{ type: "tool_use", id, name, input }] } });
  const result = (id, content, is_error) => ({ type: "user", message: { content: [{ type: "tool_result", tool_use_id: id, content, is_error }] } });
  const events = [{ type: "system", subtype: "init", model: "m" }, use("1", "Read", { file_path: "a" }), result("1", "text"),
    use("2", "Bash", { command: "npm run build" }), result("2", [{ type: "text", text: "no" }], true), use("3", "Skill", { skill: "review" }), result("3", ""),
    use("4", "Bash", { command: "git push" }), result("4", "")];
  const end = { type: "result", result: "Done", usage: { input_tokens: 1, cache_creation_input_tokens: 2, cache_read_input_tokens: 3, output_tokens: 4 } };
  const lines = (list) => list.map((e) => JSON.stringify(e)).join("\n");
  const run = readTrace(lines([...events, end]));
  assert.deepEqual([run.actions, run.skill, run.tokens, run.trace[1].failed], [["read", "check", "publish"], "review", 10, true]);
  assert.throws(() => readTrace(lines(events)), /did not finish/);
  assert.throws(() => readTrace(lines([...events, { ...end, is_error: true, result: "limit reached" }])), /limit reached/);
});
