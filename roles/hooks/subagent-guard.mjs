// PreToolUse hook for named subagents (Bash and PowerShell). Usage in agent frontmatter:
//   command: node "<home>/.claude/hooks/subagent-guard.mjs" <role>
// Exit 2 blocks the command and shows the reason to the subagent. Exit 0 allows it.
// Command text matching catches mistakes, not deliberate workarounds.
import { readFileSync } from "node:fs";

// Reading a PR or a run log stays allowed. Changing, publishing or watching does not.
const PR_WRITE =
  /\bgh\s+(pr\s+(create|merge|close|reopen|ready|edit|comment|review)|workflow\s+(run|enable|disable)|run\s+(rerun|cancel)|release\s+(create|upload|edit|delete))\b|\bgh\s+api\b.*(\s-X\s*(POST|PUT|PATCH|DELETE)\b|--method\s+(POST|PUT|PATCH|DELETE)\b|\bmerge\b|\bdispatches\b)/i;
// A merge script runs gh itself, so its own name is matched. Dry runs stay allowed.
const MERGE_SCRIPT = /\b(land\.mjs|(pnpm|npm|yarn|bun)(\.cmd)?\s+(run\s+)?land)\b(?!.*--dry-run)/i;
const CI_WATCH = /\bgh\s+(pr\s+checks|run\s+(watch|list|view))\b|--watch\b/i;
const PUSH = /\bgit\s+push\b/i;
const GIT_STATE =
  /\bgit\s+(commit|push|merge|rebase|reset|checkout|switch|stash|clean|restore|tag|cherry-pick|am|apply)\b/i;
const INSTALL =
  /\b(pnpm|npm|yarn|bun)(\.cmd)?\s+(add|install|i|remove|rm|uninstall|up|update|upgrade|link)\b|\bpip3?\s+install\b|\b(winget|choco|scoop)\s+install\b|\bcargo\s+install\b|\brustup\s+(install|toolchain|component|target)\b/i;
const DELETE = /(^|[\s;&|(])(rm|rmdir|del|Remove-Item|Clear-Content|Move-Item|mv)\s/i;

const RULES = {
  "deep-investigator": [
    [GIT_STATE, "changes git state; leave commits, branches and pushes to the owner"],
    [INSTALL, "installs or removes packages or tools"],
    [PR_WRITE, "changes PRs, releases or CI; the owner handles publishing"],
    [/\bgh\s+(pr\s+checks|run\s+watch)\b|--watch\b/i, "watches CI; report and stop instead"],
    [MERGE_SCRIPT, "runs the merge script; the owner merges"],
    [DELETE, "deletes or moves files; investigations stay non-destructive"],
  ],
  "implementation-worker": [
    [PUSH, "pushes; the parent integrates and publishes"],
    [PR_WRITE, "opens or changes PRs or CI; the parent handles that"],
    [MERGE_SCRIPT, "runs the merge script; the parent merges"],
    [CI_WATCH, "monitors CI; the parent handles that"],
  ],
  // Edits only when assigned, so it keeps run logs for diagnosis but never publishes or watches.
  specialist: [
    [PUSH, "pushes; the parent integrates and publishes"],
    [PR_WRITE, "opens or changes PRs or CI; the parent handles that"],
    [MERGE_SCRIPT, "runs the merge script; the parent merges"],
    [/\bgh\s+(pr\s+checks|run\s+watch)\b|--watch\b/i, "watches CI; report and stop instead"],
  ],
};

export function verdict(role, command) {
  for (const [pattern, reason] of RULES[role] ?? []) {
    if (pattern.test(command)) return reason;
  }
  return null;
}

const role = process.argv[2];
if (role) {
  let command = "";
  try {
    command = JSON.parse(readFileSync(0, "utf8")).tool_input?.command ?? "";
  } catch {
    process.exit(0);
  }
  const reason = verdict(role, command);
  if (reason) {
    console.error(`Blocked for ${role}: this command ${reason}. Report what you need instead.`);
    process.exit(2);
  }
}
