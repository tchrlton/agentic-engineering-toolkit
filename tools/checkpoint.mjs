// Records where the work stands: the latest note in checkpoint.txt, all notes in progress.jsonl.
//
//   node tools/agent/checkpoint.mjs "outcome" "check and result" "risk" "next action"
import { appendFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { git, stateDir } from "./lib.mjs";

const fields = process.argv.slice(2);
if (fields.length !== 4 || fields.some((s) => !s.trim() || s.length > 220 || /[\r\n]/.test(s))) {
  console.error('usage: checkpoint.mjs "outcome" "check and result" "risk" "next action"  (one line each, 220 characters)');
  process.exit(2);
}
const [outcome, evidence, risk, next] = fields;
const changes = git("status", "--porcelain", "--no-renames", "-zuall").split("\0").filter(Boolean);
const branch = git("branch", "--show-current") || "detached";
const head = git("rev-parse", "HEAD");
const note = [
  `${branch} ${head}`,
  `Pending ${changes.slice(0, 6).join(", ") || "none"}${changes.length > 6 ? " (see git status)" : ""}`,
  `Outcome · ${outcome}`,
  `Evidence · ${evidence}`,
  `Risk · ${risk}`,
  `Next · ${next}`,
].join("\n");
const state = stateDir();
const entry = { at: new Date().toISOString(), branch, head, pending: changes.length, outcome, evidence, risk, next };
appendFileSync(join(state, "progress.jsonl"), JSON.stringify(entry) + "\n");
writeFileSync(join(state, "checkpoint.txt"), note + "\n");
console.log(note);
