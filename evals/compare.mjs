import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { evaluate } from "./run.mjs";

export function rustDraw() {
  const wasm = readFileSync(new URL("../.agent-work/resample.wasm", import.meta.url));
  return new WebAssembly.Instance(new WebAssembly.Module(wasm)).exports.draw;
}

// Reference algorithm. The same deterministic random stream drives both implementations.
export function jsDraw(wins, losses, total, seed) {
  let delta = 0;
  for (let i = 0; i < total; i++) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed = (seed ^ (seed << 5)) >>> 0;
    const index = Math.floor(seed * total / 4294967296);
    if (index < wins) delta++;
    else if (index < wins + losses) delta--;
  }
  return delta;
}

export function compare(suite, runs, draw = jsDraw) {
  const { summary, rows } = evaluate(suite, runs);
  if (summary.length !== 2) throw Error("Provide exactly two matched variants");
  const failed = summary.map(({variant}) => new Set(rows.filter(r => r.variant === variant && !r.ok).map(r => r.id)));
  const total = suite.cases.length;
  if (total > 100000) throw Error("Split the analysis into smaller suites");
  let wins = 0, losses = 0;
  for (const {id} of suite.cases) {
    const [a,b] = failed.map(set => set.has(id));
    if (a && !b) wins++;
    if (!a && b) losses++;
  }
  // Resample whole cases, keeping repeated trials together.
  const draws = Array.from({length: 2000}, (_,i) =>
    draw(wins, losses, total, Math.imul(i+1, 2654435761) >>> 0)).sort((a,b) => a-b);
  return { baseline:summary[0].variant, candidate:summary[1].variant, total, wins, losses,
    ties:total-wins-losses, reliableRateChange:(wins-losses)/total,
    bootstrapRange95:[draws[49]/total,draws[1949]/total] };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const args = process.argv.slice(2);
  const rust = args[0] === "--rust";
  if (rust) args.shift();
  if (![0,2].includes(args.length)) throw Error("Expected [--rust] [suite.json runs.json]");
  const read = f => JSON.parse(readFileSync(f, "utf8"));
  const result = compare(read(args[0] ?? new URL("suite.json", import.meta.url)),
    read(args[1] ?? new URL("sample.json", import.meta.url)), rust ? rustDraw() : jsDraw);
  console.log(JSON.stringify({sample:!args.length, engine:rust ? "rust-wasm" : "js", ...result},null,2));
}
