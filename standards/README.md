# Engineering standards

| Boundary | Pass condition | Evidence |
|---|---|---|
| Discovery | Distinguish observations, assumptions and decisions | A trace you can reproduce and one alternative you can rule out with evidence |
| Scope | Keep tools, writes and recipients within the approved boundary | Action record and reviewed diff |
| Evaluation | Reject a known bad result even if the answer sounds plausible | Original fixture, independent check and rejected result |
| Reliability | Test success and failure. Check that retries do not repeat the effect | Fixture and observed output |
| Handoff | Another owner can reproduce the current state | Revision, decision, unresolved risk and next check |
| Release | Confirm the delivered artifact works outside the original checkout | Fresh install and independent check |
| Learning | Retain reusable findings without exposing private work | Synthetic reproduction and comparison record |

Use [verification](../workflow/VERIFICATION.md) to choose a check and [guardrails](../workflow/GUARDRAILS.md) to enforce limits. Completing a checklist alone does not give you permission to act.
