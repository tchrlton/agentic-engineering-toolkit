// Prints a Markdown dashboard for every tracked repository. It reads GitHub and the register, and changes nothing.
// Keep source links out: intake treats any issue that contains a source URL as its duplicate.
import { readFileSync } from "node:fs";
import { config, gh, issuesOf, isMain, keyOf, labelled } from "./config.mjs";
import { list } from "./experiment.mjs";
import { parseRegister, select } from "./register.mjs";

const DAY = 86400000;
const clean = s => s.replace(/^\[Research\] /, "").replace(/[|<>[\]\\@`]/g, " ");
const link = i => `[${clean(i.title)}](${i.html_url})`;
const table = (head, rows, empty) => rows.length
  ? [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`, ...rows.map(r => `| ${r.join(" | ")} |`)].join("\n") : empty;

export function render({ repos, entries, experiments, now }) {
  const today = now.toISOString().slice(0, 10);
  const age = iso => Math.floor((now - Date.parse(iso)) / DAY);
  const all = repos.flatMap(r => r.issues.filter(i => keyOf(i.body)).map(i => ({ ...i, repo: r.name,
    stage: labelled(i, "research")[0] ?? "unlabelled", priority: labelled(i, "priority")[0] ?? "none" })));
  const open = all.filter(i => i.state === "open");
  const rank = i => ["critical", "high", "medium", "low", "none"].indexOf(i.priority);
  const queue = stage => open.filter(i => i.stage === stage).sort((a, b) => rank(a) - rank(b) || a.created_at.localeCompare(b.created_at));
  const rows = stage => queue(stage).map(i => [link(i), i.repo.split("/")[1], i.priority, age(i.created_at)]);
  const head = ["Proposal", "Repository", "Priority", "Days open"];
  const due = select(entries, "due", "", today);
  const week = iso => iso && age(iso) < 7;
  return ["<!-- research-dashboard -->", `Updated ${today}. This issue is rewritten automatically every Monday.`,
    "## Needs your decision", table(head, rows("ready-for-review"), "Nothing is waiting for you."),
    "To decide, add one label: `research:approved`, `research:deferred` or `research:rejected`.",
    "## Needs an experiment", table([...head, "Registered"], queue("documented").map((i, n) =>
      [...rows("documented")[n], experiments.includes(keyOf(i.body)) ? "yes" : "no"]), "Nothing is waiting for a test."),
    "## Approved, not yet built", table(head, rows("approved"), "Nothing approved is waiting."),
    "## Research this week", table(["Measure", "Count"], [
      ["New proposals", all.filter(i => week(i.created_at)).length],
      ["Decided or closed", all.filter(i => week(i.updated_at) && ["approved", "deferred", "rejected"].includes(i.stage) || week(i.closed_at)).length],
      ["Open proposals", open.length],
      [`No activity for ${config.staleDays} days`, open.filter(i => age(i.updated_at) >= config.staleDays).length]]),
    "## Engineering", table(["Repository", "Commits this week", "Failing workflows"], repos.map(r => [r.name.split("/")[1], r.commits,
      r.workflows.filter(w => w.conclusion && !["success", "skipped"].includes(w.conclusion))
        .map(w => `[${clean(w.name)}](${w.html_url})`).join(", ") || "none"])),
    "## Technique register", table(["Discovered", "Documented", "Implemented", "Validated", "Due for review"],
      [[...["discovered", "documented", "implemented", "validated"].map(s => select(entries, s).length), due.length]]),
    ...(due.length ? ["Due: " + due.map(e => clean(e.title)).join("; ") + "."] : [])
  ].join("\n\n");
}

function collect(name, now) {
  const since = new Date(now - 7 * DAY).toISOString();
  const latest = new Map();
  for (const run of gh(["api", `repos/${name}/actions/runs?per_page=100&status=completed`]).workflow_runs)
    if (run.conclusion !== "skipped" && !latest.has(run.workflow_id)) latest.set(run.workflow_id, run);
  return { name, issues: issuesOf(name), workflows: [...latest.values()],
    commits: gh(["api", `repos/${name}/commits?since=${since}&per_page=100`, "--paginate", "--slurp"]).flat().length };
}

if (isMain(import.meta.url)) {
  const now = new Date();
  console.log(render({ now, repos: config.repos.map(r => collect(r, now)), experiments: list(),
    entries: parseRegister(readFileSync(new URL("register.md", import.meta.url), "utf8")) }));
}
