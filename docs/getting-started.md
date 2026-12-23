# Getting started

You need Node 22 or later and git. Run commands from the toolkit folder. `preview` shows what a command would do and writes nothing.

## Start without installing

Read [what you can run](capabilities.md) and try the [worked example](../examples/README.md). For a pre-existing agent project, start with a disposable checkout and compare skills before copying anything.

## Optional machine-wide setup

Skip this step if you only want project skills. Review the roles and model names for your client before installing them.

```text
node bin/toolkit.mjs preview home workflow roles instructions
node bin/toolkit.mjs install home workflow roles instructions
```

This copies the guides to `~/.agent-workflow/`, the named roles to `~/.claude/agents/` and `~/.codex/agents/`, and short defaults to `~/.claude/CLAUDE.md` and `~/.codex/AGENTS.md`. Start a new session to load them.

If a managed file differs, installation stops before writing anything and lists what differs. Merge by hand, or add `--replace` to back up those files and take the toolkit's version. Your own instruction files and session learnings are never overwritten.

## Explore a design and hand it off

```text
node bin/toolkit.mjs install ../my-project skill/architect skill/handoff
```

Start with [architecture exploration](../skills/architect/SKILL.md). Try `/architect Which component should retire stale resources during migration?` in Claude Code or use `$architect` in Codex. Review the [architecture brief](../skills/architect/assets/architecture-brief.md) together.

Use [handoff](../skills/handoff/SKILL.md) with a specific scope, for example `/handoff Draft a ticket from the accepted brief. Do not submit it.` Use `$handoff` in Codex. Live dispatch requires an authorized destination and a connected workflow tool.

## Set up a project

```text
node bin/toolkit.mjs install ../my-project starter tools guardrails skill/verify skill/land-pr
```

Existing `AGENTS.md`, `CLAUDE.md` and settings files are kept, so merge what you want from `starter/` and `guardrails/`. Then:

1. Fill in every `<fill>` placeholder. The setup command and the smallest useful check matter most.
2. Set `check` in `agent-tools.json` to the command that proves a change works.
3. Keep `docs/README.md` and `docs/handoffs/CURRENT.md` short. Only these two are read at the start of every session.
4. Make one small change and take it through the check, the handoff and a PR.
5. Add the Stop hook, CI or visual checks only when the project needs them.

Use `--client claude` or `--client codex` if you work with only one of them.

## Keep it current

```text
node bin/toolkit.mjs audit ../my-project starter tools guardrails
```

`changed` means the project's copy differs from the toolkit. If the improvement belongs everywhere, bring it back here first, then reinstall with `--replace`. `yours` marks files you are meant to edit.

## Where an improvement goes

| It is about | Put it in |
|---|---|
| Every project | This repo: `workflow/`, `tools/`, `skills/` or `prompts/` |
| One repository's commands or rules | That repo's `AGENTS.md` |
| The task in progress | That repo's `docs/handoffs/CURRENT.md` |
| Your machine or preferences | `~/.claude/CLAUDE.md` and `~/.codex/AGENTS.md` |
