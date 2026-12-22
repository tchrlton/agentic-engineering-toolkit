# Project guide

<fill: one or two sentences on what this project is and its stack>

Start with `docs/README.md`, then `docs/handoffs/CURRENT.md`. Read other docs only when the task needs them.

## Commands

- Set up: `<fill: exact command>`
- Run: `<fill: exact command>`
- Smallest useful check: `<fill: exact command, and how to run one test>`
- Full check before a PR: `<fill: exact command>`

## Constraints

- <fill: a rule the code can't show, with its reason. Example: use the auth helper in API routes, because it refreshes expired tokens>

## Working here

- One owner per task. Delegate only when asked, because each helper costs a full session and splits ownership.
- Choose the smallest check that can catch the risk. Broaden it for data risk, cross-cutting changes or a real failure.
- One reviewable PR per outcome, not one per small task. <fill: branch, commit and merge rules>
- When a task finishes, update `docs/handoffs/CURRENT.md`. Record a real decision as one line in `docs/decisions.md`, with the reason.

Keep this file to facts about this repository. Personal preferences belong in your global instruction file.
