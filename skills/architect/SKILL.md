---
name: architect
description: Explore where a change belongs, investigate existing architecture and compare design choices with the user before implementation.
---
# Architecture exploration

Start with the user-visible outcome and the decision that blocks progress. Stay in exploration until the user asks to move on. Leave code, tickets and external systems unchanged.

## Trace the system

Follow one real case from entry point to completion. Find who owns the state, who can change it and how failures are handled. Check tests, configuration, prior decisions and in-flight migrations. Cite paths and symbols. Distinguish deployed behavior from plans and assumptions. If a repository is unavailable, say which conclusion depends on it.

## Work through the choice together

Explain unfamiliar terms in the context of this system. Compare the closest existing pattern with the smallest viable alternative. When external patterns matter, consult primary sources and explain which assumptions carry over. Weigh ownership, failure modes, migration cost and reversibility. Identify a concrete second use case before recommending a shared abstraction.

Recommend an approach and explain what evidence would change it. Ask the most consequential unanswered question first. For example, if two services can expire a resource, which one can tell whether it is still in use? Revise the recommendation as answers arrive.

## Capture the decision

Use the [architecture brief](assets/architecture-brief.md) inline or save a filled copy where requested. Keep proposals separate from decisions the user accepted. Record unresolved blockers and a check that could disprove the design. Offer a handoff when ready. Agreement on a design alone grants no authority to dispatch work.
