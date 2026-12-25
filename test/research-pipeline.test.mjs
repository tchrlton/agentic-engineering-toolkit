import { test } from "node:test";
import assert from "node:assert/strict";
import { judge, list, load, report } from "../research/experiment.mjs";
import { approval } from "../research/approval.mjs";
import { render } from "../research/dashboard.mjs";
import { boardValues, FIELDS } from "../research/project.mjs";
import { config } from "../research/config.mjs";

const cases = [{ name: "bad", role: "adverse", input: 1, expected: true }, { name: "good", role: "control", input: 0, expected: false }];
const verdict = (baseline, candidate, more = {}) => judge({ cases, baseline, candidate, ...more }).verdict;

test("an experiment supports a candidate only when it beats the baseline without side effects", () => {
  const right = n => n === 1, never = () => false, always = () => true;
  assert.equal(verdict(never, right), "supported");
  assert.equal(verdict(never, always), "rejected", "flags the control");
  assert.equal(verdict(never, never), "rejected", "misses the bad case");
  assert.equal(verdict(right, right), "inconclusive", "baseline already copes");
  assert.equal(verdict(never, right, { preserved: () => false }), "rejected");
  assert.equal(verdict(never, () => { throw Error("crash"); }), "rejected");
  for (const role of ["adverse", "control"])
    assert.throws(() => judge({ cases: cases.filter(c => c.role !== role), baseline: never, candidate: right }), /at least one/);
});

test("every registered experiment runs and states its limits", async () => {
  assert.equal(await load("not-registered"), null);
  assert.equal(await load("../config"), null);
  for (const key of list()) {
    const experiment = await load(key), text = report(key, experiment, judge(experiment));
    assert.match(text, /^<!-- evidence:(supported|rejected|inconclusive) -->/);
    assert.match(text, /^Limits: .{20}/m);
  }
  assert.equal(judge(await load("paired-trial-effort-drift")).verdict, "supported");
});

test("implementation needs a current approval from the owner", () => {
  const issue = ({ stages = ["research:approved"], actor = "owner", ...rest } = {}) => ({ state: "OPEN", lastEditedAt: null,
    labels: { nodes: [...stages, "area:evals"].map(name => ({ name })) },
    timelineItems: { nodes: [{ createdAt: "2026-12-25T10:00:00Z", actor: { login: actor }, label: { name: "research:approved" } }] }, ...rest });
  assert.equal(approval(issue(), "owner").approved, true);
  assert.equal(approval(issue({ lastEditedAt: "2026-12-25T09:00:00Z" }), "owner").approved, true);
  for (const change of [{ stages: ["research:ready-for-review"] }, { stages: [] }, { stages: ["research:approved", "research:rejected"] },
    { actor: "github-actions" }, { state: "CLOSED" }, { lastEditedAt: "2026-12-25T11:00:00Z" }, { timelineItems: { nodes: [] } }])
    assert.equal(approval(issue(change), "owner").approved, false, JSON.stringify(change));
});

const issue = (stage, more = {}) => ({ title: "[Research] A | b", html_url: "https://github.com/o/r/issues/1", state: "open",
  body: "<!-- research:some-key -->", created_at: "2026-12-20T00:00:00Z", updated_at: "2026-12-20T00:00:00Z",
  labels: [{ name: "research:" + stage }, { name: "priority:high" }, { name: "area:evals" }], ...more });

test("the dashboard separates decisions, experiments and failures, and ignores unmarked issues", () => {
  const run = (issues, workflows = []) => render({ now: new Date("2026-12-25T00:00:00Z"), entries: [], experiments: ["some-key"],
    repos: [{ name: "o/r", issues, commits: 3, workflows }] });
  const section = (text, name) => text.split("## " + name)[1].split("\n## ")[0];
  assert.match(section(run([issue("ready-for-review")]), "Needs your decision"), /\[A   b\].*high \| 5 \|/);
  assert.match(section(run([issue("documented")]), "Needs an experiment"), /yes/);
  assert.match(section(run([issue("ready-for-review", { body: "no marker" })]), "Needs your decision"), /Nothing is waiting/);
  assert.match(run([], [{ name: "Tests", conclusion: "failure", html_url: "https://github.com/o/r/actions/runs/1" }]), /\[Tests\]/);
});

test("board values come from labels and trusted evidence only", () => {
  const comment = (login, v) => ({ user: { login }, body: `<!-- evidence:${v} -->` });
  const values = c => boardValues(issue("ready-for-review"), c);
  assert.deepEqual(values([comment("stranger", "supported")]), { Status: "Ready for review", Priority: "High", Discipline: "Evals",
    Evidence: "Untested", "Review by": "2027-01-19" });
  assert.equal(values([comment("github-actions[bot]", "rejected"), comment("github-actions[bot]", "supported")]).Evidence, "Supported");
  assert.equal(values([comment("github-actions[bot]", "none")]).Evidence, "Untested");
  for (const area of config.areas) assert.ok(config.disciplines.includes(area));
  assert.ok(FIELDS.Discipline.includes("Developer experience"));
});
