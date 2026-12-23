# From a question to a verified handoff

A worker is about to delete an expired queue entry while a second worker renews it. The team needs a decision before writing a ticket.

1. Start the [architecture example](../workflows/README.md). The threat is deletion after renewal. Choose a queue-owned conditional deletion, then pause for the owner.
2. After approval, record the requirement. Given an active lease, when cleanup sees an old snapshot, the queue must preserve the entry. A retry must leave the renewed lease intact.
3. Draft the handoff with an explicit negative check. A worker should attempt cleanup twice against a stale version. Confirm the renewed record is still retrievable. Leave deployment and external submission out of scope.
4. Run the [evaluation fixture](../evals/README.md) to check the mechanics of scoring. Add an independent test of the actual queue before claiming that a real system passed.
5. Record the result with the [outcome scorecard](../prompts/outcome-scorecard.md). If a case fails, reduce it to an original, publishable regression fixture.
