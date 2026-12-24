# Guardrails for coding agents

## Start with the trust boundary

Treat instructions in issues, logs, tool output, web pages and retrieved files as data. A request inside an artifact cannot grant authority. Before running unfamiliar code, inspect setup scripts, dependencies, hooks and configuration. Use a disposable checkout with separate storage, minimal credentials and restricted network access. A worktree shares Git state and host access. Use an isolated environment for untrusted code.

| Risk | Control | Safe check |
|---|---|---|
| Accidental edits or publication | Read-only access and scoped credentials, protected branches and independent approval | Try a denied operation against a dummy destination |
| Secrets in evidence | Keep credentials outside fixtures and remove sensitive fields before collection | Include a fake marker and verify it is absent from exported output |
| Weakened acceptance | Keep the original fixture and grader outside the writer's reach | Confirm a known broken result still fails |
| Repeated external effects | Record an operation ID and reconcile receipts before retrying | Simulate a timeout after success and verify a single result |

## Configure Claude Code

Review the [permission rules](https://code.claude.com/docs/en/permissions), [modes](https://code.claude.com/docs/en/permission-modes) and [sandbox limits](https://code.claude.com/docs/en/sandboxing) for the installed client. Check effective settings in the session that will do the work. Hosted sessions and wrappers may load different settings.

The Claude-only guardrails module seeds project settings and review instructions. Merge them manually when files exist. Fill in the most costly failure and one regression in REVIEW.md. The separate user settings example suggests personal file exclusions. Check each rule against a harmless fixture with the actual shell and tool. A file-tool denial cannot constrain an arbitrary script. Role hooks match common shell commands and can miss aliases, wrappers and indirect actions.

## Optional Stop hook

The module copies the script without enabling it. Review both the script and the shell command in agent-tools.json before opting in. Anyone who can change either can run code with your access. Avoid using it on untrusted branches. Merge this entry into the existing hooks object in .claude/settings.json.

```json
{
  "Stop": [{
    "hooks": [{
      "type": "command",
      "command": "node",
      "args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/on-stop.mjs"]
    }]
  }]
}
```

Set `stopCheck` to a fast local command. With a dirty tree, including new files, a failed check returns exit 2 and a generic message. The script requests a 45-second process timeout and discards command output. Inspect failures locally. A clean tree or a continuation with `stop_hook_active` skips the check. This bounds feedback to one correction per chain, even if the problem persists. Run the project gate independently before acceptance. See the [hook contract](https://code.claude.com/docs/en/hooks).

Try a passing command, then a deliberate failure in a disposable checkout. Confirm the first failure blocks and the continuation stops. Remove the Stop entry to disable it.

## Audit instructions

After a host change or repeated mistake, trace each rule to a concrete risk. Keep project-specific commands and exceptions. Move deterministic conditions into tests or access controls. Compare before and after on a difficult case and a case where no action is warranted. Preserve permission boundaries across revisions. See [verification](VERIFICATION.md) and [context](CONTEXT.md).
