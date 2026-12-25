import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { closeSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { after, test } from "node:test";
import { isDeepStrictEqual } from "node:util";
import { install, plan } from "../bin/toolkit.mjs";
import { compareFrames } from "../tools/compare-frames.mjs";
import { runInNewContext } from "node:vm";
import { checkSubject } from "../tools/commit-msg.mjs";
import { confirmedMerge, decideLanding } from "../tools/land.mjs";
import { DEFAULTS } from "../tools/lib.mjs";
import { acquireLock } from "../tools/lock.mjs";
import { firstFreePort, stopDecision } from "../tools/port.mjs";
import { selectChecks } from "../tools/scope.mjs";
import { classify } from "../workflow/command-audit.mjs";
import { transcriptLines } from "../workflow/transcript-lines.mjs";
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

test("brief reports the real failure, its location and totals, and warns about a masked failure", () => {
  const { dir, tool } = project(PASS);
  const script = (name, lines, code) => writeFileSync(join(dir, name), `console.log(${JSON.stringify(lines.join("\n"))});process.exitCode=${code};`);
  const diff = Array.from({ length: 20 }, (_, i) => "  diff " + i);
  script("bad.js", ["✓ handles error", "FAIL  a.test.ts > adds", "AssertionError: expected 1 to be 2", ...diff, " ❯ a.test.ts:4:9", "Tests  1 failed | 2 passed (3)", "a", "b", "c"], 7);
  const bad = tool("brief", "node", "bad.js");
  assert.equal(bad.status, 7);
  assert.match(bad.stdout, /^FAIL · exit 7.*\nFAIL  a\.test\.ts > adds\nAssertionError/);
  assert.match(bad.stdout, /a\.test\.ts:4:9/);
  assert.match(bad.stdout, /Tests  1 failed \| 2 passed \(3\)/);
  script("good.js", ["Tests  3 passed (3)"], 0);
  const good = tool("brief", "node", "good.js");
  assert.equal(good.status, 0);
  assert.match(good.stdout, /^PASS · exit 0.*\nTests  3 passed \(3\)\n$/);
  script("masked.js", ["Tests  1 failed (1)"], 0);
  assert.match(tool("brief", "node", "masked.js").stdout, /exited 0 but its totals report failures/);
  writeFileSync(join(dir, "real.test.mjs"), `import {test} from "node:test";import assert from "node:assert";test("adds",()=>assert.equal(1,2));`);
  const real = spawnSync(process.execPath, [join(dir, "tools/agent/brief.mjs"), "node --test real.test.mjs"], { cwd: dir, encoding: "utf8", env: { ...process.env, NODE_TEST_CONTEXT: undefined } });
  assert.equal(real.status, 1);
  assert.match(real.stdout, /real\.test\.mjs:1:\d+/);
  assert.match(real.stdout, /(ℹ|#) fail 1/);
});

test("brief reads a saved UTF-16 log and never guesses its exit code", () => {
  const { dir, tool } = project(PASS);
  const text = "Running 2 tests\r\n  1) [chromium] › a.spec.ts:3:1 › opens\r\n    Error: boom\r\n  1 failed\r\n  1 passed\r\n";
  writeFileSync(join(dir, "wide.log"), Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(text, "utf16le")]));
  const run = tool("brief", "--log", "wide.log");
  assert.equal(run.status, 0);
  assert.match(run.stdout, /command exit unknown · failures recorded/);
  assert.match(run.stdout, /1\) \[chromium\][\s\S]*1 failed/);
  const missing = tool("brief", "--log", "none.log");
  assert.equal(missing.status, 2);
  assert.equal(missing.stderr.trim(), "Cannot read none.log: ENOENT");
});

test("a run matches only while its files do, and unknown is never a match", () => {
  const { dir, git, tool } = project(PASS);
  writeFileSync(join(dir, "app.js"), "1");
  assert.equal(tool("brief", PASS).status, 0);
  const record = readdirSync(join(dir, ".agent-work")).find((f) => /^run-.*\.json$/.test(f));
  const check = (file = ".agent-work/" + record) => tool("inputs", file);
  assert.match(check().stdout, /exit 0 · inputs match/);
  git("add", "-A");
  git("commit", "-qm", "feat(app): add");
  assert.match(check().stdout, /inputs match/, "committing the same content keeps the result");
  mkdirSync(join(dir, "docs"));
  writeFileSync(join(dir, "docs/a.md"), "note");
  assert.match(check().stdout, /only documentation changed \(docs\/a\.md\)/);
  assert.equal(check().status, 0);
  writeFileSync(join(dir, "app.js"), "2");
  const changed = check();
  assert.equal(changed.status, 1);
  assert.match(changed.stdout, /inputs changed \(app\.js, docs\/a\.md\)/);
  git("checkout", "--", "app.js");
  assert.equal(check().status, 0);

  const saved = JSON.parse(readFileSync(join(dir, ".agent-work", record), "utf8"));
  const variants = {
    none: { exit: 0 },
    moved: { ...saved, after: { ...saved.after, files: {} } },
    gone: { ...saved, before: { ...saved.before, head: "0".repeat(40) }, after: { ...saved.after, head: "0".repeat(40) } },
  };
  for (const [name, value] of Object.entries(variants)) {
    writeFileSync(join(dir, ".agent-work", name), JSON.stringify(value));
    const run = check(".agent-work/" + name);
    assert.equal(run.status, 1, name);
    assert.match(run.stdout, /inputs unknown/, name);
  }
  writeFileSync(join(dir, ".agent-work/failed"), JSON.stringify({ ...saved, exit: 3 }));
  assert.equal(check(".agent-work/failed").status, 1, "a failed run is never reusable evidence of a pass");
  assert.equal(check("missing.json").status, 2);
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

test("the transcript reader splits on newlines only, across reads, and closes its file", () => {
  const file = join(temp(), "lines.jsonl");
  const read = (text) => {
    writeFileSync(file, text);
    return Array.from(transcriptLines(file), String);
  };
  assert.throws(() => [...transcriptLines(file)], { code: "ENOENT" });
  for (const lines of [[], ["a"], ["a\n", "b"], ["a\r\n", "\r\n", "b\r\n"], ["a\rb\u2028c\u2029d\n"],
    ["a\n", "x".repeat(5 << 20) + "\n", "b\n", "y".repeat(3 << 20)],
    ["x".repeat((64 << 10) - 1) + "\n", "b"], // The newline is the last byte of the first read.
    ["x".repeat((64 << 10) - 2) + "\u{1F4C1}\n", "b\n"]]) // The first read ends inside a character.
    assert.ok(isDeepStrictEqual(read(lines.join("")), lines), lines.length + " lines"); // A diff would print megabytes.

  const next = () => { const fd = openSync(file, "r"); closeSync(fd); return fd; };
  const free = next();
  for (const line of transcriptLines(file)) { assert.ok(line.length); assert.notEqual(next(), free); break; }
  assert.equal(next(), free); // The lowest free descriptor is reused, so nothing stayed open.
});

test("installed usage and audit scripts read long, live and unrelated transcripts", () => {
  const target = temp(), cwd = realpathSync.native(temp());
  install(target, plan({ target, names: ["workflow"], clients: ["codex"], home: true }));
  execFileSync("git", ["init", "-q", cwd]);
  const dir = join(target, "sessions/2026/01/01");
  mkdirSync(dir, { recursive: true });
  const id = "00000000-0000-0000-0000-000000000001";
  const timestamp = new Date().toISOString();
  const row = (type, payload) => JSON.stringify({ timestamp, type, payload }) + "\n";
  const image = row("response_item", { type: "function_call_output", output: [{ type: "input_image", image_url: "A".repeat(2 << 20) }] });
  const body = row("event_msg", { type: "task_started" }) + image +
    row("response_item", { type: "function_call_output", output: "a\u2028b \"CommandExecution\"" }) +
    row("event_msg", { type: "item_completed", item: { id: "1", type: "CommandExecution", command: "cat a\u2028", aggregated_output: "x\u2028y" } }) +
    row("token_usage_record", { usage: { input_tokens: 12, cached_input_tokens: 4, output_tokens: 1 } }) +
    row("event_msg", { type: "task_complete" });
  const child = (parent) => row("session_meta", { cwd, agent_path: "/root/worker", source: { subagent: { thread_spawn: { parent_thread_id: parent } } } });
  const save = (name, text) => writeFileSync(join(dir, "rollout-" + name + ".jsonl"), text);
  const run = (script, ...args) => spawnSync(process.execPath, [join(target, ".agent-workflow", script), "--json", ...args],
    { cwd, encoding: "utf8", env: { ...process.env, CODEX_HOME: target, CLAUDE_CONFIG_DIR: target, CODEX_THREAD_ID: id } });
  const audit = () => {
    const report = run("command-audit.mjs");
    assert.equal(report.status, 0, report.stderr);
    const { files, unreadable, smallRead } = JSON.parse(report.stdout).codex;
    return [files, unreadable, smallRead];
  };
  const main = row("session_meta", { cwd, id }) + body;
  save(id, main);
  save("a", "\r\n" + child(id) + body);
  save("b", child("unrelated") + body);
  save("c", row("session_meta", { cwd: target }) + "{private-marker\n");
  assert.deepEqual(audit(), [3, 0, { calls: 3, chars: 9 }]);

  save(id, main.replace('"CommandExecution"', '"Command\\u0045xecution"') + '{broken}\n');
  assert.deepEqual(audit(), [3, 1, { calls: 3, chars: 9 }]);

  // A live session is still writing its last line, which may stop at a nested brace.
  for (const partial of ['{"private-marker', '{"private-marker":{}']) {
    save(id, main + partial);
    const usage = run("session-usage.mjs", "--current");
    assert.equal(usage.status, 0, usage.stderr);
    assert.deepEqual(JSON.parse(usage.stdout).map((r) => [r.agent, r.uncached, r.images, r.toolChars]), [["main", 8, 1, 22], ["worker", 8, 1, 22]]);
    assert.deepEqual(audit(), [3, 1, { calls: 3, chars: 9 }]);
  }
  save(id, main + '{"private-marker"\n');
  const invalid = run("session-usage.mjs", "--current");
  assert.notEqual(invalid.status, 0);
  assert.match(invalid.stderr, /Malformed local usage record/);
  assert.doesNotMatch(invalid.stderr, /private-marker/);
});

test("the command audit counts both clients apart, never judges compound commands and prints no transcript text", () => {
  for (const [command, kind] of [["node tools/agent/brief.mjs npm test", "helper"], ["npm run verify", "helper"], ["git diff --stat", "bounded"],
    ["cat a.txt | head -20", "bounded"], ["git diff HEAD -- a.txt", "read"], ["Get-Content a.txt", "read"], ["cd src; cat a.txt", "read"],
    ["rg x; Get-Content a.txt", "mixed"], ["npm ci", "other"], [undefined, "other"]])
    assert.equal(classify(command, ["npm run verify"]).kind, kind, command);

  const repo = temp();
  execFileSync("git", ["init", "-q", repo]);
  const cwd = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: repo, encoding: "utf8" }).trim();
  const home = temp();
  const timestamp = new Date().toISOString();
  const save = (dir, name, records) => {
    mkdirSync(join(home, dir), { recursive: true });
    writeFileSync(join(home, dir, name), records.map((r) => JSON.stringify({ timestamp, ...r })).join("\n") + "\n{broken private-marker");
  };
  const ran = (id, command, chars) => ({ type: "event_msg", payload: { type: "item_completed", item: { id, type: "CommandExecution", command: ["sh", "-c", command], aggregated_output: "x".repeat(chars) } } });
  const session = (folder, ...items) => [{ type: "session_meta", payload: { cwd: folder } }, ...items];
  save("sessions/2026", "a.jsonl", session(cwd, ran("1", "cat private-marker", 9000), ran("1", "cat private-marker", 9000), ran("2", "rg x; cat y", 9000)));
  save("sessions/2026", "b.jsonl", session(home, ran("3", "cat elsewhere", 9000)));
  const use = (id, name, input) => ({ type: "assistant", message: { content: [{ type: "tool_use", id, name, input }] } });
  const result = (id, chars) => ({ type: "user", message: { content: [{ type: "tool_result", tool_use_id: id, content: "x".repeat(chars) }] } });
  save("projects/" + cwd.replace(/[^a-zA-Z0-9]/g, "-"), "c.jsonl", [use("1", "Read", { file_path: "private-marker" }), result("1", 9000), use("2", "Read", { limit: 5 }), result("2", 50)]);

  const run = (...args) => spawnSync(process.execPath, [resolve("workflow/command-audit.mjs"), ...args], { cwd: repo, encoding: "utf8", env: { ...process.env, CODEX_HOME: home, CLAUDE_CONFIG_DIR: home } });
  const report = run("--json");
  assert.equal(report.status, 0, report.stderr);
  const { codex, claude } = JSON.parse(report.stdout);
  assert.deepEqual(codex.largeRead, { calls: 1, chars: 9000 });
  assert.deepEqual([codex.mixed.calls, codex.mixedWithRead, codex.unreadable], [1, 1, 1]);
  assert.deepEqual([claude.largeRead.calls, claude.bounded.calls], [1, 1]);
  assert.doesNotMatch(report.stdout + report.stderr + run().stdout, /private-marker/);
  assert.equal(run("--hours=0").status, 2);
});

test("an accepted merge request remains unconfirmed until the merged commit is visible", () => {
  const mergeCommit = {oid: "a".repeat(40)};
  assert.equal(confirmedMerge({state: "OPEN", mergeCommit}), false);
  assert.equal(confirmedMerge({state: "MERGED"}), false);
  assert.equal(confirmedMerge(null), false);
  assert.equal(confirmedMerge({state: "MERGED", mergeCommit}), true);
});

test("landing reports a merge only after GitHub shows the merged commit", () => {
  const { dir, git, tool } = project(PASS);
  writeFileSync(join(dir, "src.txt"), "change");
  git("add", "-A");
  git("commit", "-qm", "feat(test): change");
  assert.equal(tool("prepr").status, 0);
  const pr = { latestReviews: [], reviewDecision: "", state: "OPEN", isDraft: false, mergeable: "MERGEABLE", statusCheckRollup: [],
    headRefOid: git("rev-parse", "HEAD"), baseRefOid: git("rev-parse", "origin/main"), baseRefName: "main" };
  const land = (after) => spawnSync(process.execPath, ["--import", new URL("land-fixture.mjs", import.meta.url).href,
    join(dir, "tools/agent/land.mjs"), "7"], { cwd: dir, encoding: "utf8",
    env: { ...process.env, LAND_PR: JSON.stringify(pr), LAND_AFTER: JSON.stringify({ stderr: "", ...after }) } });
  const mergeCommit = { oid: "c".repeat(40) };
  for (const after of [{ status: 0, stdout: JSON.stringify({ state: "OPEN", mergeCommit: null }) }, { status: 1, stdout: "" }]) {
    const result = land(after);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /merge unconfirmed/);
    assert.doesNotMatch(result.stdout, /merged as commit/);
  }
  const merged = land({ status: 0, stdout: JSON.stringify({ state: "MERGED", mergeCommit }) });
  assert.equal(merged.status, 0, merged.stderr);
  assert.match(merged.stdout, /merged as commit c{40}/);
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
