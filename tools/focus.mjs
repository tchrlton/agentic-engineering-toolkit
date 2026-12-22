// Prints a definition or line range from up to four files within one small output budget.
//
//   node tools/agent/focus.mjs src/app.ts startServer
//   node tools/agent/focus.mjs src/app.ts 40..80 src/config.ts loadConfig
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const args = process.argv.slice(2);
const known = args[0]?.match(/^--known=([a-f0-9]{16})$/)?.[1];
if (known) args.shift();
const short = args[0] === "--short";
if (short) args.shift();
if (!args.length || args.length % 2 || args.length > 8) {
  console.error("Usage: focus.mjs [--known=hash] [--short] <file> <literal|line|start..end> [file query]… (up to 4 pairs)");
  process.exit(2);
}

function locate(lines, query) {
  const range = /^(\d+)(?:\.\.(\d+))?$/.exec(query);
  if (range) {
    const at = Number(range[1]) - 1;
    const end = Number(range[2] ?? range[1]);
    if (at < 0 || at >= lines.length || end <= at) throw Error("Invalid line range");
    if (range[2]) return { at, start: at, end: Math.min(end, lines.length), label: query };
    return windowAt(lines, at, query);
  }
  if (!query) throw Error("Empty query");
  const hits = lines.flatMap((line, i) => (line.includes(query) ? [i] : []));
  if (!hits.length) throw Error("No matching lines");
  const at =
    hits.find((i) => {
      const prefix = lines[i].slice(0, lines[i].indexOf(query));
      return /\b(function|class|interface|type|const|let|enum)\s+$/.test(prefix);
    }) ?? hits[0];
  const locations = hits
    .slice(0, 8)
    .map((i) => i + 1)
    .join(", ");
  return windowAt(
    lines,
    at,
    hits.length + " match(es) at " + locations + (hits.length > 8 ? "…" : ""),
  );
}

function windowAt(lines, at, label) {
  return { at, start: Math.max(0, at - 2), end: Math.min(lines.length, at + 16), label };
}

const files = new Map();
const budget = Math.floor((short ? 1600 : 3600) / (args.length / 2));
for (let i = 0; i < args.length; i += 2) {
  const path = args[i];
  const query = args[i + 1];
  const name = path.length > 100 ? "…" + path.slice(-99) : path;
  try {
    if (!files.has(path)) {
      files.set(path, { lines: readFileSync(path, "utf8").split(/\r?\n/), shown: new Set() });
    }
    const { lines, shown } = files.get(path);
    const { at, start, end, label } = locate(lines, query);
    const hash = createHash("sha256").update(JSON.stringify([path, query, budget, start, end, label, lines.slice(start,end)])).digest("hex").slice(0,16);
    console.log(name + ":" + (at + 1) + " · " + label.slice(0, 90) + " · " + hash);
    if (known === hash) {
      console.log("Unchanged range · reuse prior excerpt");
      continue;
    }
    let remaining = budget;
    for (let n = start; n < end; n++) {
      if (shown.has(n)) {
        const first = n;
        while (n + 1 < end && shown.has(n + 1)) n++;
        console.log("↳ " + (first + 1) + "–" + (n + 1) + " above");
        continue;
      }
      const line = n + 1 + " " + lines[n];
      const width = Math.min(remaining - 1, 220);
      if (width < 40) {
        console.log("… continue at " + (n + 1));
        break;
      }
      const excerpt = line.length > width ? line.slice(0, width - 1) + "…" : line;
      console.log(excerpt);
      if (line.length <= width || width === 220) shown.add(n);
      remaining -= excerpt.length + 1;
    }
  } catch (error) {
    console.error(name + ": " + (error.code ?? error.message));
    process.exitCode = 1;
  }
}
