// Keep the key with the operator. Reviewers receive only the packet.
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { pathToFileURL } from "node:url";
import { evaluate } from "./run.mjs";

export function prepare(suite, observations) {
  if (!Array.isArray(observations)) throw Error("Expected an array of observations");
  const rows = observations.map(({output, ...row}) => {
    if (typeof output !== "string" || !output.trim()) throw Error("Missing answer");
    return { ...row, output, token: randomUUID(), passed: [] };
  });
  const { summary, effort } = evaluate(suite, rows);
  if (summary.length !== 2 || !["baseline", "candidate"].every(v => summary.some(s => s.variant === v))
      || summary[0].model !== summary[1].model || effort !== "clear")
    throw Error("Match baseline and candidate on model and explicit effort");
  const packet = rows.map(({token, id, output}) => {
    const {request, checks} = suite.cases.find(c => c.id === id);
    return { token, request, checks: [...checks], output, passed: null };
  }).sort((a,b) => a.token.localeCompare(b.token));
  return { packet, key: { suite, rows } };
}

export function score({suite, rows}, reviews) {
  const votes = new Map(reviews.map(r => [r.token, r]));
  if (votes.size !== rows.length || reviews.length !== rows.length) throw Error("Missing or duplicate review");
  const graded = rows.map(row => {
    const review = votes.get(row.token);
    const task = suite.cases.find(c => c.id === row.id);
    if (!review || review.output !== row.output || !Array.isArray(review.passed)
        || review.request !== task.request || !isDeepStrictEqual(review.checks, task.checks))
      throw Error("Missing grade or changed answer, request or checks");
    return { ...row, passed: review.passed };
  });
  // The evaluator takes the first variant as the baseline, regardless of input order.
  graded.sort((a,b) => a.variant.localeCompare(b.variant));
  const {summary, regressions, ok, rows: results} = evaluate(suite, graded);
  const lift = summary[1].accepted - summary[0].accepted;
  const routing = results.map(({variant, id, trial, skill, routing}) =>
    ({variant, id, trial, skill, routing}));
  return {summary, regressions, lift, routing, decision: !ok ? "hold" : lift > 0 ? "improved" : "no gain"};
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [mode, ...args] = process.argv.slice(2);
  const read = f => JSON.parse(readFileSync(f, "utf8"));
  if (mode === "prepare" && args.length === 3) {
    const {packet, key} = prepare(read(args[0]), read(args[1]));
    mkdirSync(args[2], {mode: 0o700});
    for (const [name, data] of Object.entries({key,packet}))
      writeFileSync(join(args[2], name + ".json"), JSON.stringify(data,null,2) + "\n", {flag:"wx",mode:0o600});
  } else if (mode === "score" && args.length === 2) {
    const result = score(read(args[0]), read(args[1]));
    console.log(JSON.stringify(result,null,2));
    if (result.decision !== "improved") process.exitCode = 1;
  } else throw Error("Use prepare SUITE RUNS NEW_DIR or score KEY REVIEWED_PACKET");
}
