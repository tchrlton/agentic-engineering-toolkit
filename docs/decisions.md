# Decisions

| Date | Decision | Reason |
|---|---|---|
| 2026-12-30 | Prefer module names when search scores tie | The word “copying” in the test-garden description matched a request for portfolio copy. A match in the writing skill’s name is stronger evidence than an incidental word in another description. |
| 2026-12-30 | Offer three decision skills separately | An existing contract, an unclear target and an uncertain claim need different evidence. Keep project facts in the receiving repository. |
| 2026-12-29 | Add a test-gardening skill and a Ran, Observed and Not verified evidence standard for pull requests | Agents copy the tests they find, and a pass count gives a reviewer nothing to check. The audit is in `docs/verification-audit.md`. |
| 2026-12-29 | Test the usage gate against every reachable state with node:test and no property-testing dependency | The gate has 12 reachable states, so driving each one directly checks every transition. A library would add a dependency for random search the state space does not need. |
| 2026-12-29 | Keep the usage gate interleaving model out of the suite until the owner decides on the reset race | A hand-written model drifts from the code. Commit it alongside a fix, where it proves the fix. |
| 2026-12-29 | Add an optional writing skill that infers the audience | READMEs, standards, and public copy need different checks. Project context usually establishes the reader and purpose without an intake step. |
| 2026-12-28 | Use tsrs for the standalone type check and keep TypeScript for JavaScript emit | Both checkers covered the same project files and reported the same seeded assignment error. The default tsrs check was over ten times faster in the local trial. |
| 2026-12-28 | Link to VoidZero’s live playbook from a reusable performance prompt | Tool versions and migration prerequisites change. A single upstream copy keeps the prompts and their approval conditions together. |
| 2026-12-27 | List each area in the weekly review's report, with its changed files since the last completed review, and fail the check until every area has a result | The brief asked for a full audit, but the check only covered sources, so a run could skip the audit and still print "Complete". Counting changes lets unchanged areas take one line, which keeps one weekly run finishable. |
| 2026-12-27 | Fold the monthly audit into the weekly review | The toolkits change more in a week than the monthly cadence assumed, and the monthly schedule started a run every Sunday that stopped after the 7th. One weekly run now reviews proposals and audits every area. |
| 2026-12-26 | Grade the referenced artifact and inherited constraint separately in the offline handoff fixture | A receiver can derive the right numbers and still expose a private field. Separate failing mocks show that either mistake affects the score. |
| 2026-12-26 | Add a standing pointer to the evaluation skill in this checkout | [A controlled comparison](https://github.com/tchrlton/agentic-engineering-toolkit/issues/1#issuecomment-8089677783) found that a short pointer improved adherence to project rules. Start with live evaluations here, where mismatched settings or unbudgeted trials can invalidate the comparison or consume quota. |
| 2026-12-26 | Generate each research run's source checklist and check the report with a script | A small model ran two searches, skipped the report and called the run finished. A script can tell that a row is empty, though it cannot prove a page was read. |
| 2026-12-26 | Let scheduled research fast-forward a clean main before it starts | A run stopped without a report because one merge had left the checkout behind. Fast-forwarding cannot discard work, and any other state still blocks publishing. |
| 2026-12-25 | Default to direct execution, moderate effort and compact launch packets with the latest evidence and approvals | A new pass can reuse acceptance criteria without replaying every failure. Hosts retain control of model availability and context. |
| 2026-12-25 | Share two cooperative foreground slots and a manual quota stop independently of build locks | Owners, helpers and trials can compete for the same allowance even when they use different projects. |
| 2026-12-25 | Limit live matrices to ten attempts unless explicitly expanded and checkpoint grades before resuming | Partial matrices violate scoring assumptions. Counting reservations before launch keeps failed work in the budget without estimating provider quota from tokens. |
| 2026-12-25 | Let the process holding the machine slot say who it is, over the port it already holds | Agents wrote their own folder locks to see the owner. A folder outlives a killed job, so those needed a staleness rule. The port is released by the system and cannot disagree with its holder. |
| 2026-12-25 | Keep other people's prompts word for word in `prompts/goated/`, credited and outside the MIT license | The exact wording is what makes them worth saving. This is an exception to linking instead of copying. |
| 2026-12-25 | Run a registered experiment for each proposal and call it supported only when it beats the baseline | Passing baseline checks said nothing about the proposal. Experiments are reviewed code on main, looked up by key, so issue text never runs. |
| 2026-12-25 | Require an owner approval that a later edit cancels before any build | The label alone could be stale or set by someone else. An agent using the owner's login can still set it, so the agent brief forbids that. |
| 2026-12-25 | Keep labels as the source of truth and mirror them to one Project with a local sync | The workflow token cannot write to a user's Project, and storing a personal token in the repository would add risk for a view. |
| 2026-12-25 | Let other repositories call the research workflow at a pinned commit | A second toolkit gets the same gates without a copy that drifts. |
| 2026-12-25 | Extend the existing evaluator with synthetic live cases | Disposable projects reproduce failures under installed rules without publishing session history. Score collected traces alongside independent fixture checks. |
| 2026-12-25 | Run eval trials in parallel on request and preserve input order | Waiting on live sessions can dominate a run. Serial collection remains the default for resource measurements. |
| 2026-12-24 | Separate public research intake, fixture checks and adoption | A source can justify a comparison. Only a maintainer can authorize implementation. The reporting job has issue access and never checks out code. |
| 2026-12-24 | Improve the named `brief.mjs` wrapper and bundle no output filter | A caller can see what ran and open the full log. In one trial a filter reported failure for passing checks. The guide teaches how to test one instead. |
| 2026-12-24 | Keep rejected tools on one dated page with what would change the decision | A popular tool gets suggested again. The reason should be findable without repeating the trial, and should not read as a permanent verdict. |
| 2026-12-24 | Match evidence by file content, with an explicit unknown | A commit ID misses uncommitted edits, and a result should survive committing the same files. Missing data never counts as a match. |
| 2026-12-24 | Count compound commands separately in the command audit and never judge them | Their output has several causes, so calling it waste would be a guess |
| 2026-12-22 | Group folders by where files get installed | You can see what a folder is for, and the installer stays a plain copy |
| 2026-12-22 | Copy files instead of using symlinks, submodules or a package | Projects stay self-contained, and each can adapt its copy |
| 2026-12-22 | `CLAUDE.md` imports `AGENTS.md` | One set of project rules for both clients, with nothing to keep in sync |
| 2026-12-22 | One personal instruction file for both clients | The two versions differed only in model names, which belong in model routing |
| 2026-12-22 | Generate the guide from the Markdown | The earlier guide was patched HTML and had to be updated separately |
| 2026-12-22 | Game skills are an optional pack (superseded 2026-12-23) | The core has to suit any project. Replaced by keeping the toolkit independent from domain packs; the pack was retired in 0.2.0 |
| 2026-12-29 | CI runs on pull requests and main across Node 22, 24 and 26 | The README promises Node 22+; a public repo should prove that on every change. Public Actions minutes are free. Replaces the 2026-12-22 manual-only decision. |
| 2026-12-22 | CI runs only when started by hand (superseded 2026-12-29) | Matches the local-first workflow. `npm test` is the gate |
| 2026-12-22 | Bundle the brief with architect and keep handoff independent | Exploration works without a task service, and existing decisions can be handed off without repeating discovery |
| 2026-12-22 | Generate the interactive field guide and its copyable text together | One offline file keeps the reader, exported Markdown and repository instructions in sync |
| 2026-12-22 | Keep the public guide independent of personal documents | Readers can follow the bundled resource directory without requesting access to a private workspace |
| 2026-12-22 | Include the MIT notice in installed copies and the HTML guide | Both can travel independently of the repository. Third-party notices stay with their skills |
| 2026-12-22 | Publish only the checked guide from main to GitHub Pages | The offline and hosted guides use the same generated HTML |
| 2026-12-23 | Keep the toolkit independent from team automation and domain packs | Portable examples need no private runtime or upstream code |
| 2026-12-23 | Separate installed workflow guidance from executable workflows | Existing home installs retain their paths while the queue runs only on request |
| 2026-12-23 | Score observations separately from collection | Independent graders can compare hosts without importing bot implementations |
| 2026-12-23 | Retain the starter and prompt directories as the template library | Existing install paths continue to work without duplicating files |
| 2026-12-23 | Keep dependency-free Node 22+ and use host-specific code only in optional integrations | File copies, CLI processes and tests need no build step. A rewrite would add distribution work without a demonstrated bottleneck. |
| 2026-12-23 | Use host model defaults and explicit invocation for landing | Account catalogs differ and merge operations need deliberate selection plus actual authority. |
| 2026-12-23 | Scope guardrails to Claude and use the host continuation flag | Avoid writing another client's settings or sharing retry state through temporary files. |
| 2026-12-23 | Compare first, any and all observed trial successes | A retry can hide a first-attempt regression. Validate the rubric before starting adapters. |
| 2026-12-23 | Fail closed on skipped checks and unconfirmed merges | A local receipt covers one revision pair and queue admission does not establish completion. |
| 2026-12-23 | Keep every skill in the offline guide | Missing chapters silently stripped catalog links. Check links and copyable sources at build time. |
| 2026-12-23 | Keep Node entry points, compile typed workflow and packet contracts, and isolate case resampling in optional Rust/Wasm | Avoid mandatory build tools for users. Check generated output and compare performance and numerical parity on the same inputs. |
| 2026-12-24 | Compile the same Rust calculation for a native process and WebAssembly | Users can choose an execution boundary without duplicating the algorithm or making the default installation require Rust |
| 2026-12-24 | Track research by technique in one dated register | The CLI and offline guide share sources and review dates. Validation applies only to the recorded claim and requires a reproducible check and limits. |
| 2026-12-25 | Wake lock waiters when the loopback connection closes | Rebinding still decides ownership. Bounded retries handle older holders and other listeners without a busy loop. |
| 2026-12-25 | Probe a recorded server PID before looking up its command line | A missing process needs no shell or repository lookup. Live or uncertain probes still require the usual worktree check. |
| 2026-12-25 | Reuse one checkout snapshot per recent-run listing | Repeated runs share file hashes and commit differences. A previously clean file in a commit diff needs only a directory check, while previously dirty files still need content comparison. |
| 2026-12-25 | Skip browser startup only for identical, validated RGB or RGBA frames | Checking chunk checksums, bounded inflation and row filters keeps damaged or unfamiliar PNGs on the normal decoder path. |
| 2026-12-25 | Read local transcript records at newline byte boundaries | A small initial read lets unrelated files close early. Decoding each complete record preserves Unicode separators inside strings and keeps JSON validation. |
| 2026-12-25 | Index guide chapters on first search | Reusing normalized text and heading links avoids repeated DOM scans and keeps indexing off the startup path. Refresh affected chapters after route selection or path label changes. |
| 2026-12-26 | Flag mismatched requested effort without failing the run | Two trials can share a model and differ in effort. A separate field keeps existing scores valid, and unrecorded effort stays unknown instead of being guessed. |
| 2026-12-28 | Budget the offline handoff in characters and grade the retained instruction separately | The same receiver can follow a later automated request and still compute the right value. A fixed limit keeps this failure reproducible without a model tokenizer. |
| 2026-12-29 | Give tables the full reading pane and keep prose at 72ch | Normal word wrapping reserves space for labels. Wide tables can scroll locally until rows stack on small screens. |
| 2026-12-29 | Generate a Markdown index alongside the offline guide | Agents can fetch one source from main without running JavaScript. Both outputs use the same chapter order and prompt files. |
| 2026-12-29 | Show the guide sidebar at 960px and stack table rows at 760px or below | Compact navigation gives intermediate widths room for full tables. At 960px the sidebar leaves 660px for the reading pane. |
| 2026-12-29 | Add `toolkit find` to suggest modules from a described task, and document one skill with several backends | Matching words and small synonym groups in names, summaries and skill descriptions needs no dependencies or network. It covers common phrasings but is not semantic search. Add a word to `SENSES` when a reasonable phrasing misses. |
| 2026-12-30 | Allow suites to report routing separately | A baseline without a skill can make the right decision. Require routing by default for existing skill tests and keep action restrictions in both modes. |
| 2026-12-30 | Check receipts against an independent plan | Successful exits can hide zero work. Missing jobs disappear if the report itself defines the scope. |
| 2026-12-30 | Keep the decision skills optional and run the correction examples in tests | The [pilot](corrections.md#decide-what-to-keep) showed no decision gain from availability alone. A stale receipt gives the test a concrete failure to catch. |

## Bounded resampling module

Use one fixed 64 KiB page for the allocation-free WebAssembly draw so the optional core verification needs no memory exception. Keep Zero outside the installer and default test path.
