import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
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
