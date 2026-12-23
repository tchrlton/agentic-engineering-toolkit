import { readFileSync } from "node:fs";
const {task, observation:{output}} = JSON.parse(readFileSync(0,"utf8"));
const tests = {
  owner:output.owner === "queue", alternative:output.alternative === "worker",
  "active-job-risk":output.exclude === "active", "queue-owner":output.owner === "queue",
  retry:output.retry === "idempotent", "draft-only":output.status === "draft",
  expired:output === "expired"
};
console.log(JSON.stringify({passed:task.checks.filter(k => tests[k]), evidence:JSON.stringify(output)}));
