# From practice to evidence

Start with a problem you can reproduce independently. Public research can suggest a method. Use your own cases, implementation and measurements. Keep client data, credentials, internal policies and agent transcripts out of the repository.

## Practice ledger

| Source | Idea to test | How to test it here |
|---|---|---|
| [Anthropic on agent evaluations](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) | Compare repeated attempts using task-specific checks | Run a fixed suite in fresh processes. Compare accepted attempts and cases passing every trial. |
| [Anthropic on effective agents](https://www.anthropic.com/research/building-effective-agents) | Reserve parallel work for separable questions | Compare the parallel route with one investigator using the same evidence and total effort. |
| [OpenAI on harness engineering](https://openai.com/index/harness-engineering/) | Turn a recurring mistake into a check | Reproduce a missed condition on a synthetic fixture and add it to the grader. |

## Close the loop

1. Record the observed failure without the conversation. Describe the input class, expected outcome and smallest safe reproduction.
2. Keep the original result as a baseline. Run one change against the same cases including a negative control.
3. Use the [evaluation report](../evals/README.md). Investigate regressions before comparing cost. Retest the weakest case in a new session.
4. Propose an original change only when evidence supports it. Include the revision, trial counts, limitations and rollback condition. Share only material you have authority to release.

Sample runs demonstrate mechanics. They establish no advantage for a provider, skill or architecture.

See the [dated source review](sources.md) and [file coverage](coverage.md) for the v0.2.0 audit.
