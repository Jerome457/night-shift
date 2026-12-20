# 6 verified focused kills; 14 items to review

_Code-verified report with validated AI commentary._

**run-ZruoG2** · 6h 0m 0s · 20 Dec 2026, 12:04:15 IST → 20 Dec 2026, 18:04:15 IST

- **Shift validity:** verified continuous six-hour shift. Active job time: 0h 25m 16s across 20 jobs with saved boundaries (elapsed time, not CPU time).
- **Continuity:** 358 heartbeats; largest gap 61.0s; 0 gaps over 120s or with clock reversal.
- **Requests:** 70 limit; 62 turn slots allocated, 63 request reservations, 63 recorded dispatches.
- **Passes:** 24 passes (24 closed), 6 Stryker-confirmed kills, 13 unresolved candidates, 0 execution failures.
- **Queue detail:** 6 tests kept (6 accepted), 4 skipped (0 budget, 0 overlap, 4 queue empty), 1 turn limits.
- **Review decisions:** 12 individual rejections; this counts decisions, not final job outcomes.
- **STARTUP mutation score:** 93.67% (783 killed, 47 survived, 6 no coverage, 1 timed out; 0 errors, 0 ignored) · [receipt.json](baseline/receipt.json). No verified end-of-shift full scan.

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

At `src/triage.ts:126:61`, the new test `night-crew: keeps the first label when priority floors have equal rank` in `tests/triage.test.ts:635` caught a `EqualityOperator` mutation. Stryker attributes the kill to that test: [verification.json](job-11-stryker-xxyfGN/verification.json).

## Crew note (AI-assisted, checked against saved facts)

- A focused check tied this test to the mutation. [fact: best]
- Review the unresolved items before treating them as closed. [fact: review]

— Night Crew


## Human actions

1. Review the 13 unresolved candidates and decide which need a human-written test, a broader test harness, or further equivalence investigation.
2. Review the retained tests and their focused verification receipts.

Details: [event log](events.jsonl) · [structured morning report](morning-report.json).
