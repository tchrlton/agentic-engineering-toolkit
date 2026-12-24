import assert from "node:assert/strict";
import { jsDraw, rustDraw } from "../evals/compare.mjs";

const wasm = rustDraw();
for (const n of [1,3,32,173,10000]) {
  for (const [wins, losses] of [[0,0],[n,0],[0,n],[n>>2,n>>1]]) {
    for (let i = 1; i <= 100; i++) {
      const args = [wins,losses,n,Math.imul(i,2654435761)>>>0];
      assert.equal(wasm(...args),jsDraw(...args));
    }
  }
}

function measure(draw) {
  const start = performance.now();
  let check = 0;
  for (let i=1; i<=2000; i++) check += draw(2500,1500,10000,Math.imul(i,2654435761)>>>0);
  return { ms:performance.now()-start, check };
}
const runs = [[],[]];
for (let i=0; i<5; i++) {
  const order = i%2 ? [1,0] : [0,1];
  const results = order.map(j => measure([jsDraw,wasm][j]));
  assert.equal(results[0].check,results[1].check);
  order.forEach((j,k) => runs[j].push(results[k].ms));
}
const [jsMs,rustMs] = runs.map(times => times.sort((a,b)=>a-b)[2]);
console.log({draws:2000, cases:10000, jsMs, rustMs, speedup:jsMs/rustMs});
