import { start, advance, inspect, routes } from "../workflows/engine.mjs";
import assert from "node:assert/strict";

for (const route of Object.keys(routes)) {
  let job = start(route, "Expire unclaimed queue entries. Preserve active jobs.");
  let failed = false;
  while (inspect(job).steps.length) {
    const { steps, status } = inspect(job);
    const step = steps[0];
    const action = status === "awaiting approval" ? "approve" : job.blocked ? "retry" :
      route === "recovery" && !failed ? "fail" : "complete";
    if (action === "fail") failed = true;
    job = advance(job, {step, action, evidence: "Synthetic fixture for " + step});
  }
  assert.equal(inspect(job).status, "done");
  console.log(route, job.history.map(e => e.step + "/" + e.action).join(" -> "));
}
