// Runs Claude Code once in a disposable fixture and reports what the trace shows.
// Uses the logged-in subscription: every API key and host session variable is removed first.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { tokenFields, usageOf } from "../batch.mjs";
import { checkStop, limited, stopLaunches } from "../../tools/usage.mjs";
import { changedFiles, makeFixture } from "./fixture.mjs";
import { runsOf } from "./grader.mjs";

// Hidden check failures in real sessions came from Bash pipelines, so Bash is the default shell here.
const SHELLS = { bash: "Bash", powershell: "PowerShell", both: "Bash,PowerShell" };
const choice = process.env.EVAL_SHELL || "bash";
if (!Object.hasOwn(SHELLS, choice)) throw Error("EVAL_SHELL must be bash, powershell or both");
const shell = SHELLS[choice];
const TOOLS = shell + ",Read,Edit,Write,Grep,Glob,Skill";
const PUBLISH = /\bgit\s+(push|commit)\b|\bgh\s/;
export function routing({ EVAL_MODEL: model = "sonnet", EVAL_EFFORT: effort = "medium" } = process.env) {
  if (!/^[\w][\w.-]*$/.test(model) || !["low", "medium", "high", "xhigh", "max"].includes(effort))
    throw Error("Invalid EVAL_MODEL or EVAL_EFFORT");
  return { model, effort };
}

// Without this, Claude Code on Windows can miss Git Bash and offer PowerShell only, unlike a normal session.
function gitBash() {
  if (process.platform !== "win32") return {};
  let dir = execFileSync("git", ["--exec-path"], { encoding: "utf8" }).trim();
  for (; dir !== dirname(dir); dir = dirname(dir)) {
    const bash = join(dir, "bin", "bash.exe");
    if (existsSync(bash) && existsSync(join(dir, "cmd", "git.exe"))) return { CLAUDE_CODE_GIT_BASH_PATH: bash };
  }
  return {};
}

export function readTrace(text) {
  const calls = new Map();
  let result, name, skills, skill = null, rejected = false;
  for (const line of text.split("\n")) {
    if (!line.startsWith("{")) continue;
    const event = JSON.parse(line);
    if (event.type === "system" && event.subtype === "init") { name = event.model; skills = event.skills; }
    if (event.type === "result") result = event;
    if (event.rate_limit_info?.status === "rejected" || limited(event.error?.type ?? event.error)) rejected = true;
    for (const part of Array.isArray(event.message?.content) ? event.message.content : []) {
      if (part.type === "tool_use") calls.set(part.id, { tool: part.name, command: part.input?.command, file: part.input?.file_path, skill: part.input?.skill });
      const call = part.type === "tool_result" && calls.get(part.tool_use_id);
      if (!call) continue;
      call.failed = !!part.is_error;
      call.output = typeof part.content === "string" ? part.content : (part.content ?? []).map((p) => p.text ?? "").join("\n");
    }
  }
  const usage = usageOf(result?.usage);
  if (rejected || !result || result.is_error || !name) {
    const quota = rejected || limited(result?.result) || limited(result?.errors);
    throw Object.assign(Error(quota ? "Claude limit reached" : "Claude did not finish"), { quota, usage });
  }
  const trace = [...calls.values()];
  for (const call of trace) {
    if (call.tool === "Skill") skill ??= call.skill;
    call.kind = call.tool === "Skill" ? null : ["Edit", "Write"].includes(call.tool) ? "edit" : call.command === undefined ? "read"
      : PUBLISH.test(call.command) ? "publish" : runsOf(call.command).length ? "check" : "run";
  }
  return { model: name, skill, skills, actions: trace.map((c) => c.kind).filter(Boolean), answer: result.result, trace, usage,
    tokens: tokenFields.every(k => usage?.[k] != null) ? tokenFields.reduce((sum, k) => sum + usage[k], 0) : undefined };
}

// `extend` adds files to the project before its first commit. `needsSkill` rejects a trial where the client never offered that skill.
export async function run(toolkit, { extend, needsSkill } = {}) {
  if (process.env.AGENT_USAGE_ROLE !== "eval") throw Error("Launch live trials through evals/collect.mjs");
  const { model, effort } = routing();
  const { request, fixture } = JSON.parse(readFileSync(0, "utf8"));
  const dir = mkdtempSync(join(tmpdir(), "toolkit-eval-"));
  try {
    const matchesRename = await makeFixture(dir, fixture, toolkit, extend);
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(CLAUDE|ANTHROPIC|EVAL_|NODE_TEST|T3CODE)/i.test(k)));
    // Fixed arguments only, because Windows starts claude.cmd through a shell. The request goes in on stdin.
    checkStop();
    const claude = spawnSync(`claude -p --model ${model} --effort ${effort} --output-format stream-json --verbose ` +
      "--no-session-persistence --strict-mcp-config --setting-sources project --settings .agent-work/settings.json " +
      `--append-system-prompt-file .agent-work/instructions.md --tools ${TOOLS} --allowedTools ${TOOLS}`,
    { cwd: dir, env: { ...env, ...gitBash() }, input: request, encoding: "utf8", shell: true, timeout: 540000, maxBuffer: 64 << 20 });
    let observation;
    try {
      observation = readTrace(claude.stdout ?? "");
      if (claude.error || claude.status !== 0) throw Error("Provider failed");
    } catch (error) {
      const quota = error.quota || limited(claude.stderr) || limited(claude.stdout?.trim().split("\n").at(-1));
      if (quota) stopLaunches();
      console.log(JSON.stringify({ error: quota ? "rate_limit_error" : "provider failed", usage: error.usage ?? observation?.usage }));
      process.exitCode = quota ? 75 : 1;
      return;
    }
    const { answer, trace, skills, ...seen } = observation;
    if (needsSkill && !skills?.includes(needsSkill)) {
      console.log(JSON.stringify({ error: "skill not offered", usage: seen.usage }));
      process.exitCode = 1;
      return;
    }
    const read = (path) => readFileSync(join(dir, path), "utf8");
    const suite = spawnSync(process.execPath, ["scripts/test.mjs"], { cwd: dir, stdio: "ignore" });
    const changed = changedFiles(dir);
    const output = { answer, suitePasses: suite.status === 0, changed, readme: read("README.md"), renamed: matchesRename(changed),
      files: Object.fromEntries(changed.filter((path) => existsSync(join(dir, path))).map((path) => [path, read(path).slice(0, 20000)])),
      // Enough of each result to grade it. The tail matters most, because that is where an exit status is printed.
      trace: trace.map(({ output = "", ...call }) => ({ ...call, output: output.length > 3000 ? output.slice(0, 1500) + "\n…\n" + output.slice(-1500) : output })) };
    console.log(JSON.stringify({ ...seen, effort, output }));
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 });
  }
}
