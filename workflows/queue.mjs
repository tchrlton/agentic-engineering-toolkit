import { stateDir } from "../tools/lib.mjs";
import { lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { advance, inspect, start } from "./engine.mjs";

// Each immutable file is a revision. A stale writer cannot replace an existing revision.
const [id, version, action, step, ...args] = process.argv.slice(2);
if (!id || !/^[a-z0-9-]{1,60}$/.test(id ?? "")) throw Error("Use a lowercase job name");
const base = join(process.cwd(), ".agent-work");
const dir = join(base, "queue", id);
for (const folder of [base, join(base, "queue"), dir]) {
  const info = lstatSync(folder, { throwIfNoEntry: false });
  if (info && !info.isDirectory()) throw Error("Unsafe queue directory");
}
const file = n => join(dir, n + ".json");
const load = n => JSON.parse(readFileSync(file(n), "utf8"));
let n = 0, state;
if (version === "new") {
  state = start(action, args.join(" "), step);
  stateDir(process.cwd());
  mkdirSync(dir, {recursive:true});
} else {
  const initial = load(0);
  state = start(initial.route, initial.request, initial.host);
  if (initial.stage !== 0 || !Array.isArray(initial.history) || initial.history.length)
    throw Error("Invalid initial revision");
  for (;;) {
    let event;
    try { event = load(n + 1); } catch (e) { if (e.code === "ENOENT") break; throw e; }
    state = advance(state, event);
    n++;
  }
  if (version !== "show" && version !== "history") {
    if (String(n) !== version) throw Error("Stale revision. Show the job again.");
    const event = { action, step, evidence: args.join(" "), recordedAt: new Date().toISOString() };
    state = advance(state, event);
    writeFileSync(file(++n), JSON.stringify(event), {flag:"wx"});
  }
}
if (version === "new") writeFileSync(file(0), JSON.stringify(state), {flag:"wx"});
console.log(JSON.stringify({ revision:n, route:state.route, request:state.request,
  history: version === "history" ? state.history : undefined, ...inspect(state) }, null, 2));
