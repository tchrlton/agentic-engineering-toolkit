# Agentic Engineering Toolkit

[Read the field guide](https://tchrlton.github.io/agentic-engineering-toolkit/) · [Getting started](docs/getting-started.md) · [Changelog](CHANGELOG.md) · [MIT license](LICENSE)

Use the toolkit to build, run, and improve AI coding agents with reusable skills, evaluations, workflows, engineering standards, tools, and guides.

With Node.js 22+ and Git, run `node examples/first-win.mjs` from this checkout. The example installs a skill in a temporary folder, then shows how the installer detects and preserves a local edit. The examples need no package installation or provider account. Then [choose a part by problem](docs/capabilities.md) or [review an existing change](examples/README.md#review-a-change-in-an-existing-repository).

See [language boundaries](docs/architecture.md) for TypeScript development and optional native Rust and WebAssembly evaluation tools. For playtesting see the separate [game development toolkit](https://github.com/tchrlton/agentic-gamedev-toolkit).

## Follow a practice from discovery to validation

[Turn a correction into a check](docs/corrections.md). Run a release gate that catches skipped work even when both jobs exit zero, then decide whether a written rule still helps.

Browse the [research register](research/register.md) by practitioner or topic. Run `npm run research -- due` for follow-ups and use the [review method](research/README.md) to contribute an independently tested idea. See [tried and not adopted](research/not-adopted.md) for popular tools that did not work in our setup, and why.

## Try it in a project

Clone the toolkit next to an existing project. Replace `../my-project` with its path and review the preview before installing.

```text
git clone https://github.com/tchrlton/agentic-engineering-toolkit.git
cd agentic-engineering-toolkit
node bin/toolkit.mjs list
node bin/toolkit.mjs preview ../my-project skill/architect skill/handoff
node bin/toolkit.mjs install ../my-project skill/architect skill/handoff
node bin/toolkit.mjs audit ../my-project skill/architect skill/handoff
```

Start a new session in the target project. Try `/architect Where should stale resources be cleaned up?` and then `/handoff Draft a ticket from the decision for review.` In Codex use `$architect` and `$handoff`. Live dispatch needs an authorized integration.

The installer writes copies for both clients by default. Append `--client codex` or `--client claude` to target one. Changed files stop installation unless you request a backup and replacement with `--replace`. Seed files stay yours. See [Getting started](docs/getting-started.md) for project setup and optional machine-wide defaults.

To add the [writing skill](skills/writing/SKILL.md), use `node bin/toolkit.mjs preview ../my-project skill/writing`, then repeat with `install` after checking the paths. It covers documentation and public copy, including portfolio pages.

## What's inside

| Folder | Contents | Goes to |
|---|---|---|
| [`workflow/`](workflow/README.md) | Playbook, model routing, coordination, verification, PRs, guardrails, context, resources | `~/.agent-workflow/` |
| `instructions/` | Short personal defaults that point to those guides | `~/.claude/CLAUDE.md`, `~/.codex/AGENTS.md` |
| `roles/` | Five named subagents for each client and a guard hook | `~/.claude/`, `~/.codex/` |
| `starter/` | `AGENTS.md`, `CLAUDE.md`, docs index, handoff, decisions, PR template | A project |
| [`tools/`](tools/README.md) | Command summaries, checkpoints, pre-PR gate, guarded merge and more | `tools/agent/` in a project |
| `guardrails/` | Deny rules, `REVIEW.md`, optional Stop hook | A project |
| [Skills](skills/README.md) | Selectable skills for discovery, delivery and improvement | Client skill folders |
| [Workflows](workflows/README.md) and [integrations](integrations/README.md) | Queue, approval gates, host packets and recovery | Run locally |
| [Evals](evals/README.md) and `examples/` | Executable grading and trial fixtures | Run locally |
| [Standards](standards/README.md) and [research](research/README.md) | Acceptance criteria and evidence | Reference |
| [`prompts/`](prompts/README.md) | Briefs, handoffs, review templates and [goated prompts](prompts/goated/README.md) | Copy and paste |
| `docs/`, `guide/` | Docs about the toolkit, and the offline guide built from all of the above | Stay here |

`toolkit.json` maps each module to its destination.

## Offline field guide

Open [the generated guide](guide/index.html) locally or use the same self-contained HTML as an artifact. Search chapters, copy Markdown or repository paths, check setup steps and filter resources. The evaluation worksheet keeps entries in the open page only. Copy trial results before reloading.

For agents and bots, the [Markdown index](guide/llms.txt) links to each chapter and prompt on the main branch. It ships alongside the HTML as `llms.txt`. For offline use, the HTML includes the source Markdown in the JSON script `#sources`, keyed by chapter ID with ordered pairs of repository path and text.

Edit the source Markdown and register new chapters in [chapters.json](guide/chapters.json). Run `npm run guide` to rebuild both files and `npm test` to check them.

## Contributing and license

See [Contributing](CONTRIBUTING.md) for development and testing. Please [report security issues privately](SECURITY.md).

The original toolkit is available under the [MIT license](LICENSE). The installer includes a copy at `.agent-toolkit/LICENSE` in the target folder. See [provenance and historical bundles](THIRD-PARTY.md).
