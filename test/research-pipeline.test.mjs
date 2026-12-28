import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { judge, list, load, report } from "../research/experiment.mjs";
import { approval } from "../research/approval.mjs";
import { render } from "../research/dashboard.mjs";
import { boardValues, FIELDS } from "../research/project.mjs";
import { areas, choose, history, pageText, problems, releaseText, sources, template } from "../research/report.mjs";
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

test("a research run rotates its sources and is complete only when every row has a result", () => {
  const all = sources("| Area | Sources | Look for |\n|---|---|---|\n| Feeds | [A](https://a.test/) | x |\n| Blogs | [B](https://b.test/), [C](https://c.test/), [D](https://d.test/) | [not a source](https://e.test/) |\n\n[prose](https://f.test/)");
  assert.deepEqual(all.map(s => s.name), ["A", "B", "C", "D"]);
  const seen = history([
    { day: "2026-01-02", text: "| [B](https://b.test/) | never | checked | Post 2026-01-01 |\n| [C](https://c.test/) | never | blocked: 403 | |" },
    { day: "2026-01-01", text: "| [B](https://b.test/) | never | checked | Post 2025-12-30 |\n| [D](https://d.test/) | never | checked | Post 2025-12-30 |" }]);
  const pick = type => choose(all, seen, { type, everyRun: ["Feeds"], rotate: 2 });
  assert.deepEqual(pick("discovery").map(s => s.name), ["A", "C", "D"], "a blocked visit does not count as a turn");
  assert.equal(pick("weekly-review").length, 4);

  const blank = template({ type: "discovery", stamp: "now", commit: "abc", chosen: pick("discovery"), seen });
  assert.equal(problems(blank).length, 5);
  const done = blank.replace("TODO | TODO", "checked | v1, 2026-01-02").replace("TODO | TODO", "blocked: 403 | ").replace("TODO | TODO", "checked | Post, 2026-01-01").replaceAll("\nTODO\n", "\nNone\n");
  assert.deepEqual(problems(done), []);
  assert.deepEqual(problems(done.replaceAll("\n", "\r\n")), []);
  assert.equal(problems(done.replace("v1, 2026-01-02", "v1")).length, 1, "no date");
  assert.equal(problems(done.replace(/\| \[C\].*\n/, "")).length, 1, "a removed source");
  assert.ok(sources(readFileSync(config.watchlist, "utf8")).some(s => config.everyRun.includes(s.area)));
});

test("a weekly review is complete only when the proposals and every audit area have a result", () => {
  const audit = areas(["README.md", "docs/a.md", "docs/b.md", "tools/x.mjs"], ["docs/a.md", "gone/old.md"]);
  assert.deepEqual(audit, [{ name: "docs", changed: 1 }, { name: "root files", changed: 0 }, { name: "tools", changed: 0 }]);
  assert.equal(areas(["docs/a.md"], null)[0].changed, null, "no earlier review");
  const chosen = [{ name: "A", url: "https://a.test/" }];
  const blank = template({ type: "weekly-review", stamp: "now", commit: "abc", chosen, seen: new Map(), audit });
  assert.match(blank, /\| `docs` \| 1 \| TODO \|/);
  const sourcesDone = blank.replace("TODO | TODO", "checked | v1, 2026-01-02").replace("## Findings\n\nTODO", "## Findings\n\nNone")
    .replace("## Gaps and leads\n\nTODO", "## Gaps and leads\n\nNone");
  assert.equal(problems(sourcesDone).length, 4, "the audit and proposal review are still open");
  const done = sourcesDone.replace("## Proposals and checks\n\nTODO", "## Proposals and checks\n\nNone open").replaceAll("| TODO |", "| reviewed |");
  assert.deepEqual(problems(done), []);
  assert.equal(problems(done.replace(/\| `tools` .*\n/, "").replace(/\| `docs` .*\n/, "").replace(/\| `root files` .*\n/, "")).length, 1, "no audit table");
  assert.equal(problems(template({ type: "discovery", stamp: "now", commit: "abc", chosen, seen: new Map() })).length, 3, "discovery has no audit");
});

test("collected source text skips menus and pre-releases", () => {
  const html = '<head><title>x</title></head><nav>Menu Dec 1, 2026</nav><p>' + "filler ".repeat(60) + '</p><time>Dec 20, 2026</time> <a href="/post">A long enough title</a><script>alert("Dec 2, 2026")</script>';
  const text = pageText(html, "https://a.test/blog", 400);
  assert.match(text, /Dec 20, 2026 A long enough title \(https:\/\/a\.test\/post\)$/);
  assert.doesNotMatch(text, /Menu|alert/);
  const release = (tag_name, date, more) => ({ tag_name, published_at: date + "T00:00:00Z", html_url: "u", body: "notes", ...more });
  const list = [release("v3-alpha.1", "2026-12-25"), release("v2.1", "2026-12-24", { prerelease: true }), release("v2", "2026-12-20"), release("v1", "2026-01-01")];
  assert.equal(releaseText(list, "2026-12-10", 100).newest, "v2, 2026-12-20");
  assert.doesNotMatch(releaseText(list, "2026-12-10", 100).text, /v1|alpha/);
  const old = releaseText(list, "2026-12-26", 100);
  assert.equal(old.newest, "v2, 2026-12-20");
  assert.match(old.text, /^No stable release since 2026-12-26\. The newest is v2 /);
  assert.doesNotMatch(old.text, /notes/, "notes already read are not sent again");
  assert.match(pageText("<rss><item><title><![CDATA[Frame pacing explained]]></title><pubDate>Mon, 14 Dec 2026</pubDate></item></rss>" + " pad".repeat(60), "https://a.test/", 400),
    /Frame pacing explained/, "feed titles survive");
  assert.equal(releaseText([], "2026-01-01", 100).newest, undefined);
});
