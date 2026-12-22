// Optional Stop hook. Runs the fast "stopCheck" command from agent-tools.json before Claude stops.
// Exit 0 lets Claude stop. Exit 2 sends it back with the failure. Does nothing until you add it to
// .claude/settings.json (see GUARDRAILS.md) and set stopCheck.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
let command;
try {
  command = JSON.parse(readFileSync(join(dir, "agent-tools.json"), "utf8")).stopCheck;
} catch { /* no config means no check */ }
if (!command) process.exit(0);

// Skip turns that changed no tracked files.
if (!execFileSync("git", ["status", "--porcelain", "--untracked-files=no"], { cwd: dir, encoding: "utf8" }).trim()) process.exit(0);

let session = "unknown";
try {
  session = String(JSON.parse(readFileSync(0, "utf8")).session_id).replace(/[^\w-]/g, "");
} catch { /* run without a session id */ }
const tries = join(tmpdir(), `agent-stop-${session}.tries`);

const run = spawnSync(command, { cwd: dir, shell: true, encoding: "utf8" });
if (run.status === 0) {
  rmSync(tries, { force: true });
  process.exit(0);
}

// Give up after three tries so an impossible check can't hold the session.
const count = (existsSync(tries) ? Number(readFileSync(tries, "utf8")) : 0) + 1;
if (count > 3) {
  rmSync(tries, { force: true });
  console.log(JSON.stringify({ systemMessage: "Checks still failing after three tries" }));
  process.exit(0);
}
writeFileSync(tries, String(count));
process.stderr.write(
  `Checks failed:\n${((run.stdout || "") + (run.stderr || "")).slice(-8000)}\n` +
    "If a check is wrong or you can't reach something, don't work around it. Say what's blocking you.\n",
);
// Empty stdout with "no such file" on stderr can look like a missing script.
console.log("Checks failed");
process.exit(2);
