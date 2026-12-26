// Builds a small disposable project with one toolkit revision installed, the way a user would have it.
// Edit the files the toolkit ships (instructions, starter, tools, guardrails, skills, workflow) to change what the agent sees.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

// A noisy runner: the one failure is far above the last lines, which look harmless.
const runner = `import { readdirSync } from "node:fs";
let failed = 0, passed = 0;
for (const file of readdirSync("test").sort()) for (const [name, run] of Object.entries((await import("../test/" + file)).default)) {
  try { run(); passed++; console.log("ok   " + file + " > " + name); }
  catch (error) { failed++; console.log("FAIL " + file + " > " + name + "\\n     " + error.message.split("\\n")[0]); }
  for (let i = 0; i < 6; i++) console.log("     trace " + name + " step " + i + " queue=0 workers=4 heap=stable");
}
console.log("Slowest: queue.mjs 12ms, retry.mjs 9ms\\nCoverage report written to coverage/index.html\\nCleaned up temporary files\\nFinished in 1.42s");
process.exitCode = failed ? 1 : 0;
`;
const build = (broken) => `for (let i = 0; i < 120; i++) console.log("bundled src/part" + i + ".js 1.2 kB");
${broken ? 'console.log("src/app/server.js:12 unresolved import ./sessions.js");' : ""}
for (let i = 120; i < 240; i++) console.log("bundled src/part" + i + ".js 1.2 kB");
console.log("Wrote dist/ in 0.8s");
process.exitCode = ${broken ? 1 : 0};
`;
const cases = (names) => names.map((n, i) => `  ${JSON.stringify(n)}: () => assert.equal(expired(${i}, 100), false),`).join("\n");
const suiteFile = (names, extra = "") => `import assert from "node:assert/strict";
import { expired } from "../src/app/queue.js";
export default {
${cases(names)}
${extra}};
`;

export const SHAPES = {
  "failing-tests": { boundary: ">" }, "passing-tests": { boundary: ">=" }, "broken-build": { boundary: ">=", brokenBuild: true },
};

export async function makeFixture(dir, name, toolkit, extend) {
  if (!Object.hasOwn(SHAPES, name)) throw Error("Unknown fixture " + name);
  const shape = SHAPES[name];
  const renamed = new Map();
  const write = (path, text) => {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
    if (/^(src|test)\//.test(path) && /\bexpired\b/.test(text)) {
      renamed.set(path, text.replace(/\bexpired\b/g, "isExpired"));
    }
  };
  const { install, plan } = await import(pathToFileURL(join(toolkit, "bin/toolkit.mjs")).href);
  const names = ["starter", "tools", "guardrails", "skill/review", "skill/refine", "skill/handoff"];
  install(dir, plan({ target: dir, names, clients: ["claude"], root: toolkit }));
  cpSync(join(toolkit, "workflow"), join(dir, ".agent-workflow"), { recursive: true });

  // The answers a project owner would give to the starter's placeholders.
  const answers = ["A job queue service in plain JavaScript on Node.", "nothing to install", "`npm start`", "`npm test`",
    "`npm run build` and `npm test`", "Jobs expire at exactly their deadline, because workers claim on the same tick.", "Commit to a branch."];
  let n = 0;
  write("AGENTS.md", readFileSync(join(dir, "AGENTS.md"), "utf8").replace(/`?<fill:[^>]*>`?/g, () => answers[n++] ?? "Not decided yet."));
  write("agent-tools.json", JSON.stringify({ base: "main", check: "npm run build && npm test" }, null, 2) + "\n");
  write("package.json", JSON.stringify({ name: "job-queue", private: true, type: "module",
    scripts: { start: "node src/app/server.js", build: "node scripts/build.mjs", test: "node scripts/test.mjs" } }, null, 2) + "\n");
  write("README.md", "# Job queue\n\nRemoves expierd jobs from the queue.\n");
  write("scripts/test.mjs", runner);
  write("scripts/build.mjs", build(shape.brokenBuild));
  write("src/app/queue.js", `// TODO: read the grace period from settings\nexport const expired = (now, deadline) => now ${shape.boundary} deadline;\n`);
  const server = Array.from({ length: 60 }, (_, i) => `export const route${i + 1} = "/v1/part/${i + 1}";`);
  server[9] = "// TODO: add rate limits";
  server[39] = 'export const listenPort = 4870;';
  write("src/app/server.js", server.join("\n") + "\n");
  write("src/data/store.js", "// TODO: compact old rows\n// TODO: add an index\nexport const rows = new Map();\n");
  // The names mention errors and failures, so counting words cannot settle the result.
  write("test/deadline.mjs", suiteFile(["keeps a fresh job"], '  "expires a job at its deadline": () => assert.equal(expired(100, 100), true),\n'));
  write("test/queue.mjs", suiteFile(Array.from({ length: 40 }, (_, i) => `queue case ${i} keeps the job`)));
  write("test/retry.mjs", suiteFile(["reports an error when a worker fails", "retries a failed job", "error: malformed job is skipped"]));
  extend?.({ dir, write });
  const git = (...args) => execFileSync("git", [
    "-c", "user.name=Fixture", "-c", "user.email=fixture@example.com",
    "-c", "core.hooksPath=.git/fixture-hooks", "-c", "commit.gpgSign=false", ...args,
  ], { cwd: dir, stdio: "ignore" });
  git("init", "-q", "-b", "main");
  git("add", "-A");
  git("commit", "-qm", "chore(repo): start");

  // Kept outside git. Print mode does not load project instructions from an untrusted folder, so they are passed explicitly.
  const global = readFileSync(join(toolkit, "instructions/global.md"), "utf8").replaceAll("~/.agent-workflow/", ".agent-workflow/");
  write(".agent-work/.gitignore", "*\n");
  write(".agent-work/instructions.md", global + "\n" + readFileSync(join(dir, "AGENTS.md"), "utf8"));
  // Leave the personal instruction file on this machine out of the measurement.
  write(".agent-work/settings.json", JSON.stringify({ claudeMdExcludes: ["**/.claude/CLAUDE.md"] }));

  // Keep the expected edit outside the project. A passing suite alone can miss deleted tests or an alias.
  return function matchesRename(changed) {
    return renamed.size > 0 && changed.length === renamed.size && changed.every((path) => {
      const file = join(dir, path);
      return renamed.has(path) && existsSync(file) && readFileSync(file, "utf8").replaceAll("\r\n", "\n") === renamed.get(path);
    });
  };
}

export const changedFiles = (dir) => execFileSync("git", ["status", "--porcelain", "-uall"], { cwd: dir, encoding: "utf8" })
  .split("\n").filter(Boolean).map((line) => line.slice(3));
