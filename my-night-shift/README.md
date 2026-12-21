# Test Gap Night Crew: operating manual

[Submission overview](../README.md) · [Issue-triage target](../app/README.md) · [Archived six-hour report](../old_runs/run-ZruoG2/morning-report.v5.md)

## Who does what

- The **Omega designer** proposes a restricted test case for one mutant, or explains why it could not construct a distinguishing test.
- The **Omega reviewer** evaluates the proposal against the original behavior, the mutation, and existing coverage. It accepts or rejects with a reason. If it accepts a cannot-kill explanation, it records a category for human review.
- The **Omega report writer**, when a request slot is available, selects short, validated annotations from code-verified facts. It cannot set counts or verdicts, write files, or add links. Without valid commentary, the runner generates the report itself.
- The **Node runner** ([`quickstart.ts`](quickstart.ts)) schedules jobs, accounts for model requests, validates responses, writes checkpoints, applies permitted test additions, and runs Vitest and Stryker locally. The queue supplies its task instructions at runtime using the [designer](omega.agent.json) and [reviewer](omega.test-reviewer.agent.json) specs. The agents do not run shell commands or edit files.

## Setup

Use Node.js 24 LTS. The examples use Windows Command Prompt syntax. On macOS or Linux, use `npm` instead of `npm.cmd` and `cd ../my-night-shift` instead of `cd ..\my-night-shift`.

Install dependencies in both projects from the repository root:

```bat
cd app
npm.cmd ci
cd ..\my-night-shift
npm.cmd ci
npm.cmd run typecheck
```

Run the crew commands below from `my-night-shift/`, relative to the repository root. The no-model checks and rehearsal below do not require `.env`. For live operation, use [`.env.example`](.env.example) as a template for a private, ignored `.env` in this directory. Configure `NIGHT_CREW_MODEL`, `NIGHT_CREW_MODEL_BASE_URL`, and `OMEGA_MODEL_API_KEY` if the provider requires authentication. Set `MODEL_CALLS` to override the run's model request budget, and set `DISCORD_WEBHOOK_URL` only if delivery is intended. Keep credentials and webhook details out of Git, screenshots, and pasted logs.

## No-model checks and rehearsal

```bat
npm.cmd start -- --check-shift-policies
npm.cmd start -- --check-cooperative-shift
npm.cmd start -- --check-bounded-verification
npm.cmd start -- --check-queue-revision
npm.cmd start -- --check-mutation-evidence
npm.cmd start -- --shift-rehearsal
```

These commands exercise scheduling, recovery fixtures, mutation evidence validation, and a 30-second rehearsal. They do not start live agents, Stryker, or Discord delivery. If a local baseline is missing, rehearsal passes may be skipped; that is not a mutation scan result.

The separate `--check-morning-report` and `--check-discord-delivery` checks require historical fixtures in the active `runs/` directory, so neither is a clean-checkout smoke test with the current archive layout. The Discord check uses a fake transport only.

## Live commands

Open **two separate Windows Command Prompt windows**, both outside Tirion. In the first, start the six-hour scheduler:

```bat
cd /d D:\hackathon\my-night-shift
npm.cmd start -- --shift
```

In the second, start one serial worker and leave it open:

```bat
cd /d D:\hackathon\my-night-shift
npm.cmd start -- --tirion-shift-worker
```

The scheduler publishes accepted requests and keeps heartbeats while the worker edits and verifies. The worker resolves Tirion from `PATH`, needs no per-job confirmation, and does not start new requests after their shift deadline. The workspace lock covers active baseline, proposal, edit, or verification work, not idle waits. A later pass runs a fresh full mutation scan before selecting another target. A normal completed handoff is not an interruption. A valid uninterrupted shift can send its saved report to Discord if `DISCORD_WEBHOOK_URL` is configured; pending or blocked handoffs, continuations, rehearsals, and bounded runs do not send automatically.

To try one job instead, run `npm.cmd start -- --queue-job`. After it exits, use `npm.cmd start -- --tirion-worker RUN_ID job-1.json` in a separate Command Prompt and confirm the exact run ID. Then use `npm.cmd start -- --verify-tirion-handoff RUN_ID job-1.json` to verify it. This bounded workflow does not use the long-running worker.

| Command | When to use it |
| --- | --- |
| `npm.cmd start -- --resume-shift RUN_ID` | Continue an eligible interrupted cooperative shift before the original deadline. Starts a new segment, skips spent passes, and does not count as uninterrupted. Restart the worker separately if it is no longer running. |
| `npm.cmd start -- --resume-queue-job RUN_ID JOB.json` | Resume an eligible unfinished job that has not applied a test edit. Use this instead of starting a separate continuation for that job. |
| `npm.cmd start -- --render-morning-report RUN_ID` | Display the saved cooperative report without regenerating it. For older shifts, render a new derived Markdown file without overwriting existing reports. |
| `npm.cmd start -- --send-morning-report RUN_ID --report FILENAME` | Explicitly send an existing Markdown file directly inside a valid completed shift in `runs/`. Each invocation is a new send, even if an earlier one was confirmed. After an unconfirmed attempt, check the channel before resending. |

Replace uppercase arguments with the run folder name and the relevant filename. These commands resolve run IDs under `my-night-shift/runs/`, not `old_runs/`. Moved archives can contain absolute paths to their original workspace, so read the published reports and receipts directly rather than assuming the operational commands can replay them.

## Scheduling, budget, and recovery

- A full shift offers 24 pass opportunities, starting immediately and then every 15 minutes until the six-hour deadline. Jobs run serially; an active job, exhausted budget, or empty eligible queue can cause a pass to be skipped. The last pass does not end the shift early. The runner records real wall-clock timestamps and monotonic elapsed time; an uninterrupted six-hour validity result checks duration, heartbeat gaps, and saved stage evidence.
- `MODEL_CALLS` defaults to 24. It accepts non-negative integers; zero prevents model calls. Cooperative reports are code-generated and use no model slot. A fresh designer/reviewer turn needs two available job slots, and each job is limited to five turns and five calls per role. Rejection feedback can inform the next turn.
- The runner durably reserves each outbound request before dispatch. A reservation remains spent if its outcome is uncertain, and a restart never replays it. A supported resume can reuse saved responses and decisions, but cannot raise the original limit. Reservation and dispatch counts are distinct. An unresolved test edit blocks further dispatch pending review.
- The queue starts with fresh Stryker survivors that have a supported existing test suite. It prefers a different source file from the last job when possible and generally ranks block removals and conditionals/operators ahead of string literals. **Queue empty** means no eligible target remains under the selection policy, not that Stryker found zero survivors.
- Mutant identity is file, start/end range, mutator, and replacement, not Stryker's numeric ID. Prior attempts in the same shift are excluded, including across a continuation. Prior attempts in active history are excluded across shifts by default; a structured `gave-up` can receive one later attempt if it still survives. For later shifts, a human can review and clear exact matching checkpoint paths in [`queue-exclusion-clearances.json`](queue-exclusion-clearances.json). Use forward slashes, for example `runs/run-example/job-1.json`. Clearing a path does not prove equivalence or override same-shift exclusions. The runner does not use `old_runs/` as active exclusion history.

To stop, use Ctrl+C in each window. If you can, let an active worker finish first. A published but unclaimed request can be picked up by a restarted worker before the original deadline. A confirmed successful receipt can proceed to verification only if no verification reservation was made. A claim with no confirmed receipt, an uncertain model dispatch, a partial publication, an interrupted mutation scan, or a reserved but unfinished verification needs human inspection. Do not delete claims or reservations to force a replay. After the deadline, an unresolved shift request is not automatically recovered; inspect its evidence. A late completion cannot qualify the original shift for delivery.

## Read the evidence

| Artifact in `runs/run-*/` | What it records |
| --- | --- |
| `events.jsonl` and `job-*.json` | Timestamped heartbeats, pass outcomes, request reservations, saved decisions, and test/Vitest checkpoints. |
| `baseline-slot-N/receipt.json` and `baseline-slot-N/mutation.json` (`baseline/` for bounded jobs) | A fresh full startup scan from `app/`, with process observations, hash, and mutation totals. A failed or invalid baseline blocks dispatch. Its score is a **startup snapshot**, not an end score. |
| `job-N.tirion-{request,claim,manifest,receipt}.json` and `job-N.tirion-result.txt` | Reviewed request, one-use claim, pre-launch workspace hashes, receipt and private local result. `job-N.tirion-blocked.json` indicates a worker stop that needs inspection. Do not publish unreviewed results. |
| `job-N.verification.json` and `job-N-verification/focused/{verification,mutation}.json` | Focused verification after Vitest passes. A kill counts only when the fresh result matches the exact mutant and attributes `Killed` to the new test. A valid report and a confirmed process exit are separate facts. |
| `morning-report.json` and `morning-report.md` | Structured results and the full-shift Markdown summary. A standalone job or rehearsal writes JSON only. An end score requires a separate fresh full scan. |

A **cannot-kill candidate** records the crew's assessment, not a verified kill or definitive equivalence. `possibly-unkillable` means behavior may be equivalent or unobservable; `gave-up` means a test may exist but the crew hit a limit; `unclear` means more review is needed. Legacy records without an assessment are not reclassified from prose.

The committed archives are in [`../old_runs/`](../old_runs/). Start with the [event log](../old_runs/run-ZruoG2/events.jsonl), [Markdown morning report](../old_runs/run-ZruoG2/morning-report.v5.md), and [focused proof](../old_runs/run-ZruoG2/job-11-stryker-xxyfGN/verification.json). When publishing new evidence, review it first for credentials, private paths or data, and delivery metadata. Preserve original local records; publish only reviewed copies, with their relative links intact. Never publish `.env`.
