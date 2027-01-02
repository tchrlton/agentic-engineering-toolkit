import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { batch, jsDraw } from "../evals/compare.mjs";

const file = ".agent-work/resample.wasm";
const bytes = readFileSync(file);
const digest = "sha256:" + createHash("sha256").update(bytes).digest("hex");
for (const action of ["validate-wasm", "verify-wasm-leaf"]) {
  const args = [action, "--target", "wasm32-core", "--wasm", file, "--json"];
  const result = JSON.parse(execFileSync(process.env.ZERO || "zero", args, { encoding: "utf8" }));
  assert.equal(result.ok, true);
  assert.equal((result.leaf ?? result.facts).sha256, digest);
  if (action === "verify-wasm-leaf") {
    assert.equal(result.facts.loops, result.facts.boundedLoops);
    console.log(digest, result.facts);
  }
}
const { draw } = new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;
for (const counts of [[0,0,0], [0,0,1], [1,0,1], [0,1,1], [1,1,3], [31,48,100], [3100,4800,10000]]) {
  assert.deepEqual(batch(draw)(...counts), batch(jsDraw)(...counts));
}
console.log("14,000 draws matched the JavaScript reference.");
