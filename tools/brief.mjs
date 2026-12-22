// Runs a command, keeps the full log on disk and prints a short summary with the real exit code.
//
//   node tools/agent/brief.mjs npm test
//   node tools/agent/brief.mjs "npm run build && npm test"
import { spawnSync } from "node:child_process";
import { closeSync, fstatSync, openSync, readSync } from "node:fs";
import { join, relative } from "node:path";
import { stripVTControlCharacters } from "node:util";
import { stateDir } from "./lib.mjs";

const args = process.argv.slice(2);
if (!args.length) {
  console.error("usage: brief.mjs <command and arguments>");
  process.exit(2);
}
// One argument is a shell command line. Several are quoted so their spaces survive.
const quote = (s) => {
  if (/^[\w@%+=:,./\\-]+$/.test(s)) return s;
  return process.platform === "win32" ? `"${s.replaceAll('"', '\\"')}"` : `'${s.replaceAll("'", "'\\''")}'`;
};
const command = args.length === 1 ? args[0] : args.map(quote).join(" ");

const start = Date.now();
const log = join(stateDir(), `run-${start}-${process.pid}.log`);
const fd = openSync(log, "wx+");
const run = spawnSync(command, { shell: true, stdio: ["ignore", fd, fd] });
const code = run.status ?? 1;
const size = fstatSync(fd).size;
const tail = Buffer.alloc(Math.min(size, 256 * 1024));
readSync(fd, tail, 0, tail.length, size - tail.length);
closeSync(fd);

const where = relative(process.cwd(), log).replaceAll("\\", "/");
console.log(`${code ? "FAIL" : "PASS"} · exit ${code} · ${((Date.now() - start) / 1000).toFixed(1)}s · ${where}`);
if (run.error) console.error(run.error.message);
if (run.signal) console.error("Stopped by", run.signal);
const lines = stripVTControlCharacters(tail.toString()).split(/[\r\n]+/).filter((s) => s.trim());
const first = lines.findIndex((s) => /\b(error|fail|failed|failure|timeout|\w*Error)\b/i.test(s) && !/\b0 (errors?|fail)/i.test(s));
const summary = code
  ? [...(first < 0 ? [] : lines.slice(first, first + 8)), ...lines.slice(-5)]
  : lines.filter((s) => /\b(pass|passed|skipped|built in|tests?|files?)\b/i.test(s)).slice(-4);
for (const line of new Set(summary)) console.log(line.slice(0, 200));
process.exitCode = code;
