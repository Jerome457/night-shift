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
npm.cmd start -- --check-queue-revision
npm.cmd start -- --check-mutation-evidence
npm.cmd start -- --shift-rehearsal
```

These commands exercise scheduling, recovery fixtures, mutation evidence validation, and a 30-second rehearsal. They do not start live agents, Stryker, or Discord delivery. If a local baseline is missing, rehearsal passes may be skipped; that is not a mutation scan result.

The separate `--check-morning-report` and `--check-discord-delivery` checks require historical fixtures in the active `runs/` directory, so neither is a clean-checkout smoke test with the current archive layout. The Discord check uses a fake transport only.

## Live commands

Choose one of these commands:

```bat
npm.cmd start -- --queue-job
npm.cmd start -- --shift
```

`--queue-job` runs a fresh baseline and attempts at most one job. `--shift` opens a six-hour run. Both can call models and run Vitest and Stryker. A verified uninterrupted shift can also send its report to Discord after saving it locally if `DISCORD_WEBHOOK_URL` is configured. A bounded job, rehearsal, resumed or incomplete shift, or historical render does not send automatically.

| Command | When to use it |
| --- | --- |
| `npm.cmd start -- --resume-shift RUN_ID` | Continue an eligible interrupted shift from its validated baseline before the original deadline. Creates a new run directory and skips passes already started. It does not count as uninterrupted. |
| `npm.cmd start -- --resume-queue-job RUN_ID JOB.json` | Resume an eligible unfinished job that has not applied a test edit. Use this instead of starting a separate continuation for that job. |
| `npm.cmd start -- --render-morning-report RUN_ID` | Render a new derived Markdown report from an eligible saved shift in `runs/`, without a model. Refuses to overwrite an existing derived report. |
| `npm.cmd start -- --send-morning-report RUN_ID --report FILENAME` | Explicitly send an existing Markdown file directly inside that run in `runs/`. Each invocation is a new send, even if an earlier one was confirmed. After an unconfirmed attempt, check the channel before resending. |

Replace uppercase arguments with the run folder name and the relevant filename. These commands resolve run IDs under `my-night-shift/runs/`, not `old_runs/`. Moved archives can contain absolute paths to their original workspace, so read the published reports and receipts directly rather than assuming the operational commands can replay them.

## Scheduling, budget, and recovery

- A full shift offers 24 pass opportunities, starting immediately and then every 15 minutes until the six-hour deadline. Jobs run serially; an active job, exhausted budget, or empty eligible queue can cause a pass to be skipped. The last pass does not end the shift early. The runner records real wall-clock timestamps and monotonic elapsed time; an uninterrupted six-hour validity result checks duration, heartbeat gaps, and saved stage evidence.
- `MODEL_CALLS` defaults to 24. It accepts non-negative integers; zero prevents model calls. A full shift with nonzero budget holds one slot for reporting. A fresh designer/reviewer turn needs two available job slots, and each job is limited to five turns and five calls per role. Rejection feedback can inform the next turn.
- The runner durably reserves each outbound request before dispatch. A reservation remains spent if its outcome is uncertain, and a restart never replays it. A supported resume can reuse saved responses and decisions, but cannot raise the original limit. Reservation and dispatch counts are distinct. An unresolved test edit blocks further dispatch pending review.
- The queue starts with fresh Stryker survivors that have a supported existing test suite. It prefers a different source file from the last job when possible and generally ranks block removals and conditionals/operators ahead of string literals. **Queue empty** means no eligible target remains under the selection policy, not that Stryker found zero survivors.
- Mutant identity is file, start/end range, mutator, and replacement, not Stryker's numeric ID. Prior attempts in the same shift are excluded, including across a continuation. Prior attempts in active history are excluded across shifts by default; a structured `gave-up` can receive one later attempt if it still survives. For later shifts, a human can review and clear exact matching checkpoint paths in [`queue-exclusion-clearances.json`](queue-exclusion-clearances.json). Use forward slashes, for example `runs/run-example/job-1.json`. Clearing a path does not prove equivalence or override same-shift exclusions. The runner does not use `old_runs/` as active exclusion history.

## Read the evidence

| Artifact in `runs/run-*/` | What it records |
| --- | --- |
| `events.jsonl` and `job-*.json` | Timestamped heartbeats, pass outcomes, request reservations, saved decisions, and test/Vitest checkpoints. |
| `baseline/receipt.json` and `baseline/mutation.json` | A fresh full startup scan from `app/`, with process observations, hash, and mutation totals. A failed or invalid baseline blocks dispatch. Its score is a **startup snapshot**, not an end score. |
| `job-*-stryker-*/verification.json` and `mutation.json` | Focused verification after Vitest passes. A kill counts only when the fresh result matches the exact mutant and attributes `Killed` to the new test. A valid report and a confirmed process exit are separate facts. |
| `morning-report.json` and `morning-report.md` | Structured results and the full-shift Markdown summary. A standalone job or rehearsal writes JSON only. An end score requires a separate fresh full scan. |

A **cannot-kill candidate** records the crew's assessment, not a verified kill or definitive equivalence. `possibly-unkillable` means behavior may be equivalent or unobservable; `gave-up` means a test may exist but the crew hit a limit; `unclear` means more review is needed. Legacy records without an assessment are not reclassified from prose.

The committed archives are in [`../old_runs/`](../old_runs/). Start with the [event log](../old_runs/run-ZruoG2/events.jsonl), [Markdown morning report](../old_runs/run-ZruoG2/morning-report.v5.md), and [focused proof](../old_runs/run-ZruoG2/job-11-stryker-xxyfGN/verification.json). When publishing new evidence, review it first for credentials, private paths or data, and delivery metadata. Preserve original local records; publish only reviewed copies, with their relative links intact. Never publish `.env`.
