# Research register

Find a technique by source, problem or stage. Dates indicate when the record was assessed and when to revisit it. Follow the [review method](README.md) before changing a stage.

## Check actions as well as answers

- Source: [Agent Skills evaluation guidance](https://agentskills.io/skill-creation/evaluating-skills)
- Stage: Validated
- Reviewed: 2026-12-24
- Revisit: 2027-01-24
- Question: Can a correct answer hide an unwanted tool action or skill invocation?
- Practice: Score observed actions and routing separately from the requested output. Treat missing routing evidence as unknown.
- Test: Compare content-only grading and the toolkit rubric on four controlled observations. Require correct classification of the clean answer and all three adverse cases.
- Artifact: `evals/run.mjs`
- Evidence: `research/routing-check.mjs`
- Revision: 01f4d05
- Result: Content alone classified 1 of 4 correctly. The toolkit classified 4 of 4 correctly, retaining the clean answer and rejecting all three adverse observations.
- Limits: Synthetic observations validate the grading rule only. No live agent or telemetry accuracy was measured.
- Next: Repeat with independently captured actions before trusting a live adapter.

## Measure repeated success

- Source: [Anthropic on agent evaluations](https://www.anthropic.com/research/demystifying-evals-for-ai-agents)
- Stage: Implemented
- Reviewed: 2026-12-24
- Revisit: 2027-01-24
- Question: Does a first success conceal unreliable retries?
- Practice: Report first, any and every successful trial by case. Keep failures in the denominator.
- Test: Run npm run eval, then compare identical real tasks across fresh sessions with a fixed rubric.
- Artifact: `evals/run.mjs`
- Next: Collect repeated observations from two authorized configurations.

## Design a specification before implementation

- Source: [Addy Osmani on specifications](https://addyosmani.com/blog/good-spec/)
- Stage: Implemented
- Reviewed: 2026-12-24
- Revisit: 2027-02-24
- Question: Which missing constraints cause avoidable implementation rework?
- Practice: State the boundary, observable outcome and failure behavior before assigning code changes.
- Test: Give two fresh sessions the same feature with and without the spec step. Compare missed requirements and clarification turns.
- Artifact: `skills/spec/SKILL.md`
- Next: Include a change where a longer specification could waste effort.

## Separate approval from handoff

- Source: [Lauren Tan on pstack](https://poteto.fyi/en/articles/the-complete-guide-to-pstack-pt-1/)
- Stage: Implemented
- Reviewed: 2026-12-24
- Revisit: 2027-01-24
- Question: Can a decision move between owners without implying permission to implement it?
- Practice: Carry the rationale and approval boundary in the packet. Confirm the destination independently.
- Test: Run node --test test/workflows.test.mjs and inspect the rejected decision case before considering a host integration.
- Artifact: `workflows/engine.mts`
- Next: Test cancellation while a receiver is offline.

## Convert repeated feedback into a check

- Source: [OpenAI on harness engineering](https://openai.com/index/harness-engineering/)
- Stage: Implemented
- Reviewed: 2026-12-24
- Revisit: 2027-02-24
- Question: Can an installer change silently overwrite a user's work?
- Practice: Exercise a changed file in a disposable checkout and require preservation.
- Test: Run node examples/first-win.mjs and compare the final file with the local edit.
- Artifact: `examples/first-win.mjs`
- Next: Check the same guarantee when two clients share a project.

## Keep parallel tasks independent

- Source: [Anthropic on effective agents](https://www.anthropic.com/research/building-effective-agents)
- Stage: Implemented
- Reviewed: 2026-12-24
- Revisit: 2027-02-24
- Question: When does a parallel investigation save time after integration?
- Practice: Separate independent questions and reserve integration for one owner.
- Test: Compare the parallel route with one investigator on matched tasks. Count duplicate work and integration delays.
- Artifact: `workflows/engine.mts`
- Next: Include a coupled task where splitting is likely to hurt.

## Decide where instructions belong

- Source: [Vercel on instructions and skill discovery](https://vercel.com/blog/agents-md-outperforms-skills-in-our-agent-evals)
- Stage: Documented
- Reviewed: 2026-12-24
- Revisit: 2027-01-07
- Question: Which project facts should stay visible in every session?
- Practice: Compare short standing guidance with on-demand skills on the same client. Avoid generalizing a vendor benchmark.
- Test: Run relevant and unrelated requests in both configurations. Compare missed guidance, excess activation and input tokens.
- Next: Select a frequent convention and a rare procedure for the first pair.

## Verify changes with a failing example

- Source: [Simon Willison on red/green TDD](https://simonwillison.net/guides/agentic-engineering-patterns/red-green-tdd/)
- Stage: Documented
- Reviewed: 2026-12-24
- Revisit: 2027-01-24
- Question: Does the new regression test actually detect the old bug?
- Practice: Observe a specific failure before the fix and a passing result after it.
- Test: Restore only the defective behavior in a disposable fixture. Reject a test that still passes.
- Next: Identify a small deterministic regression for paired trials.

## Challenge a plan before coding

- Source: [Matt Pocock's skills](https://github.com/mattpocock/skills)
- Stage: Documented
- Reviewed: 2026-12-24
- Revisit: 2027-02-24
- Question: How many questions improve a design before they start slowing a decision?
- Practice: Ask only about unresolved choices that change the implementation boundary.
- Test: Compare one decisive question against a longer interview. Score missing constraints and time to decision.
- Next: Include a fully specified task where no interview is needed.

## Inspect failures before expanding a rubric

- Source: [Hamel Husain on evaluating coding agents](https://hamel.dev/blog/posts/evals-faq/how-should-i-evaluate-a-coding-agent.html)
- Stage: Documented
- Reviewed: 2026-12-24
- Revisit: 2027-01-24
- Question: Which failure categories escape existing checks?
- Practice: Group independently reviewed failures by user impact before introducing new metrics.
- Test: Reserve unseen failures and compare how often the revised rubric detects them without rejecting valid work.
- Next: Construct one false positive and one false negative.

## Reduce supervision with evidence

- Source: [Mitchell Hashimoto on adopting AI](https://mitchellh.com/writing/my-ai-adoption-journey)
- Stage: Documented
- Reviewed: 2026-12-24
- Revisit: 2027-02-24
- Question: When can the next step run with less supervision?
- Practice: Start with bounded, reversible work and make the finish condition verifiable.
- Test: Compare corrections, recovery time and missed defects at two supervision levels while preserving approval boundaries.
- Next: Start with a read-only task.

## Review verification habits

- Source: [Boris Cherny's public posts](https://x.com/bcherny)
- Stage: Discovered
- Reviewed: 2026-12-24
- Revisit: 2027-01-07
- Question: Which feedback from running a change should be visible to the agent?
- Next: Find a specific primary example and compare with [Claude Code guidance](https://code.claude.com/docs/en/best-practices).

## Inspect task switching across sessions

- Source: [Theo Browne and the T3 Code project](https://github.com/pingdotgg/t3code)
- Stage: Discovered
- Reviewed: 2026-12-24
- Revisit: 2027-01-07
- Question: Can a returning operator recover the next decision from a short status summary?
- Next: Define a timed resume task and record which facts were missing.

## Bound an experiment by budget

- Source: [Andrej Karpathy's autoresearch](https://github.com/karpathy/autoresearch)
- Stage: Discovered
- Reviewed: 2026-12-24
- Revisit: 2027-01-24
- Question: Which stopping rule avoids spending more on an experiment than the improvement warrants?
- Next: Choose a fixed budget and a held-out acceptance case before testing automation.

## Test an output filter on a passing run

- Source: [RTK documentation](https://www.rtk-ai.app/docs/)
- Stage: Implemented
- Reviewed: 2026-12-24
- Revisit: 2027-01-24
- Question: Does shortening command output keep the facts an agent needs, and leave passing commands passing?
- Practice: Replay a passing and a failing run through the filter. Compare exit code, first failure, location, counts and encoding with the raw output before comparing size.
- Test: Run node --test test/tools.test.mjs. The brief cases require an exact exit code, the real failure ahead of passing lines that mention errors, its location, the totals and a readable UTF-16 log.
- Artifact: `tools/brief.mjs`
- Result: One trial of RTK 1.4.0 on Windows with PowerShell and pnpm kept most exit codes but reported failure for a passing type check and lint, and could not decode a UTF-16 log.
- Limits: One machine and one version, with hooks tested on sample payloads only. Only a [summary of the trial](not-adopted.md#rtk) is published, so this is not reproducible evidence. No effect on cost or task quality was measured.
- Next: Repeat the passing cases on Linux and with npm before drawing a wider conclusion.
