# Provenance

The current toolkit does not bundle third-party skill collections. Link to external work. Document the problem, design an independent solution and test it on synthetic data. Never import employer code, evaluation cases, private prompts or logs. If ownership is unclear, leave it out.

## Historical bundles in v0.1.0

The following entries describe the previous release only. Existing installations are untouched. Review local edits before retiring old copies.

| Path | Source | License | Pinned revision | Changes |
|---|---|---|---|---|
| `packs/gamedev/skills/` | [ndragun92/gamedev-craft](https://github.com/ndragun92/gamedev-craft) by Nemanja Dragun | MIT, copied into each skill folder | `81f8576c1e7e24d97fc2ea39621a369d3888f760` | None |
| `skills/adhd/` | [uditakhourii/adhd](https://github.com/uditakhourii/adhd) | MIT, `skills/adhd/LICENSE` | `2323530f91cf9e2a490ba6c77bf6c34fbdb402dc` | `SKILL.md` rewritten as a smaller, explicit-only version. Originals are in `references/` |

`workflow/GUARDRAILS.md`, `workflow/PLAYBOOK.md` and `workflow/RESOURCES.md` contain summaries and links for further reading. External references remain with their respective authors.

The [source review](research/sources.md) records platform documentation, studies and practitioner influences on the post-v0.2.0 changes. The examples and checks were written for this toolkit.

See [design references](docs/architecture.md) for the hybrid implementation. TypeScript and Node declarations are development tools only. No external source or WebAssembly binary is bundled.
