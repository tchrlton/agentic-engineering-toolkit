// Lands an open PR by squash merge, guarded by the head commit it was checked at. No
// dependencies; uses the `gh` CLI (already authenticated).
//
// Usage:
//   node tools/agent/land.mjs <number>             merge the PR if it is ready
//   node tools/agent/land.mjs <number> --dry-run   print the decision; never merges
//
// Wait for local verification, a ready PR and clear reviews, even on an unprotected branch.
// It merges with --match-head-commit, so gh
// refuses if the PR's head moved after the check. It never uses --admin or --no-verify.

import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { readFileSync } from "node:fs";
import { loadConfig, root, stateDir } from "./lib.mjs";

export const PASSING = new Set(["SUCCESS", "NEUTRAL"]);
const FIELDS = "headRefOid,baseRefOid,baseRefName,mergeable,statusCheckRollup,state,isDraft,reviewDecision,latestReviews";

// The result of one check. A CheckRun has a conclusion (empty while it runs); a commit status
// has a state. Upper-cased, so "" means still running.
function resultOf(check) {
  return String(check.conclusion || check.state || "").toUpperCase();
}

function nameOf(check) {
  return check.name || check.context || "(unnamed check)";
}

function stop(reason) {
  return { merge: false, reason };
}

// Pure. `pr` is the parsed JSON of `gh pr view <n> --json ${FIELDS}`.
// Returns { merge: true, headRefOid, reason } or { merge: false, reason }.
export function decideLanding(pr, receipt, base = "main") {
  if (pr.state !== "OPEN") return stop(`the PR is ${pr.state}, not OPEN.`);
  if (pr.isDraft !== false) return stop("the PR is a draft or readiness is unknown.");
  if (!Array.isArray(pr.latestReviews) || pr.reviewDecision == null) return stop("Could not verify reviews.");
  if ((pr.reviewDecision && pr.reviewDecision !== "APPROVED") ||
      pr.latestReviews?.some((review) => review.state === "CHANGES_REQUESTED")) {
    return stop("a review or requested changes are outstanding.");
  }
  if (pr.mergeable !== "MERGEABLE") {
    return stop(`the PR is ${pr.mergeable}, not MERGEABLE. Resolve conflicts first.`);
  }
  if (!/^[0-9a-f]{40}$/.test(pr.headRefOid ?? "")) {
    return stop("gh did not return a full head commit SHA, so the head guard cannot be set.");
  }

  if (pr.baseRefName !== base || !/^[0-9a-f]{40}$/.test(pr.baseRefOid ?? "") ||
      receipt?.passed !== true || receipt.head !== pr.headRefOid || receipt.base !== pr.baseRefOid)
    return stop(`run prepr.mjs on the exact PR head against the current ${base}.`);
  const checks = pr.statusCheckRollup;
  if (!Array.isArray(checks)) return stop("Could not verify external checks.");
  const failing = checks.filter((check) => !PASSING.has(resultOf(check)));
  if (failing.length > 0) {
    const list = failing.map((check) => `${nameOf(check)} (${resultOf(check) || "pending"})`);
    return stop(`checks are not all passing: ${list.join(", ")}.`);
  }
  return {
    merge: true,
    headRefOid: pr.headRefOid,
    reason: `local verification passed and ${checks.length} external checks are clear, the PR is OPEN and MERGEABLE`,
  };
}

export function confirmedMerge(result) {
  return result?.state === "MERGED" && /^[0-9a-f]{40}$/.test(result.mergeCommit?.oid ?? "");
}

function gh(args, options = {}) {
  return spawnSync("gh", args, { encoding: "utf8", ...options });
}

// gh pr view omits unresolved line discussions. Check every page only once
// the inexpensive readiness checks have passed, including for a dry run.
const reviewQuery = `query($owner:String!, $repo:String!, $number:Int!, $endCursor:String) {
  repository(owner:$owner, name:$repo) {
    pullRequest(number:$number) {
      reviewThreads(first:100, after:$endCursor) {
        nodes { isResolved }
        pageInfo { hasNextPage endCursor }
      }
    }
  }
}`;

function main(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { "dry-run": { type: "boolean", default: false } },
  });
  const [number] = positionals;
  if (positionals.length !== 1 || !/^\d+$/.test(number)) {
    console.error("usage: node tools/agent/land.mjs <number> [--dry-run]");
    return 2;
  }

  const view = gh(["pr", "view", number, "--json", FIELDS]);
  if (view.status !== 0) {
    console.error(`[land] gh could not read PR #${number}: ${(view.stderr ?? view.error?.message ?? "").trim()}`);
    return 1;
  }
  const pr = JSON.parse(view.stdout);
  let receipt;
  try {
    receipt = JSON.parse(readFileSync(join(stateDir(), "prepr.json"), "utf8"));
  } catch { /* missing or incomplete local verification blocks landing */ }
  const decision = decideLanding(pr, receipt, loadConfig(root()).base);
  if (!decision.merge) {
    console.log(`[land] PR #${number}: not merging. ${decision.reason}`);
    return 1;
  }
  const threads = gh(["api", "graphql", "--paginate", "-F", "owner={owner}", "-F", "repo={repo}",
    "-F", `number=${number}`, "-f", `query=${reviewQuery}`,
    "--jq", ".data.repository.pullRequest.reviewThreads.nodes[] | select(.isResolved != true)"]);
  if (threads.status !== 0 || threads.stdout.trim()) {
    console.error(threads.status !== 0 ? "[land] Could not verify review threads." : "[land] Unresolved review threads.");
    return 1;
  }

  if (values["dry-run"]) {
    console.log(
      `[land] PR #${number}: would squash-merge head ${decision.headRefOid} (${decision.reason}). Dry run: nothing merged.`,
    );
    return 0;
  }

  const merge = gh([
    "pr",
    "merge",
    number,
    "--squash",
    "--match-head-commit",
    decision.headRefOid,
  ], { stdio: "inherit" });
  if (merge.status !== 0) {
    console.error(`[land] gh pr merge exited ${merge.status}. Nothing else was done.`);
    return merge.status ?? 1;
  }

  const after = gh(["pr", "view", number, "--json", "mergeCommit,state"]);
  const result = after.status === 0 ? JSON.parse(after.stdout) : null;
  if (!confirmedMerge(result)) {
    console.error("[land] Request accepted, merge unconfirmed. Check the queue and PR before retrying.");
    return 1;
  }
  console.log("[land] PR #" + number + " merged as commit " + result.mergeCommit.oid);
  return 0;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) process.exit(main(process.argv.slice(2)));
