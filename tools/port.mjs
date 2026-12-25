// Dev port helper. No dependencies. Two uses:
//   node tools/agent/port.mjs                      prints the first free TCP port from 4400 up
//   node tools/agent/port.mjs --stop <pid-file>    stops the process in that file, only if it is
//                                                still running from this worktree
// The pid file holds one pid. A pid that is gone, or that runs from another folder, is never
// stopped; the script says why and exits 0 (gone) or 1 (refused). "From this worktree" means
// the process's command line contains this repo's root path.

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import net from "node:net";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { root } from "./lib.mjs";

export const START_PORT = 4400;

// Pure: the first port from `start` for which `isFree` resolves true, trying `tries` ports in
// order (start, start + 1, ...). Returns null if none is free.
export async function firstFreePort(isFree, start = START_PORT, tries = 200) {
  for (let i = 0; i < tries; i++) {
    const port = start + i;
    if (await isFree(port)) return port;
  }
  return null;
}

// Pure: whether a pid may be stopped. `commandLine` is null when the process is not running.
export function stopDecision({ pid, commandLine, root }) {
  if (commandLine === null) return { stop: false, gone: true, reason: `pid ${pid} is not running` };
  const normalized = normalizePath(root);
  const matches = normalizePath(commandLine).split(normalized);
  const inTree = matches.some((part, i) => i > 0 &&
    /(?:^|[\s"'=])$/.test(matches[i - 1]) && /^(?:$|[\/\s"'])/.test(part));
  if (!inTree || !Number.isSafeInteger(pid) || pid <= 1) {
    return {
      stop: false,
      gone: false,
      reason: `pid ${pid} is running, but not from this worktree (${root}); not stopping it`,
    };
  }
  return { stop: true, gone: false, reason: `pid ${pid} runs from this worktree` };
}

function normalizePath(text) {
  return process.platform === "win32" ? text.replaceAll("\\", "/").toLowerCase() : text;
}

// Real check: can a TCP server listen on this port? Uses the default host, which is the
// strictest check (it also fails when something listens on all interfaces).
export function isPortFree(port) {
  return new Promise((done) => {
    const server = net.createServer();
    server.once("error", () => done(false));
    server.listen(port, () => server.close(() => done(true)));
  });
}

// Real lookup: the command line of a pid, or null if no such process is running.
export function commandLineOf(pid) {
  // Signal 0 only tests existence, and is far cheaper than PowerShell. Only ESRCH proves the
  // process is gone; success or EPERM (alive, not ours) falls through to the real lookup.
  try {
    process.kill(pid, 0);
  } catch (error) {
    if (error.code === "ESRCH") return null;
  }
  const result =
    process.platform === "win32"
      ? spawnSync(
          "powershell.exe",
          [
            "-NoProfile",
            "-Command",
            `(Get-CimInstance Win32_Process -Filter "ProcessId=${pid}").CommandLine`,
          ],
          { encoding: "utf8" },
        )
      : spawnSync("ps", ["-o", "args=", "-p", String(pid)], { encoding: "utf8" });
  const text = (result.stdout ?? "").trim();
  return text === "" ? null : text;
}

function stopFromPidFile(file) {
  const path = resolve(file);
  if (!existsSync(path)) {
    console.error(`[port] No pid file at ${path}.`);
    return 1;
  }
  const text = readFileSync(path, "utf8").trim();
  if (!/^\d+$/.test(text)) {
    console.error(`[port] ${path} does not hold a pid. Not stopping anything.`);
    return 1;
  }
  const pid = Number(text);
  if (!Number.isSafeInteger(pid) || pid <= 1) return 1;
  const commandLine = commandLineOf(pid);
  // The repository root (a git spawn) is only needed when the process is still running.
  const decision = stopDecision({ pid, commandLine, root: commandLine === null ? "" : root() });
  if (!decision.stop) {
    console.log(`[port] ${decision.reason}.`);
    if (decision.gone) {
      rmSync(path, { force: true });
      return 0;
    }
    return 1;
  }
  process.kill(pid);
  rmSync(path, { force: true });
  console.log(`[port] Stopped pid ${pid} and removed ${path}.`);
  return 0;
}

async function main(argv) {
  const { values } = parseArgs({ args: argv, options: { stop: { type: "string" } } });
  if (values.stop !== undefined) return stopFromPidFile(values.stop);

  const port = await firstFreePort(isPortFree);
  if (port === null) {
    console.error(`[port] No free port found from ${START_PORT} up.`);
    return 1;
  }
  console.log(port);
  return 0;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) process.exit(await main(process.argv.slice(2)));
