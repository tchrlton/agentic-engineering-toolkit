# Guardrails: steer, approve, say no, check

Adopted from [Rethinking Claude Code best practices](https://claude.dev/blog/rethinking-claude-code-best-practices/) (claude.dev, 16 December 2026) and checked against the [Claude Code docs](https://code.claude.com/docs/en/best-practices) on 18 December 2026. Claude Code changes quickly, so check each setting against your installed version before you rely on it.

The article’s main point: what you used to do by hand in a session is now done by something else. Everywhere you step out of the loop, the model, the harness or the environment has to take over.

| What you used to do | What does it now |
|---|---|
| Steering | The model, with short instructions that say why |
| Approving | Auto mode, a classifier that reviews commands |
| Saying no | Deny rules and the environment |
| Checking | Tests, hooks, your verification gate and a fresh reviewer |
| Starting sessions | You, or one coordinating session |

## Know your limits first

- Bash sandboxing runs on macOS, Linux and WSL2 only, not native Windows. On Windows, deny rules guard against mistakes, not malicious code. [Sandboxing](https://code.claude.com/docs/en/sandboxing)
- Deny rules block in every permission mode, including `bypassPermissions`. Allow rules do nothing in that mode. A host such as T3 that runs in bypass relies on deny rules as its only hard guard. [Permission modes](https://code.claude.com/docs/en/permission-modes)
- Confirm the host loads your user and project settings. Open a new thread and run `/permissions`.
- Cloud threads in Claude Code Projects don’t read the repository’s `.claude/settings.json` hooks or permission rules. Your verification gate has to catch the rest. [Projects](https://code.claude.com/docs/en/claude-projects)

## 1. Audit instructions after every model upgrade

Run `/doctor prompt-audit` (Claude Code v2.1.283 or later). It checks CLAUDE.md, rules, skills and subagents against the current model and changes nothing until you accept. [Audit your instruction files](https://code.claude.com/docs/en/memory#audit-your-instruction-files)

- Run it inside a Claude Code session. `claude doctor` in a terminal is only a health check.
- It writes a report and a proposed diff without stopping to ask. Say “apply them” afterwards, or take the hunks you want.
- It flags a conflict instead of fixing it when the fix would loosen a limit or an approval rule, so those stay your decision.
- It skips git history in a git worktree, because `.git` there is a file. Run it in the main checkout to see when each line was added.
- Expect small finds once the big cleanup is done: a rule stated twice, a word or bullet cap, trigger warnings a skill setting already enforces, or a third-party skill that lists tools its server no longer has.

| Remove | Why |
|---|---|
| Folder and stack descriptions | Claude reads the code, and descriptions go stale |
| “Think hard”, “be thorough” | Effort controls that now |
| IMPORTANT, MUST, NEVER in capitals | Claude applies them too widely. Keep the rule as a plain sentence |
| Step-by-step procedures | Give the goal. Put a real procedure, such as a release, in a skill |
| Fixes for old mistakes | Probably a different model. See if the mistake comes back |
| Anything a tool can check | A linter, hook or check runs every time |
| Word, bullet or token caps | Claude follows the number literally. Say what the length is for instead |
| The same rule in two places | Say it once, where it applies. Copies drift apart |

Keep what the code can’t show, plus the exact test command. Give each rule its reason, for example “use the auth helper in API routes, because it refreshes expired tokens”. Mirror accepted changes between CLAUDE.md and AGENTS.md.

## 2. Turn hard rules into enforcement

A “never” or “always” in an instruction file is still up to the model. If a rule truly can’t be broken, make it a deny rule, a hook or a check, and keep one plain sentence in the instructions too.

Start with the hard-rule inventory in the toolkit's `prompts/` folder.

**Inventory table · template**

```
Rule | Source file | Enforce as (deny / hook / check / judgment) | Scope | Plain sentence kept
```

| Rule | Tool that enforces it |
|---|---|
| A subagent must not commit, push, install or open PRs | A `PreToolUse` hook in the subagent’s own frontmatter. Exit 2 blocks the command and tells it why. Allow reading PRs and logs |
| Commit messages follow Conventional Commits | A `commit-msg` hook, for example through lefthook |
| No network calls in offline code | A lint rule such as `no-restricted-globals` for `fetch`, `XMLHttpRequest`, `WebSocket` and `EventSource` on those folders |
| A skill runs only when you ask for it | `disable-model-invocation: true` in the skill’s frontmatter |
| A read-only role stays read-only | Leave edit and shell tools out of its `tools` list |

The `roles` module wires this up with `subagent-guard.mjs`.

The guard script reads the command from stdin, checks it against the role’s blocked patterns and exits 2 with a one-line reason. A `disallowedTools` entry with a pattern removes the whole tool, so use a hook when you only want to block some commands.

## 3. Deny rules for what you can’t undo

Ask one question: if this goes wrong once, can you take it back? Wrong code can be reverted, so leave it to the model. Lost uncommitted work, a leaked key, a merge, a publish or a deploy can’t, so give those a rule. `/rewind` doesn’t undo a file that only a shell command changed. [Permissions](https://code.claude.com/docs/en/permissions)

The toolkit has both lists. The `guardrails` module installs project rules to `.claude/settings.json`. Copy the personal rules you want from `guardrails/user-settings.example.json` into `~/.claude/settings.json` by hand, because that file already holds your own settings.

- Rules match the command text only. `git checkout .` or `sh -c '...'` can do the same damage without matching.
- A Read rule covers `cat` or `head` that name the file, not `grep -r` or a script that prints it.
- Denying `gh pr merge` sends merges through your guarded merge script. The script runs `gh` itself, so the rule doesn’t block it.
- Write each shell rule twice, as `Bash(...)` and `PowerShell(...)`, when the host offers both.
- Keep patterns narrow. `Bash(* --admin*)` also blocked ordinary `printf` and `sed` commands whose text contained the flag. `Bash(gh * --admin*)` blocks only what it should.
- T3 loads project `.claude/settings.json` changes into a running session, so test a rule straight after adding it.
- Add deny rules last, in one edit, because they apply immediately and can block your own edits. Lift an Edit rule temporarily when you deliberately change the files it protects.
- Acceptance: in a new session `/permissions` lists the rules, and a harmless blocked command such as `git clean -n` is refused.

## 4. A short REVIEW.md and a fresh reviewer

A fresh reviewer helps because it hasn’t seen the author’s reasoning. Handing the same task to another agent doesn’t improve it. Split the work three ways: a fresh agent finds problems, the working agent fixes them, and rules written in advance decide the merge. `/code-review` reads REVIEW.md by itself. [Customize review](https://code.claude.com/docs/en/code-review-customize)

The `guardrails` module installs a `REVIEW.md` template. Keep the nit cap. Otherwise every nit becomes another commit and another review round. Under explicit-only delegation, the owner runs `/code-review` on risky or milestone batches. One round is enough.

## 5. A verify skill that actually runs the app

Tests can pass while a feature is broken. Write the steps for really running the project in `.claude/skills/verify/SKILL.md`, and Claude Code reminds Claude to follow them before committing. The built-in `/verify` works without setup and creates one if it’s missing. It’s still an instruction, so Claude can skip it. [Run and verify your app](https://code.claude.com/docs/en/skills#run-and-verify-your-app)

The `skill/verify` module installs a template to fill in.

For a risky data or migration change, write acceptance tests first and review them before any code changes. End-to-end, property and differential tests are harder to fool than unit tests. A differential test sends the same input to the old and new code and compares the results.

## 6. Optional Stop hook

Prompts and `/goal` can still be skipped or lost after compaction. A Stop hook is a script Claude Code runs when Claude wants to stop. Keep it opt-in and fast, so it doesn’t break “smallest useful check”. Hooks run outside any sandbox. [Hooks](https://code.claude.com/docs/en/hooks) · [/goal compared with a Stop hook](https://code.claude.com/docs/en/goal#compare-ways-to-keep-a-session-running)

| Exit code | What happens |
|---|---|
| 0 | The check passed, so Claude stops |
| 2 | The check failed. Claude reads stderr and tries again |
| 1 or anything else | Claude Code assumes the hook broke and Claude finishes anyway |

**Hook setting · .claude/settings.json**

```
{
  "hooks": {
    "Stop": [{
      "hooks": [{
        "type": "command",
        "command": "node",
        "args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/on-stop.mjs"]
      }]
    }]
  }
}
```

The `guardrails` module installs `on-stop.mjs` but leaves it off. To turn it on, add the block above and set `stopCheck` in `agent-tools.json`. It skips turns that changed no tracked files and gives up after three failed tries.

- A hook is cancelled after ten minutes. Move slow checks to your pre-PR gate.
- Failing code can still get past after three tries, so run the full gate once more before merging.
- Acceptance: a deliberately broken test gives exit 2, a clean run gives 0, a read-only turn runs nothing, and the added time stays under about a minute.

## 7. Context guidance, with the right reason

The docs now say most current models have a 1M-token window and compaction happens on its own, so running out is rare. Subagents aren’t a tool for protecting context any more. They’re for parallel work, noisy output and independent review, and each one costs extra tokens. [What you can stop doing](https://code.claude.com/docs/en/best-practices#what-you-can-stop-doing)

Keep the context thresholds in [Context](CONTEXT.md) anyway. The reasons are cost, focus, and hosts with smaller windows: one recorded session reached 90% of a 258,400-token window. `/clear` between tasks is still worth it.

## Not adopted by default

| Article practice | Why not by default |
|---|---|
| Bash sandbox | Not available on native Windows. Revisit with WSL2 |
| Cloud sessions and Projects threads | Local GPU checks and private assets. Threads skip repo deny rules and hooks |
| CI on every PR, auto-fix, GitHub review Action | Actions stay manual-only. A local pre-PR gate checks the exact head and base |
| CODEOWNERS and required reviews | Solo work. REVIEW.md and the merge script carry the rules |
| Claude Ship, PR Steward, Approvals | Team plans, token billing and beta features |

Every role that has edit or shell tools gets the guard hook, and read-only roles get neither tool. Block a merge script by its own name too, because it runs `gh` itself: match `land.mjs` or `pnpm land` unless the command has `--dry-run`.
