import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { after, test } from "node:test";
import { install, plan } from "../bin/toolkit.mjs";
import { compareFrames } from "../tools/compare-frames.mjs";
import { runInNewContext } from "node:vm";
import { checkSubject } from "../tools/commit-msg.mjs";
import { confirmedMerge, decideLanding } from "../tools/land.mjs";
import { DEFAULTS } from "../tools/lib.mjs";
import { acquireLock } from "../tools/lock.mjs";
import { firstFreePort, stopDecision } from "../tools/port.mjs";
import { selectChecks } from "../tools/scope.mjs";
import { verdict } from "../roles/hooks/subagent-guard.mjs";

const made = [];
const temp = () => (made.push(mkdtempSync(join(tmpdir(), "toolkit-"))), made.at(-1));
after(() => made.forEach((dir) => rmSync(dir, { recursive: true, force: true, maxRetries: 5 })));

// A real project with a real remote, with the toolkit's scripts installed.
function project(check) {
  const remote = temp();
  const dir = temp();
  const git = (...args) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...args], { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  execFileSync("git", ["init", "-q", "--bare", "-b", "main", remote]);
  git("init", "-q", "-b", "main");
  git("config", "user.name", "t");
  git("config", "user.email", "t@example.com");
  git("remote", "add", "origin", remote);
  install(dir, plan({ target: dir, names: ["tools", "guardrails"], clients: ["claude"] }));
  writeFileSync(join(dir, "agent-tools.json"), JSON.stringify({ check, stopCheck: check }));
  git("add", "-A");
  git("commit", "-qm", "chore(test): start");
  git("push", "-q", "origin", "main");
  git("switch", "-qc", "work");
  const tool = (name, ...args) => spawnSync(process.execPath, [join(dir, "tools/agent", name + ".mjs"), ...args], { cwd: dir, encoding: "utf8" });
  return { dir, git, tool };
}
const PASS = `node -e "process.exit(0)"`;
const FAIL = `node -e "console.log('AssertionError: boom');process.exit(3)"`;

test("prepr records the exact head and base, and only after the check passes", () => {
  const { dir, git, tool } = project(PASS);
  const receipt = join(dir, ".agent-work/prepr.json");
  writeFileSync(join(dir, "app.js"), "1");
  assert.equal(tool("prepr").status, 1, "uncommitted changes must fail");
  git("add", "-A");
  git("commit", "-qm", "feat(app): add");
  const run = tool("prepr");
  assert.equal(run.status, 0, run.stderr);
  const saved = JSON.parse(readFileSync(receipt, "utf8"));
  assert.equal(saved.head, git("rev-parse", "HEAD"));
  assert.equal(saved.base, git("rev-parse", "origin/main"));
  assert.deepEqual(saved.commands, [PASS]);

  writeFileSync(join(dir, "agent-tools.json"), JSON.stringify({ check: "   " }));
  assert.equal(tool("prepr").status, 1);
  assert.ok(!existsSync(receipt));
  writeFileSync(join(dir, "agent-tools.json"), JSON.stringify({ check: FAIL }));
  git("commit", "-qam", "test(app): break");
  assert.equal(tool("prepr").status, 1);
  assert.ok(!existsSync(receipt), "a failed run must remove the old receipt");
});

test("prepr aborts a conflicting merge and leaves the branch as it was", () => {
  const { dir, git, tool } = project(PASS);
  writeFileSync(join(dir, "a.txt"), "work");
  git("add", "-A");
  git("commit", "-qm", "feat(a): work");
  git("switch", "-q", "main");
  writeFileSync(join(dir, "a.txt"), "main");
  git("add", "-A");
  git("commit", "-qm", "feat(a): main");
  git("push", "-q", "origin", "main");
  git("switch", "-q", "work");
  const head = git("rev-parse", "HEAD");
  const run = tool("prepr");
  assert.equal(run.status, 1);
  assert.match(run.stderr, /Conflicts: a\.txt/);
  assert.equal(git("rev-parse", "HEAD"), head);
  assert.equal(git("status", "--porcelain"), "");
});

test("brief keeps the exit code and the first failure, and its logs stay out of git", () => {
  const { git, tool } = project(PASS);
  const bad = tool("brief", FAIL);
  assert.equal(bad.status, 3);
  assert.match(bad.stdout, /^FAIL · exit 3/);
  assert.match(bad.stdout, /AssertionError: boom/);
  assert.equal(tool("brief", "node", "-e", "if(process.argv[1]!=='a b')process.exit(1)", "a b").status, 0);
  assert.equal(git("status", "--porcelain"), "");
});

test("checkpoint writes the latest note and keeps history", () => {
  const { dir, tool } = project(PASS);
  assert.equal(tool("checkpoint", "one", "two").status, 2);
  tool("checkpoint", "first", "ok", "none", "go");
  tool("checkpoint", "second", "ok", "none", "go");
  assert.equal(readFileSync(join(dir, ".agent-work/progress.jsonl"), "utf8").trim().split("\n").length, 2);
  assert.match(readFileSync(join(dir, ".agent-work/checkpoint.txt"), "utf8"), /Outcome · second/);
});

test("Stop checks new files once and keeps project output private", () => {
  const { dir } = project(FAIL);
  const stop = (stop_hook_active = false) => spawnSync(process.execPath, [join(dir, ".claude/hooks/on-stop.mjs")], { cwd: dir, encoding: "utf8", input: JSON.stringify({ stop_hook_active }), env: { ...process.env, CLAUDE_PROJECT_DIR: dir } });
  assert.equal(stop().status, 0, "nothing changed yet");
  writeFileSync(join(dir, "new.js"), "changed");
  const run = stop();
  assert.equal(run.status, 2);
  assert.doesNotMatch(run.stderr + run.stdout, /boom/);
  assert.equal(stop(true).status, 0);
  writeFileSync(join(dir, "agent-tools.json"), JSON.stringify({stopCheck: PASS}));
  assert.equal(stop().status, 0);
});

test("checks follow the changed paths and fail closed", () => {
  const config = { ...DEFAULTS, check: "all", rules: [{ paths: ["^src/save/"], run: "save" }] };
  assert.deepEqual(selectChecks(["docs/a.md"], config).commands, []);
  assert.deepEqual(selectChecks(["docs/a.md", "src/x.js"], config).commands, ["all"]);
  assert.deepEqual(selectChecks(["src/save/x.js"], config).commands, ["all", "save"]);
  for (const path of ["AGENTS.md", ".agents/skills/run/SKILL.md", "docs/build.js", ".agents/skills/run/task.sh", ".claude/skills/x/main.py"])
    assert.deepEqual(selectChecks([path], config).commands, ["all"]);
  assert.deepEqual(selectChecks([], config).commands, ["all", "save"]);
});

test("landing needs an open, clean PR and a receipt for the same head and base", () => {
  const head = "a".repeat(40);
  const base = "b".repeat(40);
  const pr = { latestReviews: [], reviewDecision: "", state: "OPEN", isDraft: false, mergeable: "MERGEABLE", headRefOid: head, baseRefOid: base, baseRefName: "main", statusCheckRollup: [{ name: "ci", conclusion: "SUCCESS" }] };
  const receipt = { passed: true, head, base };
  assert.equal(decideLanding(pr, receipt).merge, true);
  assert.equal(decideLanding({ ...pr, baseRefName: "develop" }, receipt, "develop").merge, true);
  for (const change of [{ state: "MERGED" }, { isDraft: true }, { mergeable: "CONFLICTING" }, { mergeable: "UNKNOWN" }, { baseRefName: "other" }, { headRefOid: "abc" }, { headRefOid: base },
    { latestReviews: null }, { reviewDecision: undefined }, { reviewDecision: "REVIEW_REQUIRED" }, { latestReviews: [{ state: "CHANGES_REQUESTED" }] }, { statusCheckRollup: null }, { statusCheckRollup: [{ conclusion: "SKIPPED" }] },
    { statusCheckRollup: [{ name: "ci", conclusion: "", status: "IN_PROGRESS" }] }, { statusCheckRollup: [{ name: "ci", conclusion: "FAILURE" }] }])
    assert.equal(decideLanding({ ...pr, ...change }, receipt).merge, false, JSON.stringify(change));
  for (const stale of [undefined, { ...receipt, passed: false }, { ...receipt, base: head }]) assert.equal(decideLanding(pr, stale).merge, false);
});

test("port and lock helpers", async () => {
  assert.equal(await firstFreePort((p) => p === 4402), 4402);
  assert.equal(stopDecision({ pid: 23, commandLine: "node /work/app/x", root: "/work/app" }).stop, true);
  for (const path of ["/work/app-old/x", "/other/work/app/x"])
    assert.equal(stopDecision({ pid: 23, commandLine: "node " + path, root: "/work/app" }).stop, false);
  assert.equal(stopDecision({ pid: 1, commandLine: "node /elsewhere", root: "/work/app" }).stop, false);
  const port = 47399;
  const release = await acquireLock(port);
  await assert.rejects(acquireLock(port, 0), /Slot busy/);
  await release();
  await (await acquireLock(port, 0))();
});

test("commit subjects and the subagent guard", () => {
  assert.ok(checkSubject("fix(api): refresh tokens"));
  assert.ok(!checkSubject("fixed stuff"));
  assert.ok(verdict("implementation-worker", "git push origin x"));
  assert.ok(verdict("specialist", "node tools/agent/land.mjs 4"));
  assert.equal(verdict("specialist", "node tools/agent/land.mjs 4 --dry-run"), null);
  assert.equal(verdict("implementation-worker", "npm test"), null);
});

test("usage reports read synthetic sessions only and reject missing counters and child IDs", () => {
  const cwd = temp(), id = "0".repeat(8) + "-0000-0000-0000-" + "1".repeat(12);
  const dir = join(cwd, "sessions/2026/01/01");
  mkdirSync(dir, { recursive: true });
  const file = join(dir, "rollout-fixture-" + id + ".jsonl");
  const run = () => spawnSync(process.execPath, [resolve("workflow/session-usage.mjs"), "--sessions=" + id, "--json"],
    { cwd, encoding: "utf8", env: { ...process.env, CODEX_HOME: cwd } });
  const meta = { cwd, id };
  const usage = { input_tokens: 10, cached_input_tokens: 4, output_tokens: 2 };
  function save() {
    const records = [
      ["session_meta", meta], ["event_msg", {type:"task_started"}],
      ["token_usage_record", {usage}], ["event_msg", {type:"task_complete"}]
    ];
    writeFileSync(file, records.map(([type, payload]) => JSON.stringify({type, payload})).join("\n"));
  }
  save();
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout)[0].uncached, 6);
  assert.ok(!result.stdout.includes(id));
  meta.source = {subagent:{}};
  save();
  assert.notEqual(run().status, 0);
  delete meta.source;
  delete usage.cached_input_tokens;
  save();
  assert.notEqual(run().status, 0);
  writeFileSync(file, "private-marker");
  const invalid = run();
  assert.notEqual(invalid.status, 0);
  assert.doesNotMatch(invalid.stderr, /private-marker/);
});

test("an accepted merge request remains unconfirmed until the merged commit is visible", () => {
  const mergeCommit = {oid: "a".repeat(40)};
  assert.equal(confirmedMerge({state: "OPEN", mergeCommit}), false);
  assert.equal(confirmedMerge({state: "MERGED"}), false);
  assert.equal(confirmedMerge(null), false);
  assert.equal(confirmedMerge({state: "MERGED", mergeCommit}), true);
});

test("frame comparisons count alpha-only changes with a simulated canvas", async () => {
  const dir = temp();
  writeFileSync(join(dir, "a.png"), Buffer.from([255]));
  let alpha;
  const ctx = {
    drawImage(image) { alpha = Buffer.from(image.src.split(",")[1], "base64")[0]; },
    getImageData() { return {width:1, height:1, data:[0,0,0,alpha]}; },
    putImageData(image) { assert.equal(image.data[3], 255); }
  };
  const canvas = {getContext: () => ctx, toDataURL: () => "data:image/png;base64,AQ=="};
  const page = {evaluate: (fn, args) => runInNewContext("(" + fn + ")(args)", {
    args, document: {createElement: () => canvas}, Image: class {width=1; height=1; decode() {}}
  })};
  const {stats} = await compareFrames(page, dir, {a:Buffer.from([0])});
  assert.equal(stats.a.changed, 1);
  assert.equal(stats.a.max, 255);
});
