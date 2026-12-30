import { stateDir } from "../tools/lib.mjs";
import { lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { advance, inspect, start } from "./engine.mjs";

const USAGE = `usage: queue.mjs <job> new <route> <host> <request...>
       queue.mjs <job> <revision> <action> <step> <evidence...>
       queue.mjs <job> show | history`;

// Each immutable file is a revision. A stale writer cannot replace an existing revision.
function main([id, version, action, step, ...args]) {
  if (!id || !version || !/^[a-z0-9-]{1,60}$/.test(id)) throw Error("Use a lowercase job name.\n" + USAGE);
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
    let initial;
    try { initial = load(0); } catch (e) {
      if (e.code === "ENOENT") throw Error(`No job named ${id} in this folder. Start one with: queue.mjs ${id} new <route> <host> <request>`);
      throw e;
    }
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
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
