# Provenance

The current toolkit does not bundle third-party skill collections. Link to external work. Document the problem, design an independent solution and test it on synthetic data. Never import employer code, evaluation cases, private prompts or logs. If ownership is unclear, leave it out.

## Linked playbooks

The [writing skill](skills/writing/SKILL.md) uses original wording and examples. It links to public guidance from Gergely Orosz, Addy Osmani, William Zinsser, Google, and Diátaxis. Those references remain with their authors.

[JavaScript tooling performance](prompts/javascript-performance.md) links to the [VoidZero Performance Playbook](https://perf.voidzero.dev/) (live edition accessed 2026-12-28). The wrapper is original. The upstream prompts remain with their authors and are not bundled or licensed by this project.

The [test-garden skill](skills/test-garden/SKILL.md), the [pull request evidence standard](workflow/VERIFICATION.md#report-evidence-on-a-pull-request) and `docs/verification-audit.md` apply ideas from Ben Holmes's [It's time to fix your agent's verification loop](https://x.com/BHolmesDev/status/2138010573598032078) of 29 December 2026, which credits Matt Pocock's [tdd skill](https://www.aihero.dev/skills-tdd) and Lauren Tan's gardening metaphor. The wording, buckets and checks are original.

## Quoted prompts

[Theo's codebase agent prompts](prompts/goated/theo-codebase-agent-prompts.md) are quoted word for word from [his post on X](https://x.com/theo/status/2136193752117252340) of 24 December 2026. They remain his work and are not covered by this repository's MIT license.

[Everyday diff prompts](prompts/goated/everyday-diff-prompts.md) are transcribed from a screenshot of a note dated 10 September 2026. The author is unknown, so they are not covered by the MIT license either.

## Historical bundles in v0.1.0

The following entries describe the previous release only. Existing installations are untouched. Review local edits before retiring old copies.

| Path | Source | License | Pinned revision | Changes |
|---|---|---|---|---|
| `packs/gamedev/skills/` | [ndragun92/gamedev-craft](https://github.com/ndragun92/gamedev-craft) by Nemanja Dragun | MIT, copied into each skill folder | `81f8576c1e7e24d97fc2ea39621a369d3888f760` | None |
| `skills/adhd/` | [uditakhourii/adhd](https://github.com/uditakhourii/adhd) | MIT, `skills/adhd/LICENSE` | `2323530f91cf9e2a490ba6c77bf6c34fbdb402dc` | `SKILL.md` rewritten as a smaller, explicit-only version. Originals are in `references/` |

`workflow/GUARDRAILS.md`, `workflow/PLAYBOOK.md` and `workflow/RESOURCES.md` contain summaries and links for further reading. External references remain with their respective authors.

The [resources directory](workflow/RESOURCES.md#repositories-and-tools) links to Boris Tane's Cloudflare Patterns. The [example repository](https://github.com/coreplanelabs/cloudflare-patterns/tree/22f2e31513429224c3917653a45f8157ebcb787d) is MIT-licensed. Only the links and an original annotation are included here.

The [source review](research/sources.md) records platform documentation, studies and practitioner influences on the post-v0.2.0 changes. The examples and checks were written for this toolkit.

See [design references](docs/architecture.md) for the hybrid implementation. [tsrs](https://oxc.rs/docs/guide/usage/typechecker), TypeScript and Node declarations are development tools only. No external source or WebAssembly binary is bundled.

The guide edits draw on [Addy Osmani's Clarity](https://github.com/addyosmani/clarity) for starting with the reader's task and [William Zinsser's On Writing Well](https://www.harpercollins.com/products/on-writing-well-30th-anniversary-edition-william-zinsser) for cutting clutter and naming who acts. The wording is original.

The three decision skills and blind review exercise draw on Lauren Tan’s [description of the roles](https://x.com/poteto/status/2137630422595231887) and [project diagrams](https://x.com/poteto/status/2137749795133354178). The prompts, cases and code here are original.

The [correction exercise](docs/corrections.md) also draws on [Vox’s suggested adaptation](https://x.com/Voxyz_ai/status/2137843243492532241). It uses original fixtures and no third-party assets.

[Zero](https://github.com/vercel-labs/zerolang) is an optional external verifier. No binary or source is bundled.
