# Getting started

Run these commands from the toolkit folder with Node 22 or later and Git. Use `preview` to see what would change without writing any files.

## Try a temporary project

Run `node examples/first-win.mjs` to install the review skill in a temporary project. The example edits the installed skill so you can see how the installer handles a conflict. Read [what you can run](capabilities.md) and try the [worked example](../examples/README.md). If your project already uses agents, compare skills in a disposable checkout before copying anything.

## Explore a design and hand it off

```text
node bin/toolkit.mjs preview ../my-project skill/architect skill/handoff
node bin/toolkit.mjs install ../my-project skill/architect skill/handoff
```

Start with [architecture exploration](../skills/architect/SKILL.md). Try `/architect Which component should retire stale resources during migration?` in Claude Code or use `$architect` in Codex. Review the [architecture brief](../skills/architect/assets/architecture-brief.md) together.

Use [handoff](../skills/handoff/SKILL.md) with a specific scope, for example `/handoff Draft a ticket from the accepted brief. Do not submit it.` Use `$handoff` in Codex. Live dispatch requires an authorized destination and a connected workflow tool.

## Set up a project

```text
node bin/toolkit.mjs preview ../my-project starter tools guardrails skill/verify skill/land-pr
node bin/toolkit.mjs install ../my-project starter tools guardrails skill/verify skill/land-pr
```

The installer keeps your existing `AGENTS.md`, `CLAUDE.md` and settings files. Merge the parts you want from `starter/` and `guardrails/`.

1. Fill in every `<fill>` placeholder. The setup command and the smallest useful check matter most.
2. Set `check` in `agent-tools.json` to the command that proves a change works.
3. Keep `docs/README.md` and `docs/handoffs/CURRENT.md` short. Load the handoff when resuming work.
4. Make one small change and take it through the check, the handoff and a PR.
5. Add the Stop hook, CI or visual checks only when the project needs them.

For Codex alone omit the Claude-only `guardrails` module and append `--client codex`. For Claude Code alone append `--client claude`. Review the [trust boundary](../workflow/GUARDRAILS.md) before enabling scripts.

## Optional machine-wide setup

Skip this step if you only want project skills. Review the roles and effective model defaults for your client before installing them.

```text
node bin/toolkit.mjs preview home workflow roles instructions
node bin/toolkit.mjs install home workflow roles instructions
```

This copies the guides to `~/.agent-workflow/`, the named roles to `~/.claude/agents/` and `~/.codex/agents/`, and short defaults to `~/.claude/CLAUDE.md` and `~/.codex/AGENTS.md`. Start a new session to load them.

If managed files differ, the installer lists them and stops before writing anything. Merge by hand, or add `--replace` to back up those files and take the toolkit's version. Your own instruction files and session learnings are never overwritten.

## Keep it current

```text
node bin/toolkit.mjs audit ../my-project starter tools guardrails
```

`changed` means the project's copy differs from the toolkit. If the improvement belongs everywhere, bring it back here first, then reinstall with `--replace`. `yours` marks files you are meant to edit.

Use the same module list and client flags for preview, install and audit. Audit exits 0 for matching files or retained seeds, 1 for missing or changed managed files, and 2 for usage errors. Check stderr for operational failures. Audit does not discover retired files.

To undo a trial, compare the preview with version control. Remove only newly added files you have reviewed, keeping shared files other modules use. Restore any replaced files from the printed backup path. Keep backups private and check for local edits before restoring. If installation stops midway, inspect the target. Some files may already have changed.

## Where an improvement goes

| What does the change affect? | Where does it go? |
|---|---|
| Every project | This repo: `workflow/`, `tools/`, `skills/` or `prompts/` |
| One repository's commands or rules | That repo's `AGENTS.md` |
| The task in progress | That repo's `docs/handoffs/CURRENT.md` |
| Your machine or preferences | `~/.claude/CLAUDE.md` and `~/.codex/AGENTS.md` |
