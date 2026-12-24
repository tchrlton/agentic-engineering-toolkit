// Exercise the public CLI in an empty project without touching a client's settings.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("../bin/toolkit.mjs", import.meta.url));
const target = mkdtempSync(join(tmpdir(), "toolkit-example-"));
const skill = join(target, ".agents/skills/review/SKILL.md");
function run(command, expected) {
  const result = spawnSync(process.execPath, [cli, command, target, "skill/review", "--client", "codex"],
    { encoding: "utf8" });
  assert.equal(result.status, expected, result.stderr);
  return result.stdout;
}

try {
  assert.match(run("preview", 0), /add +\.agents\/skills\/review/);
  assert.deepEqual(readdirSync(target), []);
  console.log("Preview left the project empty.");
  run("install", 0);
  assert.deepEqual(readFileSync(skill), readFileSync(new URL("../skills/review/SKILL.md", import.meta.url)));
  assert.match(run("audit", 0), /same +\.agents\/skills\/review/);
  console.log("Installed review matches the source.");
  writeFileSync(skill, "local edit");
  assert.match(run("audit", 1), /changed +\.agents\/skills\/review/);
  run("install", 1);
  assert.equal(readFileSync(skill, "utf8"), "local edit");
  console.log("Audit detected the edit and reinstall preserved it.");
} finally {
  rmSync(target, { recursive: true, force: true });
}
