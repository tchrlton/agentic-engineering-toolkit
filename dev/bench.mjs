import assert from "node:assert/strict";
import { jsDraw, rustDraw, nativeBatch, batch } from "../evals/compare.mjs";

const engines = { js: batch(jsDraw), wasm: batch(rustDraw()), native: nativeBatch };
for (const n of [1,3,32,173,10000]) {
  for (const [wins, losses] of [[0,0],[n,0],[0,n],[n>>2,n>>1]]) {
    const expected = engines.js(wins,losses,n);
    assert.deepEqual(engines.wasm(wins,losses,n), expected);
    assert.deepEqual(engines.native(wins,losses,n), expected);
  }
}

const names = Object.keys(engines);
const times = {js:[], wasm:[], native:[]};
const expected = engines.js(2500,1500,10000);
for (let i=0; i<5; i++) {
  for (const name of names) {
    const start = performance.now();
    const draws = engines[name](2500,1500,10000);
    times[name].push(performance.now()-start);
    assert.deepEqual(draws, expected);
  }
  names.push(names.shift());
}
for (const [name, values] of Object.entries(times)) {
  console.log(name, values.sort((a,b)=>a-b)[2].toFixed(2), "ms median for 2000 draws of 10000 cases");
}
