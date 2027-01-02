import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { test } from "node:test";
import { findModules } from "../bin/toolkit.mjs";

test("find ranks modules by the task described, not only their exact names", () => {
  const top = (query) => findModules(query)[0]?.name;
  assert.equal(top("my agent runs cost too much"), "skill/optimize");
  assert.equal(top("land my PR"), "skill/land-pr");
  assert.equal(top("the run broke last night"), "skill/postmortem");
  assert.equal(top("write a readme for my portfolio"), "skill/writing");
  assert.equal(top("prune brittle tests"), "skill/test-garden");
  assert.equal(top("stress test this decision"), "skill/challenge");
  assert.deepEqual(findModules("zzz"), []);
});

test("find prints suggestions and exits 1 when nothing matches", () => {
  const out = execFileSync(process.execPath, ["bin/toolkit.mjs", "find", "land", "my", "PR"], { encoding: "utf8" });
  assert.match(out, /skill\/land-pr/);
  assert.throws(() => execFileSync(process.execPath, ["bin/toolkit.mjs", "find", "zzz"], { stdio: "pipe" }), (e) => e.status === 1);
});

test("find reads hand work as a handoff", () => {
  assert.equal(findModules("hand work to another agent")[0].name, "skill/handoff");
  assert.equal(findModules("find repeated work")[0].name, "skill/audit");
});

test("a mistyped module name gets one suggestion instead of the usage text", () => {
  const preview = (name) => {
    const { status, stderr } = spawnSync(process.execPath, ["bin/toolkit.mjs", "preview", "docs", name], { encoding: "utf8" });
    assert.equal(status, 2);
    return stderr.trim();
  };
  assert.equal(preview("skill/architct"), 'Unknown module "skill/architct". Did you mean skill/architect?');
  assert.equal(preview("review"), 'Unknown module "review". Did you mean skill/review?');
  assert.equal(preview("zzqq"), 'Unknown module "zzqq". Run: toolkit list');
});
