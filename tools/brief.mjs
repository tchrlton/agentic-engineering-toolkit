// Runs a command, keeps the full log on disk and prints a short summary with the real exit code.
//
//   node tools/agent/brief.mjs npm test
//   node tools/agent/brief.mjs "npm run build && npm test"
//   node tools/agent/brief.mjs --log saved.log      summarize a log that already exists
import { spawnSync } from "node:child_process";
import { closeSync, fstatSync, openSync, readSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { stripVTControlCharacters } from "node:util";
import { snapshot } from "./inputs.mjs";
import { root, stateDir } from "./lib.mjs";

const TAIL = 1024 * 1024;
const args = process.argv.slice(2);
const reading = args[0] === "--log";
if (reading ? args.length !== 2 : !args.length) stop("usage: brief.mjs <command and arguments>\n       brief.mjs --log <file>");

function stop(message) {
  console.error(message);
  process.exit(2);
}

// The last part of an open log. Windows PowerShell 5.1 redirects write UTF-16.
function readTail(fd) {
  const size = fstatSync(fd).size;
  const mark = Buffer.alloc(2);
  readSync(fd, mark, 0, 2, 0);
  const encoding = { fffe: "utf-16le", feff: "utf-16be" }[mark.toString("hex")] ?? "utf-8";
  const from = Math.max(0, size - TAIL) & ~1;
  const tail = Buffer.alloc(size - from);
  readSync(fd, tail, 0, tail.length, from);
  const text = stripVTControlCharacters(new TextDecoder(encoding).decode(tail));
  return { cut: from > 0, lines: text.split(/[\r\n]+/).filter((s) => s.trim()) };
}

// Totals printed by common runners: Vitest, Jest, node:test, Playwright, Mocha, pytest, Cargo, tsc and ESLint.
const totals = (s) =>
  /^\s*(Test Files|Tests|Test Suites):?\s+\d|^(ℹ|#) (tests|pass|fail|cancelled|skipped|todo) \d+$|^\s*\d+ (failed|flaky|skipped|did not run|passed|passing|failing|pending)\b|^=+ .*\d+ (failed|passed|errors?|skipped)\b.*=+$|^test result: |^Found \d+ errors?|^✖ \d+ problems?/.test(s);
const failedTotal = (s) => totals(s) && /\b[1-9]\d* (failed|failing|errors?)\b|^(ℹ|#) fail [1-9]/.test(s);
// Strongest evidence first, so a passing test named "handles error" is not reported as the failure.
const FAILURES = [
  /^\s*✖ failing tests:/,
  /^\s*FAIL\s+\S|^\s*not ok \d+|^\s*1\) \S|^\s*--- FAIL: |^---- .* stdout ----|^_{3,} .+ _{3,}$/,
  /error TS\d+|^error(\[E\d+\])?: /,
  /^\s*([\w.]+\.)?\w*(Error|Exception)( \[\w+\])?: /,
  /\b(error|fail|failed|failure|timeout)\b/i,
];
const place = /(❯|\bat|-->|location:|File)\s.*[:( ]\d+|^\S+\.\w+:\d+/;

function failure(lines) {
  let at = -1;
  for (const pattern of FAILURES) {
    at = lines.findIndex((s) => pattern.test(s) && !/\b0 (errors?|fail)/i.test(s));
    if (at >= 0) break;
  }
  const block = at < 0 ? [] : lines.slice(at, at + 8);
  // A long diff pushes the source location down. Keep the first one that follows.
  const where = at < 0 ? undefined : lines.slice(at + 8, at + 60).find((s) => place.test(s) && !/node:|node_modules/.test(s));
  return [...block, ...(where ? [where] : []), ...lines.filter(totals).slice(-8), ...lines.slice(-3)];
}

function success(lines) {
  const known = lines.filter(totals).slice(-8);
  if (known.length) return known;
  const likely = lines.filter((s) => /\b(pass|passed|skipped|built in|tests?|files?)\b/i.test(s)).slice(-4);
  return likely.length ? likely : lines.slice(-2);
}

function report({ lines, cut }, failed) {
  for (const line of new Set(failed ? failure(lines) : success(lines))) console.log(line.slice(0, 200));
  if (cut) console.log("Note: only the last 1 MiB was searched. An earlier failure would be missing here.");
}

if (reading) {
  let log;
  try {
    const fd = openSync(args[1], "r");
    log = readTail(fd);
    closeSync(fd);
  } catch (error) {
    stop(`Cannot read ${args[1]}: ${error.code ?? error.message}`);
  }
  const failed = log.lines.some((s) => failedTotal(s) || FAILURES[0].test(s) || FAILURES[2].test(s) || /^\s*(FAIL\s+\S|not ok \d|--- FAIL: )/.test(s));
  console.log(`LOG · command exit unknown · ${failed ? "failures recorded" : "no failure total found"} · ${args[1]}`);
  report(log, failed);
} else {
  // One argument is a shell command line. Several are quoted so their spaces survive.
  const quote = (s) => {
    if (/^[\w@%+=:,./\\-]+$/.test(s)) return s;
    return process.platform === "win32" ? `"${s.replaceAll('"', '\\"')}"` : `'${s.replaceAll("'", "'\\''")}'`;
  };
  const command = args.length === 1 ? args[0] : args.map(quote).join(" ");
  let top;
  try {
    top = root();
  } catch {
    stop("brief.mjs keeps its logs in the repository. Run it inside a Git checkout.");
  }
  const before = snapshot(top);
  const start = Date.now();
  const name = `run-${start}-${process.pid}`;
  const log = join(stateDir(top), name + ".log");
  const fd = openSync(log, "wx+");
  const run = spawnSync(command, { shell: true, stdio: ["ignore", fd, fd] });
  const code = run.status ?? 1;
  const output = readTail(fd);
  closeSync(fd);
  const record = { command, folder: relative(top, process.cwd()).replaceAll("\\", "/") || ".", exit: code,
    start: new Date(start).toISOString(), end: new Date().toISOString(), before, after: snapshot(top) };
  writeFileSync(join(stateDir(top), name + ".json"), JSON.stringify(record) + "\n");

  const where = relative(process.cwd(), log).replaceAll("\\", "/");
  console.log(`${code ? "FAIL" : "PASS"} · exit ${code} · ${((Date.now() - start) / 1000).toFixed(1)}s · ${where}`);
  if (run.error) console.error(run.error.message);
  if (run.signal) console.error("Stopped by", run.signal);
  if (!code && output.lines.some(failedTotal)) console.log("Note: the command exited 0 but its totals report failures.");
  report(output, code !== 0);
  process.exitCode = code;
}
