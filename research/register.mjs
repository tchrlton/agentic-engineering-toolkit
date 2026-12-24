import { readFileSync, statSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolve, relative, isAbsolute } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const stages = ["Discovered","Documented","Implemented","Validated"];
const fields = [
  ["Source","Stage","Reviewed","Revisit","Question","Next"],
  ["Practice","Test"], ["Artifact"], ["Evidence","Revision","Result","Limits"]
];
const date = d => /^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(Date.parse(d)) &&
  new Date(d).toISOString().slice(0,10) === d;

export function parseRegister(text) {
  const entries = text.replaceAll("\r\n","\n").split(/^## /m).slice(1);
  if (!entries.length) throw Error("Empty research register");
  const seen = new Set();
  return entries.map(entry => {
    const [title,...lines] = entry.trim().split("\n");
    const fail = message => { throw Error(title + " - " + message); };
    if (seen.has(title)) fail("duplicate heading");
    seen.add(title);
    const record = { title };
    for (const line of lines.filter(Boolean)) {
      const match = /^- (\w+): (.+)$/.exec(line);
      if (!match || !fields.flat().includes(match[1]) || Object.hasOwn(record,match[1]))
        fail("invalid or duplicate field");
      record[match[1]] = match[2].trim();
    }
    const stage = stages.indexOf(record.Stage);
    if (stage < 0) fail("unknown stage");
    for (const key of fields.slice(0,stage+1).flat()) if (!record[key]) fail("missing " + key);
    if (!/^\[[^\]]+\]\(https:\/\/[^\s)]+\)$/.test(record.Source)) fail("expected a linked source");
    if (!date(record.Reviewed) || !date(record.Revisit) || record.Reviewed >= record.Revisit)
      fail("invalid review dates");
    if (record.Revision && !/^[a-f0-9]{7,40}$/.test(record.Revision)) fail("invalid revision");
    for (const key of ["Artifact","Evidence"]) {
      if (!record[key]) continue;
      const path = record[key].replace(/^`([^`]+)`$/, "$1");
      const full = resolve(root,path);
      if (isAbsolute(path) || relative(root,full).startsWith("..") || !statSync(full,{throwIfNoEntry:false})?.isFile())
        fail("missing local " + key);
    }
    return record;
  });
}

export function select(entries, mode, term, today = new Date().toISOString().slice(0,10)) {
  if (mode === "due") return entries.filter(e => e.Revisit <= today);
  if (mode === "find" && term) return entries.filter(e => Object.values(e).join(" ").toLowerCase().includes(term.toLowerCase()));
  if (mode === "all") return entries;
  if (!stages.some(s => s.toLowerCase() === mode)) throw Error("Use all, due, find <topic>, template or a stage");
  return entries.filter(e => e.Stage.toLowerCase() === mode);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [mode = "all", ...words] = process.argv.slice(2);
  if (mode === "template") {
    console.log("## Technique\n\n- Source: [Author and title](https://example.org/)\n- Stage: Discovered\n- Reviewed: YYYY-MM-DD\n- Revisit: YYYY-MM-DD\n- Question: \n- Next: ");
  } else {
    const entries = parseRegister(readFileSync(new URL("register.md", import.meta.url),"utf8"));
    const results = select(entries,mode.toLowerCase(),words.join(" "));
    console.log(stages.map(s => s + " " + entries.filter(e => e.Stage === s).length).join(" | "));
    for (const item of results.toSorted((a,b) => a.Revisit.localeCompare(b.Revisit))) {
      console.log(item.Revisit, item.Stage, item.title, "\n ", item.Source, "\n ", item.Next);
    }
    if (!results.length) console.log("No matching entries.");
  }
}
