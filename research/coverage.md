# Review coverage, 2026-12-23

Baseline `a8811a1` (v0.2.0). Counted the 130 paths from `git ls-tree -r --name-only a8811a1`, including hidden files. Each row covers all files in the named group. New evidence files and the disposable example are outside the baseline count. See [sources and gaps](sources.md) and [decisions](../docs/decisions.md).

| Baseline paths | Count | Review and disposition |
|---|---|---|
| Root dotfiles | 4 | Keep LF, generated HTML classification, private state exclusions and Node 24 development default. Test the Node 22 floor separately. |
| .github | 4 | Keep both issue templates, manual CI trigger and limited Pages deployment. Checked action revisions against upstream releases. Add an explicit Node matrix and disposable CLI check to manual CI. |
| AGENTS.md, CLAUDE.md, CONTRIBUTING.md, LICENSE, package.json | 5 | Keep one instruction import, scoped commits, MIT notice, private package and built-in scripts. No release or dependency change. |
| README.md, SECURITY.md, THIRD-PARTY.md, CHANGELOG.md | 4 | Lead with a reproducible outcome, clarify local trust and record changes separately from release history. Retain historical attribution. |
| bin and toolkit.json | 2 | Review expansion, seed handling, clients and backup writes. Reject redirected backups and isolate hard-linked files. Test clean installs, drift, repeat replacement and Codex-only selection. |
| docs | 6 | Match goals to commands, make home setup optional, show rollback, add a near miss, remove host assumptions, repair roadmap separators and record decisions. |
| evals | 5 | Keep the versioned three-case fixture and paired sample. Validate before collection, reject unknown checks and incomplete trial numbering, report first, any and every success. |
| examples | 4 | Keep deterministic agent and separate grader for reproducibility. Check an already-sent draft, clarify simulation and add cross-project examples. |
| guardrails | 4 | Bound Stop feedback and protect the command configuration. Retain optional personal exclusions. Review generated output when it affects risk. |
| guide | 6 | Review template, reader, renderer, builder, registry and generated artifact together. Include all skills, reject missing chapter links, expose search truncation and check embedded source fidelity. |
| instructions and roles | 12 | Retain five matched responsibilities in each client and the advisory shell guard. Remove fixed model assumptions. Check both clients in temporary homes. |
| integrations | 4 | Keep four draft packet formats and manual T3 template. Test refusal, timeout and positive decisions in simulation. No transport, authentication or live host claim. |
| prompts | 14 | Keep the index and 13 independent copyable blocks. They cover different decisions and handoffs. Remove overlapping blocks from the playbook. |
| research and standards | 2 | Link studies to original experiments and require a known wrong result to fail. |
| skills | 16 | Keep refine, architect and its asset, challenge, spec, handoff, audit, optimize and postmortem scoped to distinct tasks. Strengthen review, eval, verification, HTML handling and both landing controls. Check the catalog against guide sources. |
| starter | 7 | Load the handoff on resumption. Keep the shared import, decision log, current-state note and unverified feature seed. Align PR checklist and docs index. |
| test | 4 | Fix worktree metadata handling. Expand installer, content, tool, workflow and grader controls. |
| tools | 13 | Narrow documentation exemptions, check configuration and review evidence, harden local state and PID matching, compare alpha and exact PNG names. Keep configurable project commands, summary, focus, checkpoint, lock, subject and path-selection interfaces. |
| workflow | 11 | Keep the standalone index and editable closeout seed. Remove unsupported performance anecdotes and duplicate examples. Align routing, context, coordination, verification, PRs, hooks and resources with observed limits. Exercise usage parsing on synthetic data. |
| workflows | 3 | Keep step order, parallel join and explicit recovery. Reject malformed initial state and protect local queue storage outside the toolkit checkout. |

## Reproduction and limits

Run `npm test`, `node examples/first-win.mjs`, `npm run demo`, `npm run eval` and `node guide/build.mjs --check`. The release baseline's privacy check read the Git pointer in a linked worktree. The corrected test excludes Git metadata and still scans distributed content.

Review included historical notices and distribution boundaries, matching role purposes, links and repeated text. Shared templates and generated output explain intentional overlap. This review cannot establish authorship against all external works. No live model, hosted CI, permissions, billing, PR merge, browser interaction or deployment was certified. State files require a trusted local writer. The queue is an event log without authentication or crash repair.

## Local verification record

On Windows, the working tree with the changes above passed 38 tests on Node 22.24.0 and 26.14.0. The disposable CLI example left preview empty, matched installed bytes and preserved a local edit. The demo completed all 11 synthetic routes. The sample baseline accepted five of six attempts and the candidate accepted six of six. The simulated canvas checks alpha changes without a browser. HTTP checks on the linked resources verified responses only.

Next check for an adopter: run `node examples/first-win.mjs` in a clean checkout, then try the [read-only review](../examples/README.md#review-a-change-in-an-existing-repository) on a representative local change before enabling automation.
