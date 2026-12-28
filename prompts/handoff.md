# Compact handoff

Pass a result to another session.

```text
Item: <number or name>
Base and head: <commit>, dirty: yes or no
Changed files: <paths>
Result: <what changed>
Fixed constraints: <requirements and permissions the next owner must carry forward>
Evidence: <command or run label, exit status, device, build and cache>
Supersedes: <older request this result resolves, if any>
Open risk: <one line>
Open artifact: <exact local path to read for the next action, if any>
Next owner and action: <one line>
Keep it under 150 words. Leave out transcripts, saved data and full logs.
```
