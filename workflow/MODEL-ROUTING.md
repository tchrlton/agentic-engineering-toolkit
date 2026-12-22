# Model routing

Updated 16 December 2026. Use this when choosing a model, assigning an authorized task or reviewing a decision. For everyday work, stay with the selected session.

### How I’d use each model

Choose by the question that remains open. These pairings are practical starting points for solo work. Capabilities, effort labels, tools and usage limits vary by provider and host.

| Work | OpenAI Codex | Claude |
|---|---|---|
| Find facts | GPT-6 Luna for file discovery, extraction, short summaries and routine triage | Haiku 5.5 for bounded searches, classification and concise evidence |
| Build and verify | GPT-6.2 Sol for everyday code, tests, refactors and implementing an established design | Sonnet 5.5 for scoped features, fixes, tool use and verification |
| Inspect visuals | GPT-6.1 Terra for screenshots, layout comparisons and browser or desktop interaction | Sonnet 5.5 for a targeted comparison. Opus 5.6 for complex visual reasoning across screens or tools |
| Solve a difficult problem | GPT-6.3 Astra for architecture, research decisions, art direction, advanced rendering and elusive bugs | Opus 5.6 for complex engineering, design tradeoffs, cross-system diagnosis and visual implementation |
| Sustain a difficult investigation | GPT-6.3 Astra for repeated experiments, competing hypotheses and a tested implementation | Fable 5.2 for demanding multistep research or long investigations, especially when Opus falls short on a defined check |

### Research and graphics decisions

**Research.** “Find the applicable documentation, implementation and constraints” fits Luna or Haiku. “Choose an approach, challenge the assumptions and prove it” fits Astra or Opus. Ask for one baseline, a competing explanation, the smallest experiment that distinguishes them, and evidence that would change the recommendation. Use Fable for a particularly demanding chain of experiments.

**Graphics.** Extending an approved material, layout or animation pattern fits Sol or Sonnet. Comparing matched frames fits Terra or Sonnet. Designing a new shader, diagnosing depth artifacts or deciding why a scene feels flat fits Astra or Opus. Give the owner a reference, a target device and a performance budget. Compare the same camera, lighting and action before and after. Check motion and interaction at actual display size.

### Solo setup

Start with Sol or Sonnet for scoped implementation. For a genuinely uncertain design or graphics overhaul, let Astra or Opus own research, implementation and validation together. Keep the current owner when the next question is small. Use a stronger model when a specific unresolved decision or failed check justifies the extra work.

A role describes the job. It does not launch an agent. Keep one integration owner. Delegate only when authorized and independent work merits a handoff. Give one helper a bounded question and an acceptance check. Use a second only for a separate useful outcome. Reuse the result.

**Effort.** Try low for simple extraction, medium for routine work and high for difficult diagnosis. Consider extra high only when a difficult check still fails and the host supports it. Compare quality, rework, elapsed time and usage per accepted result before changing defaults.

**Installed roles.** The Codex scout uses Luna at low effort, the worker uses Sol at medium, and the visual analyst uses Terra at medium. The specialist and deep investigator both use GPT-6.3 Astra at high effort. The specialist owns a difficult decision or explicitly assigned implementation. The investigator tests competing explanations and returns evidence for the owner. Claude pins Haiku 5.5 for scouting, Sonnet 5.5 for implementation and visual analysis, Opus 5.6 for specialist work and Fable 5.2 for deep investigation. Check the selected host for role support and report missing models before changing providers or versions.

## Named roles

| Codex role | Model and effort | Claude role | Pinned model |
|---|---|---|---|
| `research_scout` | `gpt-6-luna` · low | `research-scout` | `claude-haiku-5-5` |
| `implementation_worker` | `gpt-6.2-sol` · medium | `implementation-worker` | `claude-sonnet-5-5` |
| `visual_analyst` | `gpt-6.1-terra` · medium | `visual-analyst` | `claude-sonnet-5-5` |
| `specialist` | `gpt-6.3-astra` · high | `specialist` | `claude-opus-5-6` |
| `deep_investigator` | `gpt-6.3-astra` · high | `deep-investigator` | `claude-fable-5-2` |

Claude requests low for scouting, medium for implementation and visual review, and high for specialist and deep investigation. The analyst inspects supplied frames. The investigator can run authorized diagnostic checks and leaves project edits to the owner. Model settings do not confer permissions.

## How to record a choice

Keep project details in its handoff. Record only useful comparisons made under similar conditions. Add a reusable finding here when it changes the rule of thumb.

| Task and uncertainty | Model, effort and host | Check and outcome | Rework, time and usage | What to reuse |
|---|---|---|---|---|
| _Example question_ | _Exact selection_ | _Observable pass or gap_ | _Comparable measures only_ | _When to choose it again_ |

## Provider notes

The solo defaults above prioritize scoped implementation. Anthropic’s general selection guide starts many workloads with Opus, while Sonnet is suited to well-defined code changes. Neither provider’s documentation establishes cross-provider equivalence. Check the installed catalog before relying on a version. In T3, use the supported model picker or explicit options for authorized delegation. Native role files may not be loaded.

[OpenAI model selection](https://developers.openai.com/api/docs/guides/model-selection) · [Anthropic model selection](https://platform.claude.com/docs/en/about-claude/models/choosing-a-model) · [Claude Code aliases](https://code.claude.com/docs/en/model-config)

See [context measurements](CONTEXT.md) and [the global index](README.md).
