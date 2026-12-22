// Git commit-msg hook: Conventional Commits with a scope, such as fix(api): refresh expired tokens.
// Git's own merge, revert and fixup subjects pass. Wire it up with your hook manager:
//   node tools/agent/commit-msg.mjs <message-file>
import { readFileSync } from "node:fs";

const TYPES = "feat|fix|docs|chore|refactor|test|perf|build|ci|style|revert";
const CONVENTIONAL = new RegExp(`^(${TYPES})\\([a-z0-9/._-]+\\)!?: \\S`);
const GIT_MADE = /^(Merge |Revert "|fixup! |squash! |amend! )/;

export function checkSubject(subject) {
  return CONVENTIONAL.test(subject) || GIT_MADE.test(subject);
}

const file = process.argv[2];
if (file) {
  const subject =
    readFileSync(file, "utf8")
      .split(/\r?\n/)
      .find((line) => line.trim() && !line.startsWith("#")) ?? "";
  if (!checkSubject(subject)) {
    console.error(`Commit subject "${subject}" needs a type and scope, like:`);
    console.error("  fix(api): refresh expired tokens");
    console.error(`Types: ${TYPES.replaceAll("|", ", ")}`);
    process.exit(1);
  }
}
