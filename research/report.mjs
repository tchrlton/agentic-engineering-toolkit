// The checklist and completeness check for a scheduled research run.
//   node research/report.mjs start discovery     creates a report listing the sources this run must visit
//   node research/report.mjs check <report.md>   fails until every source has a result and nothing is left to fill in
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { config, isMain } from "./config.mjs";

export const TYPES = ["discovery", "weekly-review", "monthly-audit"];
const LINK = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;
const cells = line => line.split("|").slice(1, -1).map(c => c.trim());

// Every link in the watchlist's table. Prose links below it are not part of the checklist.
export function sources(text) {
  const found = [];
  for (const line of text.split(/\r?\n/).filter(l => l.startsWith("|"))) {
    const [area, links = ""] = cells(line);
    for (const [, name, url] of links.matchAll(LINK)) found.push({ area, name, url });
  }
  return found;
}

const rows = text => text.split(/\r?\n/).filter(l => l.startsWith("| [")).map(line => {
  const [source, last, result = "", newest = ""] = cells(line);
  return { url: [...source.matchAll(LINK)][0]?.[2], last, result, newest };
});

// The latest day each source was really checked, from earlier reports.
export function history(reports) {
  const seen = new Map();
  for (const { day, text } of reports) for (const row of rows(text))
    if (row.result === "checked" && !(seen.get(row.url) > day)) seen.set(row.url, day);
  return seen;
}

export function choose(all, seen, { type, everyRun, rotate }) {
  if (type !== "discovery") return all;
  const turn = all.filter(s => !everyRun.includes(s.area))
    .sort((a, b) => (seen.get(a.url) ?? "").localeCompare(seen.get(b.url) ?? ""));
  return [...all.filter(s => everyRun.includes(s.area)), ...turn.slice(0, rotate)];
}

export const template = ({ type, stamp, commit, chosen, seen }) => `# ${type} ${stamp}

Checked against commit ${commit}.

<!-- sources:${chosen.length} -->
| Source | Last checked | Result | Newest item and its date |
|---|---|---|---|
${chosen.map(s => `| [${s.name}](${s.url}) | ${seen.get(s.url) ?? "never"} | TODO | TODO |`).join("\n")}

## Findings

TODO

## Gaps and leads

TODO
`;

export function problems(text) {
  const found = [], list = rows(text), expected = Number(/<!-- sources:(\d+) -->/.exec(text)?.[1]);
  if (!expected || list.length !== expected) found.push(`expected ${expected || "a list of"} sources, found ${list.length}`);
  for (const { url, result, newest } of list) {
    if (/^blocked: \S/.test(result)) continue;
    if (result !== "checked") found.push(`${url}: result must be "checked" or "blocked: reason"`);
    else if (!/\d{4}-\d{2}-\d{2}/.test(newest)) found.push(`${url}: name the newest item with its date as YYYY-MM-DD`);
  }
  if (list.length && list.every(r => r.result.startsWith("blocked"))) found.push("every source was blocked, so nothing was checked");
  for (const heading of ["Findings", "Gaps and leads"]) {
    const body = text.replace(/\r/g, "").split(`\n## ${heading}\n`)[1]?.split("\n## ")[0].trim();
    if (!body || body === "TODO") found.push(`"${heading}" is not filled in. Write "None" if that is the answer`);
  }
  return found;
}

if (isMain(import.meta.url)) {
  const [command, value] = process.argv.slice(2);
  if (command === "start" && TYPES.includes(value)) {
    const dir = config.reports;
    // Reports hold private notes, so stop if git would pick them up.
    try { execFileSync("git", ["check-ignore", "-q", join(dir, "report.md")]); }
    catch { throw Error(`${dir} must be ignored by git`); }
    mkdirSync(dir, { recursive: true });
    const earlier = readdirSync(dir).filter(f => /^\d{4}-\d{2}-\d{2}.*\.md$/.test(f))
      .map(f => ({ day: f.slice(0, 10), text: readFileSync(join(dir, f), "utf8") }));
    const seen = history(earlier);
    const chosen = choose(sources(readFileSync(config.watchlist, "utf8")), seen, { type: value, ...config });
    const now = new Date().toISOString();
    const file = join(dir, `${now.slice(0, 19).replaceAll(":", "")}Z-${value}.md`);
    const commit = execFileSync("git", ["rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim();
    writeFileSync(file, template({ type: value, stamp: now.slice(0, 16).replace("T", " ") + " UTC", commit, chosen, seen }), { flag: "wx" });
    console.log(`Created ${file}\nOpen each source and fill in its row:\n${chosen.map(s => "- " + s.url).join("\n")}`);
  } else if (command === "check" && value) {
    const found = problems(readFileSync(value, "utf8"));
    console.log(found.length ? "Incomplete:\n" + found.map(p => "- " + p).join("\n") : "Complete");
    process.exitCode = found.length ? 1 : 0;
  } else {
    console.error(`Use: node research/report.mjs start <${TYPES.join("|")}>\n     node research/report.mjs check <report.md>`);
    process.exitCode = 2;
  }
}
