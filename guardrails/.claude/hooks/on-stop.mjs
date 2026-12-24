// Optional Claude Code Stop hook. Only enable in a trusted checkout.
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const event = JSON.parse(readFileSync(0, "utf8"));
if (event.stop_hook_active) process.exit(0);

let command;
try {
  command = JSON.parse(readFileSync(join(dir, "agent-tools.json"), "utf8")).stopCheck;
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
if (!command) process.exit(0);
const dirty = execFileSync("git", ["status", "--porcelain"], { cwd: dir, encoding: "utf8" });
if (!dirty.trim()) process.exit(0);

// Never forward arbitrary project logs to the model.
const run = spawnSync(command, { cwd: dir, shell: true, stdio: "ignore", timeout: 45000 });
if (run.status === 0) process.exit(0);
console.error("Project stopCheck failed or timed out. Inspect the check locally. Report unresolved failures.");
process.exit(2);
