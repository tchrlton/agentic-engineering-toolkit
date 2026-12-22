# Pull requests

## One reviewable pull request per outcome

- Commit small. Publish one reviewable PR per outcome, with one integrated verification on the stable combined result. After a real fix, repeat only the affected checks.
- Keep risky independent work separate, such as data migrations, scene or schema changes, and art awaiting owner review.
- Before publishing, reconcile the latest evidence: branch and head, dirty inputs, behavior, result, unresolved risk and next action. Retire replay requests the newer result supersedes.
- Estimate, not promise. In one audit, removing two or three separate passing gates at a median of 8.5 minutes each was estimated at 17–25 workflow minutes. Wall time could stay the same if work overlapped or the combined selection grew.

## Launch, handoff and merge checks

- **Choose the model explicitly.** Match the model to the work, including coordination. See [Model routing](MODEL-ROUTING.md). In an audit, record the selected model and confirmed execution separately. Leave execution unknown when the host has no evidence.
- **Reuse handoff evidence.** Keep one brief with the checkout base, acceptance check, latest verified result and remaining risk. Reuse a result when its revision and inputs still match. Repeat the check when they change in a way that affects coverage.
- **Validate skipped jobs before merging.** Inspect the ready pull request on its current head. Match each skip to the coverage required by its changed paths. A draft run can pass with browser jobs skipped even when the ready head requires them. If draft and ready events can cancel each other, give them separate cancellation groups.

## Wait for pull requests without polling

- Use one event-driven watch when a merge or check result is actually pending. Do not poll with loops, sleeps or repeated status reads. Finish pushes and any other independent work first, then wait.
- Give a routine bot-only progress notice, such as a preview deployment comment, a one-line disposition. Skip the extra PR read and progress message, and keep the watch.
- Always act on failures, mixed or uncertain events, human review feedback, conflicts and readiness. Before merging, verify the tested head, required results and reviews.
- This is a response policy, not a universal mute or an automatic saving. T3 still delivers bot comments, and a watch may offer no per-author filter. In one audit, 32 of 48 PR notifications were preview comments. Short turns that only acknowledged previews used under 0.5% of uncached input, an upper bound on that chatter.
- Changing notification filtering, CI scope or timeouts, automation or model defaults needs a separate owner decision.
