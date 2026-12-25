// Local Codex rollouts, Node 22+. See CONTEXT.md for sampling and attribution.
import { createReadStream, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, relative } from "node:path";
import { createInterface } from "node:readline";
import { canSkipSession } from "./session-header.mjs";

const id = process.env.CODEX_THREAD_ID;
const root = join(process.env.CODEX_HOME || join(homedir(), ".codex"), "sessions");
function rollouts() {
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile() && /^rollout-.*\.jsonl$/.test(entry.name))
    .map(entry => relative(root, join(entry.parentPath, entry.name)))
    .filter(path => /^\d{4}\/\d{2}\/\d{2}\/[^\/]+$/.test(path.replaceAll("\\", "/")));
}
const args = process.argv.slice(2);
const live = args.includes("--current");
const number = (key, fallback) => Number(args.find(s => s.startsWith(key))?.slice(key.length) ?? fallback);
const from = number("--from=", 1);
const to = number("--turns=", Infinity);
const batch = args.filter(s => s.startsWith("--sessions="));
const selected = batch[0]?.slice("--sessions=".length).toLowerCase().split(",");
const validId = s => /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(s ?? "");
if (args.some(s => !/^(--current|--json|--(from|turns)=[1-9]\d*|--sessions=.+)$/.test(s)) ||
    from > to || (live && args.some(s => s.includes("="))) || batch.length > 1 ||
    (selected && (!selected.every(validId) || new Set(selected).size !== selected.length)))
  throw Error("Use [--current | [--sessions=id,id] [--from=N --turns=N]] [--json].");

function blank(agent) {
  return { agent, model: "", turns: 0, requests: 0, input: 0, cached: 0, uncached: 0, output: 0,
    firstInput: 0, peakInput: 0, window: 0, compactions: 0, calls: 0, toolChars: 0, images: 0,
    largeOutputs: 0, largeChars: 0 };
}

async function summarize(file, scope, expected = id) {
  const matches = ({ type, payload: p }) => {
    if (type !== "session_meta" || !p.cwd || relative(process.cwd(), p.cwd)) return false;
    if (selected && p.source?.subagent) return false;
    return scope ? p.source?.subagent?.thread_spawn?.parent_thread_id === expected : p.id === expected;
  };
  const path = join(root, file);
  if (scope && canSkipSession(path, matches)) return;
  const stream = createReadStream(path, { encoding: "utf8" });
  const reader = createInterface({ input: stream, crlfDelay: Infinity });
  let agent, stats, completed, turn = 0;
  try {
    for await (const line of reader) {
      if (!line.trim()) continue;
      // A concurrent writer can still be appending the last record.
      if (!line.endsWith("}") && live && stream.readableEnded) break;
      let record;
      try { record = JSON.parse(line); }
      catch { throw Error("Malformed local usage record"); }
      const { type, timestamp, payload: p } = record;
      if (!agent) {
        if (!matches(record)) return;
        agent = p.agent_path?.replace(/^\/root\//, "") ?? "main";
      }
      if (scope && timestamp > scope.through) break;
      if (type === "event_msg" && p.type === "task_started") {
        turn++;
        if (!scope && !live && turn > to) break;
        if (scope && !completed && timestamp < scope.start) return;
        if (!scope && !live && turn < from) continue;
        // Restart from the last complete turn, excluding interrupted usage.
        stats = completed && (!live || scope) ? { ...completed } : { ...blank(agent), start: timestamp };
        stats.turns++;
      }
      if (!stats) continue;
      stats.through = timestamp;
      if (type === "turn_context") {
        const model = p.model + "/" + p.effort;
        if (!stats.model.split(", ").includes(model)) stats.model += (stats.model ? ", " : "") + model;
      } else if (type === "token_usage_record") {
        const u = p.usage;
        if (![u.input_tokens, u.cached_input_tokens, u.output_tokens].every(n => Number.isSafeInteger(n) && n >= 0) ||
            u.cached_input_tokens > u.input_tokens) throw Error("Incomplete or inconsistent token usage");
        stats.requests++;
        stats.input += u.input_tokens;
        stats.cached += u.cached_input_tokens;
        stats.uncached += u.input_tokens - u.cached_input_tokens;
        stats.output += u.output_tokens;
        stats.firstInput ||= u.input_tokens;
        stats.peakInput = Math.max(stats.peakInput, u.input_tokens);
      } else if (type === "compacted") stats.compactions++;
      else if (type === "response_item") {
        if (["function_call", "custom_tool_call"].includes(p.type)) stats.calls++;
        if (["function_call_output", "custom_tool_call_output"].includes(p.type)) {
          const before = stats.toolChars;
          if (typeof p.output === "string") stats.toolChars += p.output.length;
          else for (const part of p.output ?? []) {
            stats.toolChars += part.text?.length ?? 0;
            if (part.type === "input_image") stats.images++;
          }
          const size = stats.toolChars - before;
          if (size > 20000) {
            stats.largeOutputs++;
            stats.largeChars += size;
          }
        }
      } else if (type === "event_msg" && p.type === "token_count" && p.info)
        stats.window = p.info.model_context_window;
      else if (type === "event_msg" && p.type === "task_complete") {
        completed = { ...stats };
        if (!scope && !live && turn === to) break;
        if (!live || scope) stats = undefined;
      }
    }
  } finally { reader.close(); stream.destroy(); }
  return live ? (stats ?? completed) : completed;
}

function print(report) {
  if (args.includes("--json")) console.log(JSON.stringify(report, null, 2));
  else console.table(report.map(({ start, through, ...row }) => row));
}

// Independent top-level sessions have no shared parent. Only read the
// requested rollouts, in order, without adding their children a second time.
if (selected) {
  const files = new Map();
  for (const file of rollouts()) {
    const key = file.slice(-42, -6);
    if (!selected.includes(key)) continue;
    if (files.has(key)) throw Error("Ambiguous session in batch.");
    files.set(key, file);
  }
  const rows = [];
  for (const key of selected) {
    const file = files.get(key);
    const row = file && await summarize(file, undefined, key);
    if (!row?.input) throw Error("No completed usage in this checkout for session " + (rows.length + 1));
    rows.push({ ...row, agent: "session " + (rows.length + 1) });
  }
  print(rows);
} else {
  await currentSession();
}

async function currentSession() {
  if (!validId(id)) throw Error("No local Codex thread.");
  const files = rollouts();
  const parent = files.find(file => file.endsWith("-" + id + ".jsonl"));
  if (!parent) throw Error("Current Codex rollout unavailable.");
  const main = await summarize(parent);
  if (!main?.input) throw Error("No matching usage records in this checkout.");
  const report = [main];
  // Only check candidate headers for days overlapping the active project session.
  const date = file => dirname(file).replaceAll("\\", "/");
  const last = new Date(Date.parse(main.through) + 86400000).toISOString().slice(0, 10).replaceAll("-", "/");
  for (const file of files.sort()) {
    if (file === parent || date(file) < date(parent) || date(file) > last) continue;
    const child = await summarize(file, main);
    if (child?.input) report.push(child);
  }
  print(report);
}
