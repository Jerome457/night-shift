# 2 verified focused kills; 10 items to review

_Code-generated fallback; no validated AI commentary._

**run-eJVxwG** · 6h 0m 1s · 19 Dec 2026, 20:09:44 IST → 20 Dec 2026, 02:09:45 IST

- **Shift validity:** verified continuous six-hour shift. Active job time: 0h 7m 3s across 12 jobs with saved boundaries (elapsed time, not CPU time).
- **Continuity:** 357 heartbeats; largest gap 60.6s; 0 gaps over 120s or with clock reversal.
- **Requests:** 70 limit; 28 turn slots allocated, 28 request reservations, 28 recorded dispatches.
- **Passes:** 12 passes (12 closed), 2 Stryker-confirmed kills, 10 unresolved candidates, 0 execution failures.
- **Queue detail:** 2 tests kept (2 accepted), 0 skipped (0 budget, 0 overlap, 0 queue empty).
- **Review decisions:** 2 individual rejections; this counts decisions, not final job outcomes.
- **STARTUP mutation score:** 93.67% (783 killed, 47 survived, 6 no coverage, 1 timed out; 0 errors, 0 ignored) · [receipt.json](baseline/receipt.json). No verified end-of-shift full scan.

## Evidence gaps

- 10 cannot-kill candidates have no structured assessment category or reason recorded in the legacy checkpoints.

## Cannot-kill candidates (not proven equivalent)

### `src/dates.ts` — `StringLiteral` (8)

- `42:16` · **Unclear** — No assessment recorded (legacy run) · [job-1.json](job-1.json)
- `43:18` · **Unclear** — No assessment recorded (legacy run) · [job-2.json](job-2.json)
- `44:18` · **Unclear** — No assessment recorded (legacy run) · [job-3.json](job-3.json)
- `46:12` · **Unclear** — No assessment recorded (legacy run) · [job-4.json](job-4.json)
- `47:12` · **Unclear** — No assessment recorded (legacy run) · [job-5.json](job-5.json)
- `48:22` · **Unclear** — No assessment recorded (legacy run) · [job-6.json](job-6.json)
- `49:24` · **Unclear** — No assessment recorded (legacy run) · [job-7.json](job-7.json)
- `80:29` · **Unclear** — No assessment recorded (legacy run) · [job-9.json](job-9.json)

### `src/dates.ts` — `ConditionalExpression` (1)

- `80:20` · **Unclear** — No assessment recorded (legacy run) · [job-8.json](job-8.json)

### `src/normalize.ts` — `StringLiteral` (1)

- `44:43` · **Unclear** — No assessment recorded (legacy run) · [job-12.json](job-12.json)


## Best catch

Removing the validation block at `src/normalize.ts:43:38` lets a non-string `createdAt` reach date parsing instead of being rejected by the type check. Job 11's new test passes a one-element array containing an ISO date and checks for the original validation error. Stryker attributes the kill to that test: [verification.json](job-11-stryker-YivbXq/verification.json).

## Human actions

1. Review the 10 unresolved candidates and decide which need a human-written test, a broader test harness, or further equivalence investigation.
2. Review the retained tests and their focused verification receipts.

Details: [event log](events.jsonl) · [structured morning report](morning-report.json).
