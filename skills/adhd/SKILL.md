---
name: adhd
description: Explore one problem within fixed constraints using two isolated perspectives, then recommend an approach.
disable-model-invocation: true
---

# ADHD: bounded exploration

MIT adaptation of [uditakhourii/adhd](https://github.com/uditakhourii/adhd), revision `2323530f91cf9e2a490ba6c77bf6c34fbdb402dc`. This entrypoint replaces the upstream operating defaults. Preserved upstream files under `references/` are historical source material, not active instructions.

## Bound the exploration

When invoked, state the question, fixed constraints and planned scope briefly, then proceed without another confirmation. Default: two isolated perspectives, three ideas each, one round. No recursive agents, auto-retries or extra model calls to score/cluster/deepen. The parent evaluates the six ideas and develops the strongest one. This is a smaller adaptation, not the upstream full ten-call method.

Keep the current model/provider unless the user specifies another. Follow the host's delegation rules and available slots. Use its supported agent tool rather than a shell-launched SDK, CLI or top-level thread. Give each branch only the question, fixed constraints, relevant facts and its frame; request no repository writes and no tools, and ask for only its three ideas, a sentence or two each. Do not pass branch output to another branch during divergence.

Choose two useful perspectives such as user clarity versus runtime cost, or implementation simplicity versus failure recovery. Keep a simple conventional baseline as a candidate. Novelty is optional; do not ban obvious correct answers. Require candidates to preserve the project's stack, data compatibility, accessibility and performance budgets, plus any constraint in its project guide, unless the user explicitly changes one.

If isolated agents are unavailable, give a concise direct comparison and disclose that branch isolation was unavailable. Do not claim a simulated single-context exercise is isolated. If a branch fails, evaluate the available evidence, identify the gap and stop; do not silently fan out replacements.

## Converge and stop

Compare candidates against the baseline for fit, implementation cost, evidence and failure modes. Treat scores as judgments, not measured facts; reject constraint violations before weighing novelty. Prefer the simple baseline when it meets the goal best. Investigate a concrete factual uncertainty only when it changes the choice.

Return a recommendation, up to three viable alternatives, the main trap and one concrete next step. Do not dump every branch transcript or invent confidence numbers. Stop after this round; a larger or repeated run needs an explicit request for that scope. Exploration does not authorize implementation or publishing.

No runtime dependencies, external SDK calls or telemetry are part of this skill.
