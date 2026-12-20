# 2 verified focused kills; 10 items to review

_Code-generated fallback; no validated AI commentary._

**run-eJVxwG** · 6h 0m 1s · 19 Dec 2026, 20:09:44 IST → 20 Dec 2026, 02:09:45 IST

- **Shift validity:** verified continuous six-hour shift. Active job time: 0h 7m 3s across 12 jobs with saved boundaries (elapsed time, not CPU time).
- **Continuity:** 357 heartbeats; largest gap 60.6s; 0 gaps over 120s or with clock reversal.
- **Requests:** 70 limit; 28 turn slots allocated, 28 request reservations, 28 recorded dispatches.
- **Passes:** 12 started, 12 closed; 2 tests kept (2 accepted), 2 verified kills, 0 survived, 0 inconclusive. 0 failed, 0 rejected (2 rejected decisions), 0 turn limits, 10 cannot-kill candidates, 0 skipped (0 budget, 0 overlap, 0 queue empty), 0 stopped mid-job for budget.
- **STARTUP mutation score:** 93.67% (783 killed, 47 survived, 6 no coverage, 1 timed out; 0 errors, 0 ignored) · [receipt.json](baseline/receipt.json). No verified end-of-shift full scan.

## Failures and evidence gaps

- No failed attempts or missing job evidence found.

## Cannot-kill candidates (not proven equivalent)

- **Unclear (10):** No supported conclusive assessment; see saved reasons. [job-1.json](job-1.json), [job-2.json](job-2.json), [job-3.json](job-3.json), [job-4.json](job-4.json), [job-5.json](job-5.json), [job-6.json](job-6.json), [job-7.json](job-7.json), [job-8.json](job-8.json), [job-9.json](job-9.json), [job-12.json](job-12.json).

## Best catch

- ` src/normalize.ts:43:38 `: ` {     throw new TriageError('INVALID_DATE', 'createdAt must be an ISO-8601 date or date-time string.');   } ` → ` {} ` (BlockStatement).
- New test: ` night-crew: rejects an array createdAt even when its only element is an ISO date ` at ` tests/normalize.test.ts:144 `; Stryker attributes the kill to it ([focused verification](job-11-stryker-YivbXq/verification.json)).

## Human actions

1. Review the retained tests and their focused verification receipts before merging.
- Review the candidate checkpoints before confirming equivalence or clearing a queue exclusion.

Details: [event log](events.jsonl) · [structured morning report](morning-report.json).
