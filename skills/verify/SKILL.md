---
name: verify
description: Check a change by running this project the way a user would. Use before committing a change to behavior.
---

# Verify a change

Check that the steps below are filled in and safe for this checkout. If incomplete, use verified project commands or report the missing setup. Preserve the original acceptance check.

1. Install and start: `<fill: exact commands, from a fresh clone, without a screen>`.
2. Get test data in: <fill: disposable profile or fixture>. Never use real user data or secrets.
3. Go through the part that changed, then try one thing that should fail. Confirm the rejected action left state unchanged.
4. Show the output, or one screenshot or contact sheet.
5. Pick the smallest check that can catch a likely mistake. Broaden for data risk or cross-cutting changes.

Report what you ran, the result, the revision and what stays untested.
