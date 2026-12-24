# Engineering standards

| Boundary | Pass condition | Evidence |
|---|---|---|
| Discovery | Distinguish observations, assumptions and decisions | A reproducible trace and one falsifiable alternative |
| Scope | Keep tools, writes and recipients within the approved boundary | Action record and reviewed diff |
| Evaluation | A known bad result fails even when the answer sounds plausible | Original fixture, independent check and rejected result |
| Reliability | Exercise success, failure and retry without duplicate effects | Fixture and observed output |
| Handoff | Another owner can reproduce the current state | Revision, decision, unresolved risk and next check |
| Release | Confirm the delivered artifact works outside the original checkout | Fresh install and independent check |
| Learning | Retain reusable findings without exposing private work | Synthetic reproduction and comparison record |

Use [verification](../workflow/VERIFICATION.md) to select a check and [guardrails](../workflow/GUARDRAILS.md) for enforceable controls. A checklist alone cannot establish authorization.
