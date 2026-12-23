# Night Crew morning report — `run-dlQEdp`

**Six-hour window:** 6 h 0 min 0.052 s on the monotonic timer; 5 h 59 min 47.836 s by UTC timestamps.  
**Run validation:** Passed for this report (assumed).

24 passes (0 skipped); **9 verified focused kills**; **15 unverified cannot-kill candidates**; 0 pending, 0 blocked, 0 failed.

**Startup mutation score (startup snapshot): 93.67%.** No separate ending full scan was recorded.

## Verified focused kills

Vitest exited `0` in all nine saved receipts. Each focused mutant was killed by the added test identified below.

| Pass | Target | Mutator | Review | Added test ID | Verification |
| ---: | --- | --- | --- | ---: | --- |
| 1 | `src/normalize.ts:43` | `BlockStatement` | Accept | 215 | [Receipt](job-1.verification.json) |
| 3 | `src/cli.ts:92` | `ConditionalExpression` | Accept | 59 | [Receipt](job-3.verification.json) |
| 5 | `src/cli.ts:102` | `EqualityOperator` | Accept | 60 | [Receipt](job-5.verification.json) |
| 16 | `src/triage.ts:126` | `EqualityOperator` | Accept | 105 | [Receipt](job-16.verification.json) |
| 17 | `src/cli.ts:102` | `MethodExpression` | Reject → accept | 61 | [Receipt](job-17.verification.json) |
| 19 | `src/cli.ts:128` | `Regex` | Accept | 62 | [Receipt](job-19.verification.json) |
| 20 | `src/triage.ts:165` | `EqualityOperator` | Accept | 106 | [Receipt](job-20.verification.json) |
| 21 | `src/cli.ts:35` | `StringLiteral` | Accept | 63 | [Receipt](job-21.verification.json) |
| 23 | `src/errors.ts:16` | `StringLiteral` | Accept | 245 | [Receipt](job-23.verification.json) |

## Cannot-kill candidates

Ten candidates were assessed as `possibly-unkillable`; five were marked `gave-up`. None was proven equivalent or counted as a kill. Review accepted the assessment on all 15 passes; pass 6 was rejected once before acceptance. No verification handoff was started for these candidates.

| Pass | Target | Mutator | Assessment |
| ---: | --- | --- | --- |
| 2 | `src/triage.ts:46` | `BlockStatement` | `possibly-unkillable` |
| 4 | `src/dates.ts:80` | `ConditionalExpression` | `possibly-unkillable` |
| 6 | `src/signals.ts:128` | `ConditionalExpression` | `gave-up` |
| 7 | `src/cli.ts:134` | `ConditionalExpression` | `possibly-unkillable` |
| 8 | `src/triage.ts:55` | `ConditionalExpression` | `possibly-unkillable` |
| 9 | `src/cli.ts:156` | `ConditionalExpression` | `gave-up` |
| 10 | `src/triage.ts:123` | `EqualityOperator` | `possibly-unkillable` |
| 11 | `src/cli.ts:158` | `ConditionalExpression` | `gave-up` |
| 12 | `src/triage.ts:126` | `ConditionalExpression` | `possibly-unkillable` |
| 13 | `src/cli.ts:230` | `ConditionalExpression` | `gave-up` |
| 14 | `src/triage.ts:126` | `ConditionalExpression` | `possibly-unkillable` |
| 15 | `src/cli.ts:236` | `ArithmeticOperator` | `gave-up` |
| 18 | `src/triage.ts:165` | `ConditionalExpression` | `possibly-unkillable` |
| 22 | `src/dates.ts:42` | `StringLiteral` | `possibly-unkillable` |
| 24 | `src/dates.ts:43` | `StringLiteral` | `possibly-unkillable` |

## PR automation (saved snapshot)

- PR: [#10](https://github.com/Jerome457/night-shift/pull/10)
- Sonar gate at recorded head `758d7bbae3c1d86ee6ba22a1d4d3ee297315caad`: **pass**, as reported by the successful per-job automation result.
- Automation outcome for that head: `ready-for-human-review`
- Recorded at: `2026-12-23T19:44:30.830Z`
- Published correction revisions: none for that result.

This is a saved result, not a live gate check. Verify the current head before merging.

[Event log](events.jsonl) · [Structured morning report](morning-report.json) · [Evidence-based report with recorded validation](report.md)