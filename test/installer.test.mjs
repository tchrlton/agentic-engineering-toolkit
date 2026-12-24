import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, linkSync, symlinkSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { install, loadModules, plan } from "../bin/toolkit.mjs";

const made = [];
const temp = () => (made.push(mkdtempSync(join(tmpdir(), "toolkit-"))), made.at(-1));
after(() => made.forEach((dir) => rmSync(dir, { recursive: true, force: true })));
const both = ["claude", "codex"];
const cli = (args, env = {}) => spawnSync(process.execPath, ["bin/toolkit.mjs", ...args], { encoding: "utf8", env: { ...process.env, ...env } });

test("every module installs into an empty target, then audits clean", () => {
  const modules = loadModules();
  for (const home of [true, false]) {
    const target = temp();
    const names = Object.keys(modules).filter((n) => (modules[n].scope === "home") === home);
    const make = () => plan({ target, names, clients: both, home });
    assert.ok(make().every((f) => f.state === "missing"));
    install(target, make());
    assert.ok(make().every((f) => f.state === "same"));
  }
});

test("a changed file blocks the whole install, and --replace keeps a backup", () => {
  const target = temp();
  mkdirSync(join(target, "tools/agent"), { recursive: true });
  writeFileSync(join(target, "tools/agent/brief.mjs"), "mine");
  const make = () => plan({ target, names: ["tools"], clients: both });
  assert.throws(() => install(target, make()), /Nothing written/);
  assert.deepEqual(readdirSync(join(target, "tools/agent")), ["brief.mjs"]);
  const backup = install(target, make(), { replace: true });
  assert.equal(readFileSync(join(backup, "tools/agent/brief.mjs"), "utf8"), "mine");
  assert.ok(make().every((f) => f.state === "same"));
});

test("files that belong to the user are never overwritten, even with --replace", () => {
  const target = temp();
  writeFileSync(join(target, "AGENTS.md"), "my rules");
  install(target, plan({ target, names: ["starter"], clients: both }), { replace: true });
  assert.equal(readFileSync(join(target, "AGENTS.md"), "utf8"), "my rules");
  assert.ok(existsSync(join(target, "docs/handoffs/CURRENT.md")));
});

test("Windows line endings do not count as a change", () => {
  const target = temp();
  install(target, plan({ target, names: ["tools"], clients: both }));
  const file = join(target, "tools/agent/focus.mjs");
  writeFileSync(file, readFileSync(file, "utf8").replaceAll("\n", "\r\n"));
  assert.ok(plan({ target, names: ["tools"], clients: both }).every((f) => f.state === "same"));
});

test("each client gets the decision template and the toolkit license", () => {
  const target = temp();
  const names = ["skill/architect", "skill/handoff", "skill/refine"];
  install(target, plan({ target, names, clients: both }));
  assert.deepEqual(readFileSync(join(target, ".agent-toolkit/LICENSE")), readFileSync("LICENSE"));
  for (const client of [".claude", ".agents"]) {
    for (const [from, to] of [
      ["skills", "architect/assets/architecture-brief.md"],
      ["skills", "handoff/SKILL.md"],
      ["skills", "refine/SKILL.md"],
    ]) {
      assert.deepEqual(readFileSync(join(target, client, "skills", to)), readFileSync(join(from, to)));
    }
  }
});

test("--client limits the destinations", () => {
  const paths = plan({ target: temp(), names: ["skill/refine"], clients: ["codex"] }).map((f) => f.to);
  assert.ok(paths.includes(".agents/skills/refine/SKILL.md"));
  assert.ok(paths.every((p) => p.startsWith(".agents/") || p === ".agent-toolkit/LICENSE"));
});

test("the command line installs to home, resolves the hook path and refuses mistakes", () => {
  const home = temp();
  const env = { HOME: home, USERPROFILE: home };
  const done = cli(["install", "home", "roles"], env);
  assert.equal(done.status, 0, done.stderr);
  const role = readFileSync(join(home, ".claude/agents/specialist.md"), "utf8");
  const [hook, name] = JSON.parse(/args: (.*)/.exec(role)[1]);
  assert.equal(name, "specialist");
  assert.ok(existsSync(hook), hook);
  assert.equal(cli(["audit", "home", "roles"], env).status, 0);
  assert.equal(cli(["install", "home", "starter"], env).status, 2);
  assert.equal(cli(["install", home, "starter"], env).status, 2);
  assert.equal(cli(["install", ".", "starter"], env).status, 2);
  assert.equal(cli(["preview", temp(), "nope"], env).status, 2);
  assert.equal(cli(["audit", temp(), "starter"], env).status, 1);
});

test("a linked backup directory cannot redirect private files", () => {
  const target = temp(), outside = temp();
  symlinkSync(outside, join(target, ".agent-toolkit-backup"), "junction");
  mkdirSync(join(target, ".agent-toolkit"));
  const file = join(target, ".agent-toolkit/LICENSE");
  writeFileSync(file, "mine");
  const files = plan({ target, names: ["starter"], clients: both });
  assert.throws(() => install(target, files, { replace: true }), /backup directory/);
  assert.deepEqual(readdirSync(outside), []);
  assert.equal(readFileSync(file, "utf8"), "mine");
});

test("replacement preserves hard links, earlier backups and changed seeds", () => {
  const target = temp(), original = join(target, "original");
  mkdirSync(join(target, ".agent-toolkit"));
  const file = join(target, ".agent-toolkit/LICENSE");
  writeFileSync(original, "first");
  linkSync(original, file);
  const make = () => plan({ target, names: ["starter"], clients: both });
  const opts = { replace: true, now: new Date() };
  const stale = make();
  writeFileSync(join(target, "AGENTS.md"), "my rules");
  assert.throws(() => install(target, stale, opts), /changed since preview/);
  const first = install(target, make(), opts);
  writeFileSync(file, "second");
  const second = install(target, make(), opts);
  assert.equal(readFileSync(original, "utf8"), "first");
  assert.equal(readFileSync(join(first, ".agent-toolkit/LICENSE"), "utf8"), "first");
  assert.equal(readFileSync(join(second, ".agent-toolkit/LICENSE"), "utf8"), "second");
});

test("Claude settings stay out of Codex-only installations", () => {
  assert.equal(cli(["preview", temp(), "guardrails", "--client", "codex"]).status, 2);
});
