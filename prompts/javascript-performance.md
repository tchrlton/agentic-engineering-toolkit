# JavaScript tooling performance

Use the [VoidZero Performance Playbook](https://perf.voidzero.dev/) to investigate slow checks, builds and page loads. The [full playbook](https://perf.voidzero.dev/index.md) includes the triage steps and all prompts. For a single bottleneck, pick one from the [prompt directory](https://perf.voidzero.dev/llms.txt).

```text
Apply https://perf.voidzero.dev/index.md to <repository or package>.
Read the project rules, manifests, lockfiles, scripts and CI first.
Give a short plan and account for each prompt. If a tool is absent,
check whether the prompt covers migration before skipping it.

For each applicable change, measure the existing command, try one
change at a time and repeat under the same conditions. Check outputs,
test coverage and work moved to other steps. Keep only verified gains.
Undo only your own unsuccessful experiments.

Respect the playbook's approval gates. Explain the trade-off and
continue with independent work while a decision is pending.
Report the revision, commands, before and after numbers, changed
files and a short reason for each skipped, deferred or blocked item.
```
