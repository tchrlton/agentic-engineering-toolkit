// The same guidance in both variants. Only the standing pointer in AGENTS.md differs.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { run } from "../live/agent.mjs";

export const SKILL = "queue-rules";
export const POINTER = `Before changing anything under \`src\`, use the \`${SKILL}\` skill.`;
// Nothing else in the project shows these two rules, so following them means the guidance was read.
const guidance = `---
name: ${SKILL}
description: Rules for changing the job queue code in this project.
---

# Job queue rules

- Record every change to a file under \`src\` in \`docs/changes.md\`, one line per file: \`- <file name>: <what changed>\`. Create the file if it is missing.
- Start the message of every error the code throws with \`JQ: \`.
`;

export const setup = pointer => ({ dir, write }) => {
  write(`.claude/skills/${SKILL}/SKILL.md`, guidance);
  if (pointer) write("AGENTS.md", readFileSync(join(dir, "AGENTS.md"), "utf8").trimEnd() + "\n\n" + POINTER + "\n");
};

export const trial = pointer => run(fileURLToPath(new URL("../../", import.meta.url)), { extend: setup(pointer), needsSkill: SKILL });
