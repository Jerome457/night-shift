# 5 verified focused kills; 2 issues to review

**run-1GU8aW** · 6h 0m 0s · 2026-12-18 15:32:09.195 UTC → 2026-12-18 21:32:09.588 UTC

- **Continuity:** 357 heartbeats; largest gap 60.6s; 0 gaps over 120s or with clock reversal.
- **Requests:** limit not logged; 24 turn slots allocated, 22 request reservations, actual dispatch count not separately logged.
- **Passes:** 12 started, 12 closed; 5 tests kept (5 accepted), 5 verified kills, 0 survived, 0 inconclusive. 2 failed, 2 rejected (5 rejected decisions), 0 turn limits, 0 cannot-kill candidates, 3 skipped (3 budget), 1 stopped mid-job for budget.
- **Startup mutation score:** 93.91% (785 killed, 45 survived, 6 no coverage, 1 timed out; 0 errors, 0 ignored) · [receipt.json](baseline/receipt.json). No verified end-of-shift full scan.

## Failures and evidence gaps

- Pass 7 ` src/cli.ts:156 `, 2026-12-18 18:42:10.232 UTC: ` writer failed ` — ` app-abort (deadline-aborted; HTTP 200) ` after 0h 10m 0s. Saved: [job-7.json](job-7.json): ` failed `. Action: review before retrying the target.
- Pass 8 ` src/cli.ts:158 `, 2026-12-18 19:11:20.101 UTC: ` writer failed ` — ` schema mismatch ` after 0h 4m 7s. Saved: [job-8.json](job-8.json): ` failed `. Action: review before retrying the target.

## Best catch

- ` src/cli.ts:92:13 `: ` value !== 'text' ` → ` true ` (ConditionalExpression).
- New test: ` night-crew: accepts an explicit text format ` at ` tests/cli.test.ts:422 `; Stryker attributes the kill to it ([focused verification](job-1-stryker-tYEfRh/verification.json)).

## Human actions

1. Review the failed or inconclusive passes above before retrying their targets.
2. Review the retained tests and their focused verification receipts before merging.

Details: [event log](events.jsonl) · [structured morning report](morning-report.json).
