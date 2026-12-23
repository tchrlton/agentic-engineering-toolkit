import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { advance, inspect, start } from "./engine.mjs";

// Each immutable file is a revision. A stale writer cannot replace an existing revision.
const [id, version, action, step, ...args] = process.argv.slice(2);
if (!id || !/^[a-z0-9-]{1,60}$/.test(id ?? "")) throw Error("Use a lowercase job name");
const dir = join(".agent-work", "queue", id);
const file = n => join(dir, n + ".json");
const load = n => JSON.parse(readFileSync(file(n), "utf8"));
let n = 0, state;
if (version === "new") {
  state = start(action, args.join(" "), step);
  mkdirSync(dir, {recursive:true});
} else {
  state = load(0);
  for (;;) {
    let event;
    try { event = load(n + 1); } catch (e) { if (e.code === "ENOENT") break; throw e; }
    state = advance(state, event);
    n++;
  }
  if (version !== "show") {
    if (String(n) !== version) throw Error("Stale revision. Show the job again.");
    const event = { action, step, evidence: args.join(" "), recordedAt: new Date().toISOString() };
    state = advance(state, event);
    writeFileSync(file(++n), JSON.stringify(event), {flag:"wx"});
  }
}
if (version === "new") writeFileSync(file(0), JSON.stringify(state), {flag:"wx"});
console.log(JSON.stringify({ revision:n, route:state.route, request:state.request, history:state.history, ...inspect(state) }, null, 2));
