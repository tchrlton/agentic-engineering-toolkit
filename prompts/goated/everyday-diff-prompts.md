# Everyday diff prompts

Four short prompts from a note titled "Goated Prompts", dated 10 September 2026. Copied word for word from a screenshot. The author isn't named in it.

## Simplification

```text
Now do a pass through this diff and look for any simplification opportunities (result in net less code). We want to avoid overdefensive validations that are already asserted ahead of time or result in acceptable errors downstream. We want to avoid overly generalized functions or small one-time-use helpers. We want to avoid tests that are redundant or not valuable enough. There may be none. If so, just say so.
```

## Incremental commits

```text
Break this work down into incremental commits on top of each other. We don't want anything too small, but we don't want one mega commit either. We want to prioritize each commit shipping incremental work that is reviewable.
```

## API

Written for Go. Change the last word for another language.

```text
Lets do an API and documentation pass (inline) on all of this diff. Make sure its documented in idiomatic fashion, as if this were going to be released as public developer documentation. We want high quality, readable, well explained, not complicated documentation. Avoid emdashes, overuse of semicolons, jargon, etc. We also want to make sure any new/changed variable, function, class, etc. names are idiomatic Go.
```

## Handoffs

```text
This plan sounds good. Make me a handoff prompt for another highly capable, trusted agent to work on as a markdown artifact. I'll copy and paste it myself. Don't be overly defensive, trust the agent.
```
