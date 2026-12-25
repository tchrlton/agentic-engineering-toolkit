# Research backlog

Scheduled researchers read public primary sources and file proposals as issues. Trusted automation tests what it can. The maintainer decides what gets built. The timers live in the maintainer's scheduler, so forks must configure their own. Scheduled agents follow the [agent brief](agent-brief.md).

## Stages

| Stage label | Meaning | Who sets it |
|---|---|---|
| `research:discovered` | Just filed, checks are running | Intake |
| `research:documented` | Baseline passed, no experiment exists yet | Workflow |
| `research:ready-for-review` | An experiment ran and its result is on the issue | Workflow |
| `research:approved`, `research:deferred`, `research:rejected` | A decision | Maintainer only |
| `research:implemented`, `research:validated` | Built, then shown to work | Maintainer only |

Adding a stage label removes the previous one. A stage added by anyone except the owner is undone. To retest a proposal, add `research:discovered` and remove the other stage, or start Research review from Actions while that stage is set.

## File a proposal

Use Node 22+ and an authenticated GitHub CLI in the target checkout. Check the target with `gh repo view`. Run `node research/intake.mjs labels` once to create missing [labels](pilot.json). Create a local JSON candidate using the [test example](../test/research-intake.test.mjs) fields. Use a stable technique key and the source publication or access date. Verify public provenance, accuracy and the target path before marking it public. Keep vulnerabilities, secrets and private context out of every field. Validation cannot establish confidentiality.

1. Run `node research/intake.mjs backlog` for open work and 30-day inactivity flags. Search closed issues for equivalent techniques too.
2. Run `node research/intake.mjs preview candidate.json`. Inspect the exact public text. A matching key, title or source returns the existing issue.
3. Set `RESEARCH_REPO` to the exact owner/repository and run `node research/intake.mjs publish candidate.json`. Use one publisher at a time. The daily check allows three marked proposals per UTC day. Keep the rest for the next review.

## Test a proposal

Add `research/experiments/<technique-key>.mjs` through a normal reviewed change. It exports a question, cases, a `baseline`, a `candidate` and its limits. Copy the shape of [the effort drift experiment](experiments/paired-trial-effort-drift.mjs). Run `node research/experiment.mjs run <technique-key>`.

| Result | Rule |
|---|---|
| Supported | The candidate got every case right and the baseline did not |
| Inconclusive | Both got every case right, so the change adds nothing measurable |
| Rejected | The candidate got a case wrong or changed existing results |

Include cases that should be caught and cases that should be left alone. This runner fits deterministic checks. A claim about live model behavior needs repeated trials with the [evaluation runner](../evals/README.md), so leave it documented until those exist.

## Approve and build

The [workflow](../.github/workflows/research.yml) posts the result and mentions the owner when a decision is needed. GitHub notification settings control delivery. Add `research:approved` to approve. Editing the proposal afterwards cancels the approval.

An implementation session starts with `node research/approval.mjs <issue>` and stops unless it passes. Approval never starts a build by itself. An agent that uses the owner's GitHub login could set the label too, so this gate relies on agents following the brief.

## See everything

- `node research/dashboard.mjs` prints the dashboard. [A workflow](../.github/workflows/dashboard.yml) rewrites one dashboard issue every Monday.
- `node research/project.mjs setup` creates the Project, its fields and views. `node research/project.mjs sync` copies labels and results to it. Run `gh auth refresh -s project` once first. Impact and Effort are yours to fill in, and sync leaves them alone.

## Use it in another repository

Add `research/pilot.json` with that repository's areas, then call the workflow at a pinned commit. The [game toolkit](https://github.com/tchrlton/agentic-gamedev-toolkit/blob/main/.github/workflows/research.yml) is a working example. Run the scripts from this checkout with the other repository as the current folder. They read its settings and file issues there.

Pause the local timers to stop intake. Disable Research review in Actions to stop checks.
