# Agentic Engineering Toolkit

A runtime-dependency-free Node 22+ repo of guides, roles, skills and scripts that get copied into other places. `README.md` has the folder map and `toolkit.json` has the install destinations.

## Commands

- Check everything: `npm test`
- One area: `node --test test/installer.test.mjs`
- Rebuild the guide after changing any Markdown it includes: `npm run guide`

Edit the typed sources and rebuild their outputs as described in [language boundaries](docs/architecture.md).

## Rules

- Before designing or running a live agent comparison, follow the [evaluation skill](skills/eval/SKILL.md).
- Each piece of guidance lives in one file. Link to it instead of copying it, because copies drift.
- Nothing project-specific: no product names, private paths, session IDs or transcripts. This gets installed everywhere.
- Files under `workflow/` may link only to each other and to the web, because they are installed without the rest of the repo.
- Scripts in `tools/` import only Node built-ins and each other, for the same reason.
- The installer never overwrites a changed file without a backup, and never overwrites a `seed` file. Seeds are files the user is meant to edit.
- Write original implementations. Link to outside work and record provenance in [THIRD-PARTY.md](THIRD-PARTY.md).
- Don't install into the real home folder to test. Use a temporary folder, as the tests do.
- Conventional Commits with a scope: `feat(tools): add a port helper`.

Record decisions in `docs/decisions.md`, with the reason.

The [decision skills](skills/README.md#try-the-decision-skills) are optional. For a recurring correction, [turn it into a runnable example](docs/corrections.md#decide-what-to-keep) and cover the failure in the relevant test.

For an installer change, preserve edited seeds before optimizing throughput. Exercise a repeat install in a temporary target with `node --test test/installer.test.mjs`.
