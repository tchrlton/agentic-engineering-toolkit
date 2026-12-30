import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { coverage } from "../tools/coverage.mjs";

test("an empty or stale run cannot satisfy an independent plan", () => {
  const plan = { build:"r8", required:["restore"] };
  const row = { id:"restore", build:"r8", exit:0, executed:1 };
  assert.equal(coverage(plan, [row]).passed, 1);
  assert.deepEqual(coverage(plan, []).gaps, ["restore is missing"]);
  for (const change of [{build:"r7"}, {exit:1}, {exit:null}, {executed:0}, {executed:"1"}, {executed:1.5}])
    assert.equal(coverage(plan, [{...row, ...change}]).passed, 0);
  for (const required of [[], ["restore","restore"], [" "]])
    assert.throws(() => coverage({...plan, required}, []), /required/);
  assert.throws(() => coverage(plan, [row, row]), /duplicate/);
  assert.throws(() => coverage(plan, [{...row, id:"other"}]), /Unknown/);
});

test("the coverage exercise requires executed work on the planned build", () => {
  const run = name => spawnSync(process.execPath, ["tools/coverage.mjs",
    "examples/coverage/plan.json", "examples/coverage/" + name + ".json"], { encoding:"utf8" });
  const skipped = run("skipped");
  assert.equal(skipped.status, 1);
  assert.match(skipped.stderr, /restore has no executed work/);
  const stale = run("stale");
  assert.equal(stale.status, 1);
  assert.match(stale.stdout, /1\/2 passed on r8/);
  assert.match(stale.stderr, /restore has the wrong build/);
  const fixed = run("complete");
  assert.equal(fixed.status, 0);
  assert.match(fixed.stdout, /2\/2 passed on r8/);
  assert.equal(run("plan").status, 2);
});
