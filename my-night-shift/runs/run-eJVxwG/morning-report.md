# 2 verified focused kills; 0 issues to review

**run-eJVxwG** · 6h 0m 1s · 2026-12-19 14:39:44.830 UTC → 2026-12-19 20:39:45.695 UTC

- **Continuity:** 357 heartbeats; largest gap 60.6s; 0 gaps over 120s or with clock reversal.
- **Requests:** 70 limit; 28 turn slots allocated, 28 request reservations, 28 recorded dispatches.
- **Passes:** 12 started, 12 closed; 2 tests kept (2 accepted), 2 verified kills, 0 survived, 0 inconclusive. 0 failed, 0 rejected (2 rejected decisions), 0 turn limits, 10 cannot-kill candidates, 0 skipped (0 budget), 0 stopped mid-job for budget.
- **Startup mutation score:** 93.67% (783 killed, 47 survived, 6 no coverage, 1 timed out; 0 errors, 0 ignored) · [receipt.json](baseline/receipt.json). No verified end-of-shift full scan.

## Failures and evidence gaps

- No failed attempts or missing job evidence found.

## Best catch

- ` src/errors.ts:16:17 `: ` 'TriageError' ` → ` "" ` (StringLiteral).
- New test: ` night-crew: sets the error name to TriageError ` at ` tests/dates.test.ts:177 `; Stryker attributes the kill to it ([focused verification](job-10-stryker-CvFNbD/verification.json)).

## Human actions

1. Review the retained tests and their focused verification receipts before merging.

Details: [event log](events.jsonl) · [structured morning report](morning-report.json).
