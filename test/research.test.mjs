import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseRegister, select } from "../research/register.mjs";
import "../research/routing-check.mjs";

const text = readFileSync("research/register.md","utf8");
test("research entries require a dated source and evidence appropriate to the stage", () => {
  const entries = parseRegister(text);
  assert.ok(select(entries,"validated").length);
  assert.throws(() => parseRegister(text.replace(/^- Limits: .+$/m,"")), /missing Limits/);
  assert.throws(() => parseRegister(text.replace("evals/run.mjs","missing.mjs")), /missing local Artifact/);
  assert.throws(() => parseRegister(text.replace(/^- Revisit: .+$/m,"- Revisit: 2025-02-30")), /dates/);
});
test("review dates include the deadline and searches include the source", () => {
  const entries = parseRegister(text);
  const example = select(entries,"find","addy osmani");
  assert.ok(example.length);
  assert.equal(select(example,"due","","2000-01-01").length,0);
  assert.deepEqual(select(example,"due","",example[0].Revisit),example);
});
