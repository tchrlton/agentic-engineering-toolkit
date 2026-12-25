// Counts how agents ran commands in this checkout, from local Codex and Claude Code transcripts.
// Prints totals only, never a command, path or session ID. See CONTEXT.md for how to read them.
//
//   node command-audit.mjs                       last 7 days
//   node command-audit.mjs --hours=48 --json
//   node command-audit.mjs --helper="pnpm verify"   also count your own wrapper as a helper
import { execFileSync } from "node:child_process";
import { readdirSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { transcriptLines } from "./transcript-lines.mjs";

export const LARGE = 8000;
export const KINDS = ["helper", "bounded", "mixed", "largeRead", "smallRead", "other"];

const HELPER = /tools[\\/]agent[\\/][\w-]+\.mjs|command-audit\.mjs|session-usage\.mjs/i;
const BOUNDED =
  /\brg\b|\bgrep\b|Select-String|--stat\b|--shortstat|--name-only|--name-status|--oneline|\bgit\s+(?:status|ls-files)\b|-TotalCount|-Tail\b|Select-Object\s+(?:-\w+\s+\S+\s+)*-(?:First|Last)\b|(?:^|\|\s*|xargs\s+|-exec\s+)head\b|\btail\s+-|\bsed\s+-n\b|\bwc\s+-/i;
const READ = /\bGet-Content\b|\bgc\b|\bcat\b|\bgit\s+(?:diff|show)\b|\bgit\s+log\s+-p\b|ReadAllText/i;
const SETUP = /^(?:cd|Set-Location|pushd|echo|Write-Output|Write-Host|chcp|export|set)\b|^\$(?:env:\w+|ErrorActionPreference|ProgressPreference|OutputEncoding)\s*=|^\[Console\]::/i;

// A command that mixes kinds is reported as mixed and never judged: its output has several causes.
export function classify(command, helpers = []) {
  const isHelper = (s) => HELPER.test(s) || helpers.some((h) => s.toLowerCase().includes(h.toLowerCase()));
  const parts = String(command ?? "").split(/\r?\n|;|&&|\|\|/).map((s) => s.trim()).filter((s) => s && !SETUP.test(s));
  const kinds = new Set(parts.map((s) => (isHelper(s) ? "helper" : BOUNDED.test(s) ? "bounded" : READ.test(s) ? "read" : "other")));
  if (kinds.size > 1) return { kind: "mixed", withRead: kinds.has("read") };
  return { kind: [...kinds][0] ?? "other" };
}

export const blank = () => ({ files: 0, unreadable: 0, mixedWithRead: 0, ...Object.fromEntries(KINDS.map((k) => [k, { calls: 0, chars: 0 }])) });
export function add(sum, { kind, withRead }, chars) {
  const row = sum[kind === "read" ? (chars > LARGE ? "largeRead" : "smallRead") : kind];
  row.calls++;
  row.chars += chars;
  if (withRead) sum.mixedWithRead++;
}

const size = (content) =>
  typeof content === "string" ? content.length : Array.isArray(content) ? content.reduce((n, part) => n + (part?.text?.length ?? 0), 0) : 0;
const list = (dir) => (statSync(dir, { throwIfNoEntry: false })?.isDirectory() ? readdirSync(dir, { recursive: true, withFileTypes: true }) : [])
  .filter((e) => e.isFile() && e.name.endsWith(".jsonl")).map((e) => join(e.parentPath, e.name));

// Most of a transcript is tool output that is never counted, so skip those records before decoding.
// A line without its newline or braces may be half written, so it is still parsed. A malformed line
// that keeps them and has no marker is no longer reported as unreadable.
const CODEX = [Buffer.from('"CommandExecution"')];
const CLAUDE = [Buffer.from('"tool_use"'), Buffer.from('"tool_result"')];
function irrelevant(line, markers) {
  let end = line.length;
  while (end && line[end - 1] <= 32) end--;
  return line.at(-1) === 10 && line[0] === 123 && line[end - 1] === 125 && !markers.some((marker) => line.includes(marker));
}

function records(file, sum, skip, visit) {
  let broken = false;
  try {
    for (const bytes of transcriptLines(file)) {
      if (skip(bytes)) continue;
      const line = bytes.toString();
      if (!line.trim()) continue;
      let record;
      try {
        record = JSON.parse(line);
      } catch {
        broken = true; // Often the line a live session is still writing.
        continue;
      }
      if (visit(record) === false) return;
    }
    sum.files++;
  } finally {
    if (broken) sum.unreadable++;
  }
}

export async function audit({ provider, home, folders, since, helpers = [] }) {
  const sum = blank();
  const here = (cwd) => folders.some((dir) => relative(dir, cwd) === "");
  if (provider === "codex") {
    for (const file of list(join(home, "sessions"))) {
      if (statSync(file).mtimeMs < since) continue;
      const seen = new Set();
      let known = false;
      records(file, sum, (line) => known && irrelevant(line, CODEX), ({ type, timestamp, payload: p }) => {
        if (!known) {
          if (type !== "session_meta" || !p?.cwd || !here(p.cwd)) return false;
          known = true;
        }
        const item = type === "event_msg" && p?.type === "item_completed" && p.item?.type === "CommandExecution" && p.item;
        if (!item || seen.has(item.id) || !(Date.parse(timestamp) >= since)) return;
        seen.add(item.id);
        add(sum, classify(Array.isArray(item.command) ? item.command.at(-1) : item.command, helpers), item.aggregated_output?.length ?? 0);
      });
    }
    return sum;
  }
  for (const dir of folders) {
    for (const file of list(join(home, "projects", dir.replace(/[^a-zA-Z0-9]/g, "-")))) {
      if (statSync(file).mtimeMs < since) continue;
      const calls = new Map();
      records(file, sum, (line) => irrelevant(line, CLAUDE), ({ timestamp, message }) => {
        for (const part of Array.isArray(message?.content) ? message.content : []) {
          if (part.type === "tool_use") calls.set(part.id, part);
          const call = part.type === "tool_result" && calls.get(part.tool_use_id);
          if (!call) continue;
          calls.delete(part.tool_use_id);
          if (!(Date.parse(timestamp) >= since)) continue;
          const chars = size(part.content);
          if (["Bash", "PowerShell"].includes(call.name)) add(sum, classify(call.input?.command, helpers), chars);
          else if (call.name === "Grep") add(sum, { kind: "bounded" }, chars);
          else if (call.name === "Read") add(sum, { kind: call.input?.offset != null || call.input?.limit != null ? "bounded" : "read" }, chars);
        }
      });
    }
  }
  return sum;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const args = process.argv.slice(2);
  const hours = Number(args.find((s) => s.startsWith("--hours="))?.slice(8) ?? 168);
  if (args.some((s) => !/^(--json|--hours=\d+|--helper=.+)$/.test(s)) || !(hours >= 1 && hours <= 2160)) {
    console.error("usage: command-audit.mjs [--hours=1 to 2160] [--helper=text] [--json]");
    process.exit(2);
  }
  let folders;
  try {
    folders = execFileSync("git", ["worktree", "list", "--porcelain", "-z"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })
      .split("\0").filter((s) => s.startsWith("worktree ")).map((s) => s.slice(9));
  } catch {
    console.error("Run this inside the Git checkout you want to audit.");
    process.exit(2);
  }
  const options = { folders, since: Date.now() - hours * 3600000, helpers: args.filter((s) => s.startsWith("--helper=")).map((s) => s.slice(9)) };
  const report = {
    codex: await audit({ ...options, provider: "codex", home: process.env.CODEX_HOME || join(homedir(), ".codex") }),
    claude: await audit({ ...options, provider: "claude", home: process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude") }),
  };
  if (args.includes("--json")) console.log(JSON.stringify({ hours, ...report }));
  else {
    for (const [name, sum] of Object.entries(report)) {
      console.log(`${name}, last ${hours} hours: ${sum.files} transcripts${sum.unreadable ? `, ${sum.unreadable} with unreadable lines` : ""}`);
      if (!sum.files) continue;
      console.table(Object.fromEntries(KINDS.map((k) => [k, sum[k]])));
      console.log(`${sum.mixedWithRead} mixed commands include an unbounded read. They are not judged.`);
    }
    console.log(`largeRead means only unbounded reads returning over ${LARGE} characters. Do not add the two clients together.`);
  }
}
