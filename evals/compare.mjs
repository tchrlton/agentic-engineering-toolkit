import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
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

export function batch(draw) {
  return (wins, losses, total) => Array.from({length: 2000}, (_, i) =>
    draw(wins, losses, total, Math.imul(i + 1, 2654435761) >>> 0));
}

export function nativeBatch(wins, losses, total) {
  const filename = process.platform === "win32" ? "resample.exe" : "resample";
  const binary = fileURLToPath(new URL("../.agent-work/" + filename, import.meta.url));
  if (!existsSync(binary)) throw Error("Run npm run build:native first");
  const draws = JSON.parse(execFileSync(binary, [wins, losses, total].map(String), {encoding:"utf8"}));
  if (!Array.isArray(draws) || draws.length !== 2000 ||
      draws.some(n => !Number.isInteger(n) || Math.abs(n) > total))
    throw Error("Invalid native resampling result");
  return draws;
}

export function compare(suite, runs, draw = jsDraw) {
  return compareBatch(suite, runs, batch(draw));
}

export function compareBatch(suite, runs, sample) {
  const { summary, rows, effort } = evaluate(suite, runs);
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
  const draws = sample(wins, losses, total).sort((a,b) => a-b);
  return { baseline:summary[0].variant, candidate:summary[1].variant, effort, total, wins, losses,
    ties:total-wins-losses, reliableRateChange:(wins-losses)/total,
    bootstrapRange95:[draws[49]/total,draws[1949]/total] };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const args = process.argv.slice(2);
  const rust = args[0] === "--rust";
  const native = args[0] === "--native";
  if (rust || native) args.shift();
  if (![0,2].includes(args.length)) throw Error("Expected [--rust | --native] [suite.json runs.json]");
  const read = f => JSON.parse(readFileSync(f, "utf8"));
  const result = compareBatch(read(args[0] ?? new URL("suite.json", import.meta.url)),
    read(args[1] ?? new URL("sample.json", import.meta.url)), native ? nativeBatch : batch(rust ? rustDraw() : jsDraw));
  console.log(JSON.stringify({sample:!args.length, engine:native ? "rust-native" : rust ? "rust-wasm" : "js", ...result},null,2));
}
