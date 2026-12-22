# Agentic Engineering Toolkit

[Read the field guide](https://tchrlton.github.io/agentic-engineering-toolkit/) · [Getting started](docs/getting-started.md) · [Changelog](CHANGELOG.md) · [MIT license](LICENSE)

Give Claude Code and Codex a repeatable way to explore a design, hand off a decision and verify a change. Pick individual skills, project templates or command-line tools. The installer runs locally with Node.js 22+ and Git. No package installation or API key is required.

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

By default both clients get copies. Append `--client codex` or `--client claude` to target one. Changed files stop installation unless you request a backup and replacement with `--replace`. Seed files stay yours. See [Getting started](docs/getting-started.md) for project setup and optional machine-wide defaults.

## What's inside

| Folder | Contents | Goes to |
|---|---|---|
| [`workflow/`](workflow/README.md) | Playbook, model routing, coordination, verification, PRs, guardrails, context, resources | `~/.agent-workflow/` |
| `instructions/` | Short personal defaults that point to those guides | `~/.claude/CLAUDE.md`, `~/.codex/AGENTS.md` |
| `roles/` | Five named subagents for each client and a guard hook | `~/.claude/`, `~/.codex/` |
| `starter/` | `AGENTS.md`, `CLAUDE.md`, docs index, handoff, decisions, PR template | A project |
| [`tools/`](tools/README.md) | Command summaries, checkpoints, pre-PR gate, guarded merge and more | `tools/agent/` in a project |
| `guardrails/` | Deny rules, `REVIEW.md`, optional Stop hook | A project |
| `skills/` | `architect`, `handoff`, `verify`, `land-pr`, `html-visualization`, `adhd` | `.claude/skills/`, `.agents/skills/` |
| [`packs/`](packs/gamedev/README.md) | Domain skills. Game development is the first | A project, one skill at a time |
| [`prompts/`](prompts/README.md) | Briefs, handoffs and review templates | Copy and paste |
| `docs/`, `guide/` | Docs about the toolkit, and the offline guide built from all of the above | Stay here |

`toolkit.json` maps each module to its destination.

## Offline field guide

Open [the generated guide](guide/index.html) locally or use the same self-contained HTML as an artifact. Search chapters, copy Markdown or repository paths, check setup steps and filter resources. The evaluation worksheet keeps entries in the open page only. Copy trial results before reloading.

Edit the source Markdown and register new chapters in [chapters.json](guide/chapters.json). Run `npm run guide` to rebuild and `npm test` to check the result. Keep one generated copy in the repository.

## Contributing and license

See [Contributing](CONTRIBUTING.md) for development and testing. Please [report security issues privately](SECURITY.md).

The original toolkit is available under the [MIT license](LICENSE). The installer includes a copy at `.agent-toolkit/LICENSE` in the target folder. Bundled skills retain their [third-party notices](THIRD-PARTY.md).
