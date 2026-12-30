// Cooperative local admission for foreground commands and live eval adapters.
// Leave interrupted leases in place: a descendant may still be spending quota.
import { spawn } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { isAbsolute, join } from "node:path";
import { pathToFileURL } from "node:url";

const dir = process.env.AGENT_USAGE_DIR || join(homedir(), ".agent-usage");
const stop = join(dir, "stopped");
const slots = ["slot-1", "slot-2"].map(name => join(dir, name));
export const capacity = slots.length;
export const limited = text => /\b(?:rate ?limit(?:ed|ing)?|(?:usage|subscription|session|weekly|spending) limit|hit (?:your |the )?limit|quota|too many requests|limit reached|429)\b/i.test(String(text).replaceAll(/[-_]/g, " "));

// A clear error can precede process exit. Check weaker hints only on failure.
export function watchErrors(stream, forward = false) {
  let tail = "", stopped = false;
  stream.setEncoding("utf8").on("data", chunk => {
    if (forward) process.stderr.write(chunk);
    const text = tail + chunk;
    tail = text.slice(-4096);
    if (!stopped && /\b(?:rate_limit_error|insufficient_quota|HTTP(?:\/\S+)? 429|too many requests|(?:usage|rate|session) limit (?:reached|exceeded)|quota exceeded)\b/i.test(text)) {
      stopLaunches();
      stopped = true;
    }
  });
  return code => stopped || code === 75 || (code !== 0 && limited(tail));
}

function prepare() {
  if (!isAbsolute(dir)) throw Error("AGENT_USAGE_DIR must be absolute");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  if (!lstatSync(dir).isDirectory()) throw Error("Unsafe usage directory");
}

export function stopLaunches() {
  prepare();
  writeFileSync(stop, new Date().toISOString(), { mode: 0o600 });
}

export function checkStop() {
  if (existsSync(stop)) throw Error("Shared quota stop. Verify recovery before using usage.mjs reset.");
}

export function reserve(role) {
  prepare();
  checkStop();
  // Helpers can use only the second slot. A main job can use either.
  for (const file of role === "helper" ? slots.slice(1) : slots) {
    try {
      writeFileSync(file, JSON.stringify({ pid: process.pid, since: new Date().toISOString() }), { flag: "wx", mode: 0o600 });
    } catch (error) {
      if (error.code === "EEXIST") continue;
      throw error;
    }
    const release = () => rmSync(file);
    try { checkStop(); } catch (error) { release(); throw error; }
    return release;
  }
}

// Clear a quota stop only once no lease is held, so a reset cannot hide a running job.
export function reset() {
  prepare();
  if (slots.some(path => existsSync(path))) throw Error("Wait for active jobs before reset");
  rmSync(stop, { force: true });
}

async function main([action, command, ...args]) {
  prepare();
  if (action === "status" && !command) {
    console.log(JSON.stringify({ dir, stopped: existsSync(stop),
      slots: slots.map(path => existsSync(path) ? readFileSync(path, "utf8") : null) }));
    return;
  }
  if (action === "reset" && !command) return reset();
  if (!["run", "helper"].includes(action) || !command)
    throw Error("Expected status, reset, run <program> [args...] or helper <program> [args...]");
  const parent = process.env.AGENT_USAGE_ROLE;
  if (parent && !(parent === "run" && action === "helper")) throw Error("Nested launch blocked");
  const release = reserve(action);
  if (!release) throw Error("Usage slot busy. Defer this job.");
  try {
    const child = spawn(command, args, { stdio: ["inherit", "inherit", "pipe"],
      env: { ...process.env, AGENT_USAGE_ROLE: action } });
    const quota = watchErrors(child.stderr, true);
    const code = await new Promise((resolve, reject) => {
      child.once("error", reject);
      child.once("close", resolve);
    });
    if (quota(code)) stopLaunches();
    process.exitCode = code ?? 1;
  } finally {
    release();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await main(process.argv.slice(2));
