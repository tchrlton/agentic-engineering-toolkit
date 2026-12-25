// Settings come from the repository being researched, so one copy of these scripts serves several repos.
import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

export const settingsFile = existsSync("research/pilot.json")
  ? pathToFileURL("research/pilot.json") : new URL("pilot.json", import.meta.url);
export const config = JSON.parse(readFileSync(settingsFile, "utf8"));

export function gh(args, input) {
  const result = execFileSync("gh", args, { encoding: "utf8", maxBuffer: 16 * 1024 * 1024,
    input: input && JSON.stringify(input) });
  return result.trim() ? JSON.parse(result) : null;
}

export const graphql = (query, variables) => gh(["api", "graphql", "--input", "-"], { query, variables }).data;
export const issuesOf = repo => gh(["api", `repos/${repo}/issues?state=all&per_page=100`, "--paginate", "--slurp"])
  .flat().filter(i => !i.pull_request);
export const labelled = (issue, prefix) => issue.labels.map(l => l.name).filter(n => n.startsWith(prefix + ":"))
  .map(n => n.slice(prefix.length + 1));
export const keyOf = body => /<!-- research:([a-z][a-z0-9-]{3,59}) -->/.exec(body ?? "")?.[1] ?? null;
export const isMain = url => !!process.argv[1] && url === pathToFileURL(process.argv[1]).href;
