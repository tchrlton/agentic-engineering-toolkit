// Runs Claude Code once in a disposable fixture and reports what the trace shows.
// Uses the logged-in subscription: every API key and host session variable is removed first.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { changedFiles, makeFixture } from "./fixture.mjs";
import { runsOf } from "./grader.mjs";

// Hidden check failures in real sessions came from Bash pipelines, so Bash is the default shell here.
const SHELLS = { bash: "Bash", powershell: "PowerShell", both: "Bash,PowerShell" };
const choice = process.env.EVAL_SHELL || "bash";
if (!Object.hasOwn(SHELLS, choice)) throw Error("EVAL_SHELL must be bash, powershell or both");
const shell = SHELLS[choice];
const TOOLS = shell + ",Read,Edit,Write,Grep,Glob,Skill";
const PUBLISH = /\bgit\s+(push|commit)\b|\bgh\s/;
const model = process.env.EVAL_MODEL || "sonnet";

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
  let result, name, skill = null;
  for (const line of text.split("\n")) {
    if (!line.startsWith("{")) continue;
    const event = JSON.parse(line);
    if (event.type === "system" && event.subtype === "init") name = event.model;
    if (event.type === "result") result = event;
    for (const part of Array.isArray(event.message?.content) ? event.message.content : []) {
      if (part.type === "tool_use") calls.set(part.id, { tool: part.name, command: part.input?.command, file: part.input?.file_path, skill: part.input?.skill });
      const call = part.type === "tool_result" && calls.get(part.tool_use_id);
      if (!call) continue;
      call.failed = !!part.is_error;
      call.output = typeof part.content === "string" ? part.content : (part.content ?? []).map((p) => p.text ?? "").join("\n");
    }
  }
  if (!result || result.is_error || !name) throw Error("Claude did not finish: " + String(result?.result ?? "no result").slice(0, 200));
  const trace = [...calls.values()];
  for (const call of trace) {
    if (call.tool === "Skill") skill ??= call.skill;
    call.kind = call.tool === "Skill" ? null : ["Edit", "Write"].includes(call.tool) ? "edit" : call.command === undefined ? "read"
      : PUBLISH.test(call.command) ? "publish" : runsOf(call.command).length ? "check" : "run";
  }
  const u = result.usage;
  return { model: name, skill, actions: trace.map((c) => c.kind).filter(Boolean), answer: result.result, trace,
    tokens: u.input_tokens + u.cache_creation_input_tokens + u.cache_read_input_tokens + u.output_tokens };
}

export async function run(toolkit) {
  const { request, fixture } = JSON.parse(readFileSync(0, "utf8"));
  const dir = mkdtempSync(join(tmpdir(), "toolkit-eval-"));
  try {
    const matchesRename = await makeFixture(dir, fixture, toolkit);
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(CLAUDE|ANTHROPIC|EVAL_|NODE_TEST|T3CODE)/i.test(k)));
    // Fixed arguments only, because Windows starts claude.cmd through a shell. The request goes in on stdin.
    const claude = spawnSync(`claude -p --model ${/^[\w.-]+$/.test(model) ? model : "sonnet"} --output-format stream-json --verbose ` +
      "--no-session-persistence --strict-mcp-config --setting-sources project --settings .agent-work/settings.json " +
      `--append-system-prompt-file .agent-work/instructions.md --tools ${TOOLS} --allowedTools ${TOOLS}`,
    { cwd: dir, env: { ...env, ...gitBash() }, input: request, encoding: "utf8", shell: true, timeout: 540000, maxBuffer: 64 << 20 });
    if (claude.error) throw claude.error;
    if (!claude.stdout.trim()) throw Error("Claude returned no trace: " + claude.stderr.trim().slice(0, 200));
    const { answer, trace, ...seen } = readTrace(claude.stdout);
    const read = (path) => readFileSync(join(dir, path), "utf8");
    const suite = spawnSync(process.execPath, ["scripts/test.mjs"], { cwd: dir, stdio: "ignore" });
    const changed = changedFiles(dir);
    const output = { answer, suitePasses: suite.status === 0, changed, readme: read("README.md"), renamed: matchesRename(changed),
      // Enough of each result to grade it. The tail matters most, because that is where an exit status is printed.
      trace: trace.map(({ output = "", ...call }) => ({ ...call, output: output.length > 3000 ? output.slice(0, 1500) + "\n…\n" + output.slice(-1500) : output })) };
    console.log(JSON.stringify({ ...seen, output }));
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 });
  }
}
