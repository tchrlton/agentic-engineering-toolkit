// The one gate before a PR is merged. Run it on a committed, clean branch.
//
//   node tools/agent/prepr.mjs            fetch, MERGE origin/<base> into this branch, run checks
//   node tools/agent/prepr.mjs --plan     print the checks for the current diff; changes nothing
//
// A pass writes .agent-work/prepr.json with the exact head and base. land.mjs requires that receipt.
import { spawnSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { git, loadConfig, root, stateDir } from "./lib.mjs";
import { selectChecks } from "./scope.mjs";

const args = process.argv.slice(2);
if (args.some((a) => a !== "--plan")) fail("usage: prepr.mjs [--plan]", 2);
const ROOT = root();
process.chdir(ROOT);

function fail(message, code = 1) {
  console.error(`[prepr] FAIL  ${message}`);
  process.exit(code);
}
const run = (...a) => spawnSync("git", a, { stdio: "inherit" }).status === 0;
const changed = (base, head) =>
  git("diff", "--name-only", "--no-renames", "-z", `${base}...${head}`).split("\0").filter(Boolean);

const receipt = args.includes("--plan") ? null : join(stateDir(ROOT), "prepr.json");
if (receipt) rmSync(receipt, { force: true });
const config = loadConfig(ROOT);
const upstream = `origin/${config.base}`;
if (typeof config.check !== "string" || !config.check.trim()) fail('set "check" in agent-tools.json to the command that proves a change works');

if (args.includes("--plan")) {
  const { commands, docsOnly } = selectChecks(changed(upstream, "HEAD"), config);
  console.log(docsOnly ? "[prepr] documentation only" : "[prepr] plan");
  for (const command of commands) console.log(`  ${command}`);
  process.exit(0);
}

if (git("status", "--porcelain", "-uall")) fail("commit pending changes first");
if (!run("fetch", "origin", config.base)) fail(`git fetch origin ${config.base} failed`);
if (!run("merge", "--no-edit", upstream)) {
  const conflicts = git("diff", "--name-only", "--diff-filter=U").split("\n").filter(Boolean);
  if (conflicts.length) run("merge", "--abort");
  fail(`could not merge ${upstream}. ${conflicts.length ? "Merge aborted, nothing changed. Conflicts: " + conflicts.join(", ") : ""}`);
}

const head = git("rev-parse", "HEAD");
const base = git("rev-parse", upstream);
const { commands } = selectChecks(changed(base, head), config);
for (const command of commands) {
  console.log(`[prepr] ${command}`);
  const status = spawnSync(command, { shell: true, stdio: "inherit" }).status;
  if (status !== 0) fail(`${command} exited ${status}`);
}
if (git("status", "--porcelain", "-uall") || git("rev-parse", "HEAD") !== head || git("rev-parse", upstream) !== base)
  fail("the tree, head or base changed while checks ran; run again on the final head");
writeFileSync(receipt, JSON.stringify({ passed: true, head, base, commands, at: new Date().toISOString() }, null, 2) + "\n");
console.log(`[prepr] PASS  ${head} against ${base}${commands.length ? "" : " (documentation only)"}`);
