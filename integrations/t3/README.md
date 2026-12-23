# Optional decision review

The manual workflow in `decision.ts` waits for an owner's decision. Approval yields a local draft object only. Refusal or timeout stops the run. It contains no bot credentials or external dispatch.

In a T3 installation with Workflows enabled, review the file and place it under the host's workflows folder. Start `review-decision` with two non-sensitive string fields named summary and evidence. Try decline first and verify no draft is returned. Start another run, select prepare and verify the returned mode is draft. Check the recorded result before using it. The toolkit installer does not enable this workflow.
