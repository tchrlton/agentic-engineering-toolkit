# Research backlog

A scheduled researcher reads public primary sources daily. Monday's review revisits due evidence, stale issues and the most useful next comparisons. The first successful scan each month also audits coverage across the toolkit. These timers live in the maintainer's scheduler. Forks must configure their own.

## Run the intake

Use Node 22+ and an authenticated GitHub CLI in the target checkout. Check the target with `gh repo view`. Run `node research/intake.mjs labels` once to create missing [labels](pilot.json). Create a local JSON candidate using the [test example](../test/research-intake.test.mjs) fields. Use a stable technique key and the source publication or access date. Verify public provenance, accuracy and the target path before marking it public. Keep vulnerabilities, secrets and private context out of every field. Validation cannot establish confidentiality.

1. Run `node research/intake.mjs backlog` for open work and 30-day inactivity flags. Search closed issues for equivalent techniques too.
2. Run `node research/intake.mjs preview candidate.json`. Inspect the exact public text. A matching key, title or source returns the existing issue.
3. Set `RESEARCH_REPO` to the exact owner/repository and run `node research/intake.mjs publish candidate.json`. Use one publisher at a time. The daily check allows three marked proposals per UTC day. Keep the rest for the next review.

## Review

Filter Issues with `is:issue is:open label:research:ready-for-review` or `is:issue is:open label:priority:high`. Keep one research stage per issue. Use area and priority labels to narrow the queue.

The [workflow](../.github/workflows/research.yml) accepts owner-labeled, owner-authored discoveries. It runs fixed tests, synthetic evaluations and examples with read-only repository access. A separate job posts a receipt and mentions the owner on high priority or failed checks. GitHub notification settings control delivery. Failed checks leave the discovery open for a manual retry from Actions on the default branch. Check Actions directly if reporting fails.

Ready for review means the existing baseline passed. Evaluate the proposed change separately using the [research method](README.md). Record evidence and a maintainer decision before adoption. No label launches implementation. Pause the local timers to stop intake and disable Research review in Actions to stop checks.
