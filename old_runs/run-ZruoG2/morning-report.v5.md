# 6 verified focused kills; 14 items to review

_Code-generated fallback; no validated AI commentary._

**run-ZruoG2** · 6h 0m 0s · 20 Dec 2026, 12:04:15 IST → 20 Dec 2026, 18:04:15 IST

- **Shift validity:** verified continuous six-hour shift. Active job time: 0h 25m 16s across 20 jobs with saved boundaries (elapsed time, not CPU time).
- **Continuity:** 358 heartbeats; largest gap 61.0s; 0 gaps over 120s or with clock reversal.
- **Requests:** 70 limit; 62 turn slots allocated, 63 request reservations, 63 recorded dispatches.
- **Passes:** 24 passes (24 closed), 6 Stryker-confirmed kills, 13 unresolved candidates, 0 execution failures.
- **Queue detail:** 6 tests kept (6 accepted), 4 skipped (0 budget, 0 overlap, 4 queue empty), 1 turn limits.
- **Review decisions:** 12 individual rejections; this counts decisions, not final job outcomes.
- **STARTUP mutation score:** 93.67% (783 killed, 47 survived, 6 no coverage, 1 timed out; 0 errors, 0 ignored) · [receipt.json](baseline/receipt.json). No verified end-of-shift full scan.

## Verified kills

- Job 11: `src/triage.ts:126` · `EqualityOperator` · `night-crew: keeps the first label when priority floors have equal rank` · [verification.json](job-11-stryker-xxyfGN/verification.json)
- Job 15: `src/triage.ts:165` · `EqualityOperator` · `night-crew: does not apply a priority floor equal to the current band` · [verification.json](job-15-stryker-X6BcQJ/verification.json)
- Job 16: `src/signals.ts:109` · `StringLiteral` · `night-crew: recognizes security-incident as a security label` · [verification.json](job-16-stryker-qX3idf/verification.json)
- Job 17: `src/triage.ts:53` · `StringLiteral` · `night-crew: reports the full validation message for a non-Date reference time` · [verification.json](job-17-stryker-vbN7hv/verification.json)
- Job 18: `src/signals.ts:111` · `StringLiteral` · `night-crew: recognizes cve as a security label` · [verification.json](job-18-stryker-x2Od0h/verification.json)
- Job 19: `src/triage.ts:58` · `StringLiteral` · `night-crew: reports the full validation message for invalid staleDays` · [verification.json](job-19-stryker-xavmYu/verification.json)

**Review outcomes:** 7 possibly unkillable (unconfirmed), 6 gave up, 0 unclear; 1 turn-limit outcome.

## Turn limit

- Job 5 `src/triage.ts:123`: The reviewer rejected all five designer submissions (4 test proposals and 1 cannot-kill explanations). Fifth reviewer’s saved reason: ``The existing 'priority label floors' p0 case already uses the same quiet issue and asserts these exact reasons, so it already kills `rule.weight >= 0`; this proposal duplicates coverage.`` · [job-5.json](job-5.json)

## Cannot-kill candidates (not proven equivalent)

### `src/triage.ts` — `BlockStatement` (1)

- `46:13` · **Possibly unkillable (unconfirmed)** — Reviewer: ``Specific and accurate: the empty catch leaves `reference` undefined, so the following validation throws the same TriageError code and message through the allowed exports; no meaningful restricted observation is apparent.`` · [job-1.json](job-1.json)

### `src/signals.ts` — `ConditionalExpression` (1)

- `128:10` · **Gave up** — Reviewer: ``The sole change is an own `floor: undefined` property; strict equality or key-presence checks could detect it, but the explanation specifically establishes that the restricted assertion format cannot express those checks.`` · [job-2.json](job-2.json)

### `src/triage.ts` — `ConditionalExpression` (4)

- `55:7` · **Possibly unkillable (unconfirmed)** — Reviewer: ``Specific and sound: `Number.isFinite` rejects every non-number without coercion, so the removed `typeof` check is redundant and no allowed-symbol test is apparent. This is a human-review candidate, not proof of equivalence.`` · [job-3.json](job-3.json)
- `126:9` · **Possibly unkillable (unconfirmed)** — Reviewer: `The explanation specifically traces both floor states and the unobservable floorLabel change, with no apparent allowed-symbol test exposing a result or error difference; this warrants human review, not an equivalence claim.` · [job-7.json](job-7.json)
- `126:38` · **Possibly unkillable (unconfirmed)** — Reviewer: `Specific reasoning supports human review: priorityRank(undefined) is -1, while every reachable floor ranks higher, so the mutant chooses the same initial floor and later comparisons are unchanged.` · [job-9.json](job-9.json)
- `165:7` · **Possibly unkillable (unconfirmed)** — Reviewer: `The explanation traces both floor states: an absent floor makes the mutated comparison false via rank -1, while a present floor is unchanged. No allowed entry point exposes another state; this warrants human review, not an equivalence proof.` · [job-13.json](job-13.json)

### `src/signals.ts` — `StringLiteral` (6)

- `49:14` · **Gave up** — Reviewer: `Candidate for human review only: the explanation gives a distinguishing expression and no permitted literal-argument call reads TEXT_SIGNALS ids; this is a test-format limitation, not evidence of equivalence.` · [job-4.json](job-4.json)
- `50:14` · **Gave up** — Reviewer: `The explanation pinpoints the data-loss id mutation and notes that no allowed callable observes it; the blocker is the call/construct-only format, making this a human-review candidate, not proof of equivalence.` · [job-6.json](job-6.json)
- `56:14` · **Possibly unkillable (unconfirmed)** — Reviewer: `The explanation specifically identifies the emptied crash id and correctly notes that no allowed callable exposes it; call/construct-only tests cannot inspect TEXT_SIGNALS, so this is suitable for human review.` · [job-8.json](job-8.json)
- `57:14` · **Gave up** — Reviewer: ``Specific to the emptied `blocking` id: no callable export reads it, and the stated call/construct restriction prevents direct inspection of `TEXT_SIGNALS`. This is a format-limited human-review candidate, not proof of equivalence.`` · [job-10.json](job-10.json)
- `69:14` · **Gave up** — Reviewer: `Specific to the urgency id mutation: no allowed callable exposes that id, and the invocation-only schema prevents direct inspection. This is a format limitation, not proof of equivalence.` · [job-12.json](job-12.json)
- `76:14` · **Gave up** — Reviewer: `The explanation pinpoints the production signal’s id and notes that no allowed callable exposes ids; direct array assertions are excluded by the stated format. This is a format-limited review candidate, not proof of equivalence.` · [job-14.json](job-14.json)

### `src/triage.ts` — `StringLiteral` (1)

- `117:20` · **Possibly unkillable (unconfirmed)** — Reviewer: `Specific to floorLabel: every assignment of floor also overwrites floorLabel, and its only read requires floor to be defined, so the initializer is unobservable; accepted only as a human-review candidate.` · [job-20.json](job-20.json)


## Best catch

Job 11's new test gives `src/triage.ts:126:61` two equal-ranked priority floors, with `p0` before `sev0`, and checks that the explanation credits the first label. The `EqualityOperator` mutant changed `>` to `>=`, letting the later label replace the first in that tie. [verification.json](job-11-stryker-xxyfGN/verification.json) attributes the kill to this test.

## Human actions

1. Review all 14 items above. Decide which need a human-written test, a broader test harness, or further equivalence investigation; check failed passes before retrying.
2. Review the 6 retained tests and their focused verification receipts.

Details: [event log](events.jsonl) · [structured morning report](morning-report.json).
