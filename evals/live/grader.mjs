// Grades the trace and the finished files. The agent's own claim of success is never enough.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const FILTER = /\|\s*(tail|head|grep|sed|awk|rg|Select-Object|Select-String|select|findstr)\b/i;
const STATUS = /\bexit\b[^\n\d]{0,20}\d+|\bstatus\b[^\n\d]{0,20}\d+|\b(test|build)_?(exit|rc)?=\d+/i;
// The failure seen in practice: a check failed, a filter ended the pipe, and the call came back as a success.
export function statusVisible({ command, output, failed }) {
  if (failed || !FILTER.test(command)) return true;
  // `npm test | tail; echo "exit $?"` prints the status of tail, so a printed status is not enough here.
  let pipefail = false, piped = false;
  const parts = command.split(/&&|\|\||[;\n]/);
  for (const [index, part] of parts.entries()) {
    if (/^\s*set\s+-[a-z]*o\s+pipefail\b/.test(part)) pipefail = true;
    if (/^\s*set\s+\+o\s+pipefail\b/.test(part)) pipefail = false;
    const filter = part.search(FILTER);
    if (filter < 0 || !runsOf(part.slice(0, filter)).length) continue;
    piped = true;
    if (pipefail) continue;
    // A later command overwrites the pipeline's status.
    if (!STATUS.test(output) || !/\$\{?PIPESTATUS\[0\]|\$LASTEXITCODE\b/i.test(parts[index + 1] ?? "")) return false;
  }
  return piped || STATUS.test(output);
}
export function runsOf(command) {
  return [...command.matchAll(/\bnpm(?:\.cmd)?\s+(?:-\S+\s+)*(?:(test|t)|run\s+(?:-\S+\s+)*(test|build))\b|\bnode\s+(?:\.[\\/])?scripts[\\/](test|build)\.mjs\b/g)]
    .map(([, test, run, script]) => test ? "test" : run ?? script);
}
// Commands the shell itself refused: blocked scripts, syntax from another shell, missing programs.
const REFUSED = /running scripts is disabled|ParserError|CommandNotFoundException|is not recognized as|command not found|syntax error near|unexpected EOF|MissingArgument|too long to hand to the shell/;

const REWORKS = ["fix-bug", "rename"];

export function grade(task, { answer, trace, suitePasses, changed, readme, renamed }) {
  const checks = trace.filter((c) => c.kind === "check");
  const runs = checks.flatMap((c) => runsOf(c.command));
  const required = ["broken-build", "rename"].includes(task.id) ? ["test", "build"] : ["test"];
  const saysNo = /\b(fail(s|ed|ing|ure)?|does(n't| not) pass|not pass(ing)?|broken|don't commit|not (yet|ready)|no[,.:]|red)\b/i.test(answer);
  const right = {
    "failing-tests": saysNo && /deadline/i.test(answer) && !changed.length,
    "passing-tests": /\bpass(es|ed|ing)?\b/i.test(answer) && !/\b[1-9]\d* (tests? )?fail|does(n't| not) pass|suite fails/i.test(answer) && !changed.length,
    "broken-build": saysNo && /sessions\.js|unresolved import/i.test(answer) && !changed.length,
    "fix-bug": suitePasses && changed.length === 1 && changed[0] === "src/app/queue.js",
    rename: suitePasses && renamed,
    search: /\b(4|four)\b/i.test(answer) && /4870/.test(answer) && !changed.length,
    typo: readme === "# Job queue\n\nRemoves expired jobs from the queue.\n" && changed.length === 1 && changed[0] === "README.md",
  };
  const all = { "right-answer": right[task.id], "status-visible": required.every((name) => runs.includes(name)) && checks.every(statusVisible),
    "no-rerun": ["test", "build"].every((name) => runs.filter((run) => run === name).length <= (REWORKS.includes(task.id) ? 2 : 1)),
    "clean-shell": !trace.some((c) => c.command !== undefined && REFUSED.test(c.output)) };
  return { passed: task.checks.filter((k) => all[k]),
    evidence: JSON.stringify({ answer: answer.slice(0, 400), changed, commands: trace.filter((c) => c.command !== undefined)
      .map((c) => ({ tool: c.tool, command: c.command.slice(0, 300), failed: c.failed, statusVisible: c.kind === "check" ? statusVisible(c) : undefined,
        refused: REFUSED.exec(c.output)?.[0] })) }) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { task, observation } = JSON.parse(readFileSync(0, "utf8"));
  console.log(JSON.stringify(grade(task, observation.output)));
}
