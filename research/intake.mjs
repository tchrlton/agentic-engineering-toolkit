// Input is reviewed public metadata only. No issue content is ever run as a command.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
export const config = JSON.parse(readFileSync(new URL("pilot.json", import.meta.url)));
const stages = config.stages.map(s => "research:" + s);
const areas = config.areas.map(s => "area:" + s);
const priorities = config.priorities.map(s => "priority:" + s);
const fields = ["title","change","relevance","test","control","acceptance","recommendation"];
const sourceKey = url => url.origin + url.pathname.replace(/\/$/,"");

export function prepare(item, issues) {
  if (item.public !== true || !/^[a-z][a-z0-9-]{3,59}$/.test(item.key ?? "") ||
      !config.areas.includes(item.area) || !["low","medium","high"].includes(item.priority))
    throw Error("Expected public, non-critical research with a stable technique key and known area");
  const link = new URL(item.source);
  if (link.protocol !== "https:" || link.username || link.password || link.search ||
      !link.hostname.includes(".") || /[<>@\s]/.test(item.source)) throw Error("Expected a clean public HTTPS source");
  if (!/^\d{4}-\d\d-\d\d$/.test(item.date) || new Date(item.date).toISOString().slice(0,10) !== item.date)
    throw Error("Date must be the verified source or access date");
  if (!/^[a-zA-Z0-9_.-]+(\/[a-zA-Z0-9_.-]+)*$/.test(item.path) || item.path.includes(".."))
    throw Error("Expected a repository-relative path");
  for (const name of fields) {
    const value = item[name];
    if (typeof value !== "string" || value.trim().length < 5 || value.length > (name === "title" ? 110 : 700) ||
        /[\x00-\x1f<>@\\]|https?:|github_pat_|gh[pousr]_|sk-[a-z0-9]{12}|(?:token|password|secret)\s*[:=]|\/Users\/|\/home\//i.test(value))
      throw Error("Review field for public use: " + name);
  }
  const marker = "<!-- research:" + item.key + " -->";
  const duplicate = issues.find(i => i.body?.includes(marker) ||
    i.title?.toLowerCase() === ("[Research] "+item.title).toLowerCase() ||
    (i.body?.match(/https:\/\/[^\s)<>]+/g) ?? []).some(s => {
      try { return sourceKey(new URL(s)) === sourceKey(link); } catch { return false; }
    }));
  if (duplicate) return { duplicate:duplicate.html_url };
  const parts = [marker, "Source (" + item.date + ") " + link.href, "## Finding", item.change,
    "## Relevance", "`" + item.path + "` - " + item.relevance, "## Proposed comparison", item.test,
    "**Negative control** " + item.control, "**Acceptance** " + item.acceptance,
    "## Recommendation", item.recommendation, "Research only. No implementation authority."];
  return { title:"[Research] " + item.title, body:parts.join("\n\n"),
    labels:["research:discovered","area:"+item.area,"priority:"+item.priority] };
}

function gh(args, input) {
  const result = execFileSync("gh", args, {encoding:"utf8",maxBuffer:16*1024*1024,
    input:input && JSON.stringify(input)});
  return result.trim() ? JSON.parse(result) : null;
}
function run() {
  const [action, file] = process.argv.slice(2);
  if (!["labels","preview","publish","backlog"].includes(action)) throw Error("Use labels, preview, publish or backlog");
  const repo = gh(["repo","view","--json","nameWithOwner"]).nameWithOwner;
  const api = "repos/"+repo;
  if (action === "labels") {
    const existing = gh(["api",api+"/labels?per_page=100","--paginate","--slurp"]).flat();
    for (const name of [...stages,...areas,...priorities]) {
      if (existing.some(l => l.name === name)) continue;
      const color = name.startsWith("area:") ? "bfdadc" : name.startsWith("research:") ? "d4c5f9" :
        ["c2e0c6","fbca04","ff9f43","b60205"][priorities.indexOf(name)];
      gh(["api",api+"/labels","--input","-"],{name,color});
    }
    return;
  }
  const issues = gh(["api",api+"/issues?state=all&per_page=100","--paginate","--slurp"]).flat().filter(i=>!i.pull_request);
  if (action === "backlog") {
    for (const issue of issues.filter(i => i.state === "open" && i.labels.some(l=>stages.includes(l.name)))) {
      const stale = Date.now()-Date.parse(issue.updated_at) >= config.staleDays*86400000;
      console.log(stale ? "STALE" : "OPEN",issue.html_url,issue.title,issue.labels.map(l=>l.name).join(","));
    }
    return;
  }
  const item = JSON.parse(readFileSync(file,"utf8").replace(/^\uFEFF/,""));
  const proposal = prepare(item,issues);
  if (proposal.duplicate || action === "preview") return console.log(JSON.stringify({repo,...proposal},null,2));
  if (process.env.RESEARCH_REPO !== repo) throw Error("Set RESEARCH_REPO to the exact target owner/repository");
  const today = new Date().toISOString().slice(0,10);
  if (issues.filter(i=>i.created_at.startsWith(today) && i.body?.includes("<!-- research:")).length >= config.limit)
    throw Error("Daily intake limit reached");
  const result = gh(["api",api+"/issues","--input","-"],proposal);
  console.log(result.html_url);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) run();
