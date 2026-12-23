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

For automatic PR delivery, run `npm.cmd run shift:publish` from `my-night-shift/` in Windows Command Prompt outside Tirion. It starts the worker in a separate background process and runs the scheduler in the foreground, with both writing to the same terminal. Keep that terminal open. The background worker can outlive the scheduler; once the shift finishes, close the terminal to stop the worker before launching another shift. To start the two processes manually instead, use `npm.cmd start -- --shift --publish` in the scheduler window and the same worker command shown above in its own Command Prompt. Start from a clean checkout matching current `origin/main`, with Git push authentication and `CREW_GITHUB_ACTIONS_TOKEN` configured. On Windows, follow the [LF worktree setup](../README.md#3-run-the-six-hour-shift) before launching: Git's CRLF conversion can make a locally verified job fail the publisher's exact-byte check. The shift keeps seven model calls available for PR assessment and corrections, and deducts spent publication requests from the remaining job budget. It restores tests that do not kill their target. Each verified change gets its own commit: the first creates the run PR, and later jobs push to the same branch. The scheduler keeps heartbeats while it waits for the exact pushed head's gate and skips new work until that head passes. A rejected gate triggers a fresh design and independent review, followed by Vitest and focused Stryker verification before the correction is pushed. A pending, exhausted, or uncertain outcome stops dispatch rather than skipping the gate. In-flight gate polling (up to 15 minutes per head) and correction verification can extend beyond six hours. It never merges. No verified kills, uncertain evidence, or a pending or rejected gate means there is no merge-ready outcome. Plain `--shift` and `--resume-shift` do not publish.

After the shift, the scheduler saves its six-hour evidence and writes `morning-report.final.md` and `morning-report.final.json` with the PR outcome. The final report gives the PR link, assessed head, gate state and correction commits when confirmed, or explains why there is no confirmed outcome. `--render-morning-report RUN_ID` prefers the final report once it exists. Automatic Discord delivery for a valid publishing shift waits for the final report; an interruption before finalization leaves the original report marked as awaiting finalization.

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

## Publish verified changes on one branch per run

`npm.cmd start -- --reserve-crew-pr RUN_ID JOB.json` checks a terminal Tirion handoff with attributed focused Stryker evidence. It compares the exact reviewed test edit against the current run branch tip, or locally fetched `origin/main` for the first job and refuses unrelated tracked or unignored untracked changes (saved run artifacts are excluded). Fetch current `main` independently before using it. A differing base or checkout byte representation fails closed. The command writes `.omega/pr-publications/<run-id>/job-N.json` before any future publication action. An existing file, even a partial one, is spent: inspect it rather than removing it to retry. This command does not create a branch, commit, push, or open a PR.

To prepare the local branch and commit in one step, use `npm.cmd start -- --prepare-crew-pr RUN_ID JOB.json` **instead of** `--reserve-crew-pr`. It reserves first, uses a private Git index, and saves `job-N.json.commit.json` with the previous and new SHA. Prepare jobs in slot order before unrelated edits accumulate. Later jobs can append to the same test or a different test; a changed `origin/main`, unexpected branch tip, or incomplete receipt blocks further preparation. It does not switch branches, stage into your index, or contact GitHub. An interrupted attempt requires inspection. Git can push the prepared branch, but cannot open a GitHub PR; use the GitHub web UI or a separately authorized Actions publisher for that step.

Before the first live run, merge the **Open verified crew PR** workflow and its helper into `main`. In **Settings → Actions → General → Workflow permissions**, enable **Allow GitHub Actions to create and approve pull requests** (an organization policy may restrict it). The opening job uses the built-in `GITHUB_TOKEN` with **Contents: read** and **Pull requests: write**. It does not approve or merge anything and needs no personal token.

For automatic publication, run `npm.cmd start -- --publish-crew-pr RUN_ID JOB.json` on a verified job **instead of** reserving or preparing it separately. With `CREW_GITHUB_ACTIONS_TOKEN` set and current `origin/main` fetched, it prepares the local commit, pushes its exact SHA without force, dispatches the opener, and prints the confirmed PR URL. A failed or uncertain push stops before dispatch; inspect saved evidence rather than replaying an uncertain publication. For Sonar assessment and corrections, use `--advance-crew-pr` with the printed PR number and SHA.

For manual publication, push only the prepared `crew/<run-id>` branch (normal fast-forward pushes only) using Git, then dispatch **Open verified crew PR** from `main` in the Actions UI with the branch and exact commit SHA from the receipt. It uses only code from `main`, checks a linear series on current `main` with one append-only test change per commit, and reuses the run’s PR as its head advances. Each assessment applies only to its exact PR head SHA; another commit makes a previous pass stale. This is a remote scope check, not independent proof of local Tirion or Stryker evidence. If the request outcome is uncertain, check the branch and existing PRs before taking further action. The dispatched opener on `main` also uploads the verified head to SonarQube Cloud using the existing repository secret `SONAR_TOKEN`. It does not depend on approving the separate bot-triggered `pull_request` workflow. The upload is not a gate pass: until SonarQube Cloud confirms the result for the exact head, the checker reports **pending**. Do not bypass the required SonarCloud check.

## Assess a crew PR head

After the run ends and the latest prepared commit is pushed and has an open PR, use `npm.cmd start -- --check-crew-pr RUN_ID PR_NUMBER HEAD_SHA`. The command reconciles the saved publication receipt, GitHub’s current PR and successful `sonar.yml` run, and SonarQube Cloud’s PR revision and gate conditions. An upload is not a gate pass. Missing PR association, an unavailable revision, or evidence changing during the check leaves the head unresolved. Gate findings are the failing conditions and their values and thresholds, not a guessed list of source-level issues.

Public reads can be anonymous. If needed, provide `CREW_GITHUB_READ_TOKEN` with **Pull requests: read** and **Actions: read**, and `CREW_SONAR_READ_TOKEN` with SonarQube Cloud **Browse** access. Keep values private. The separate Omega spec uses the existing `NIGHT_CREW_MODEL`, `NIGHT_CREW_MODEL_BASE_URL`, and provider authentication. The checker spends at most one request per head out of the completed run’s remaining `MODEL_CALLS` budget; uncertain reservations are never replayed.

The supplemental report lives in `.omega/pr-publications/<run-id>/sonar/`: per PR and SHA, the request, structured response, and assessment separate upload, completed analysis, gate, findings, and checker decision. It does not change the saved morning report. Treat a saved pass as evidence for that SHA only, never as merge authorization or an assessment of a later head.

## Run an accepted Sonar correction

After `--propose-crew-correction RUN_ID PR_NUMBER HEAD_SHA` saves an accepted packet, run `npm.cmd start -- --tirion-correction-worker RUN_ID HEAD_SHA` from a separate Command Prompt outside Tirion. Then run `npm.cmd start -- --verify-crew-correction RUN_ID HEAD_SHA`. Both confirm the rejected PR head before proceeding. Start with a checkout matching that published head, including its original test bytes. A spent claim or interrupted verification requires human inspection, not a retry. Evidence stays under `.omega/pr-publications/<run-id>/corrections/`; the original shift report is untouched. Correction publication is not yet supported.

## Run the automated PR revision loop

After the first verified job has been prepared and pushed, start the loop from a separate Command Prompt outside Tirion:

```bat
cd /d D:\hackathon\my-night-shift
npm.cmd start -- --advance-crew-pr RUN_ID PR_NUMBER HEAD_SHA
```

The loop assesses the exact PR head, sends a rejection through designer and reviewer, runs the external correction worker and independent verification, prepares a correction commit on the same `crew/<run-id>` branch, pushes with a normal fast-forward push, and dispatches the existing PR opener from `main`. It then assesses only the new head. At most two revisions are attempted. A pass means **ready for human review**, never automatic approval or merge. Pending evidence, an uncertain reservation, a failed review, or an exhausted budget stops the loop without replay.

When the loop records a result for a run with a completed morning report, it writes `morning-report.pr-<starting-head-sha>.json` and `.md` beside the originals. These copies include the PR link, published correction SHAs, and Sonar gate status for the exact head recorded at the end of the loop. The original six-hour reports and detailed correction evidence stay separate and unchanged. If the loop is interrupted before recording a result, it does not produce a PR report snapshot.

Set `CREW_GITHUB_ACTIONS_TOKEN` for the workflow-dispatch step; it needs **Actions: write** and **Contents: read** on this repository. The PR opener still uses the built-in workflow token and requires the repository’s **Allow GitHub Actions to create and approve pull requests** setting. Keep this token private and do not reuse `SONAR_TOKEN`. The workflow and helper must already exist on `main`. A confirmed dispatch is receipted; if the process stops before the PR is discovered, a later invocation performs read-only discovery rather than dispatching again.

For a manual correction, the connected steps are `--propose-crew-correction RUN_ID PR_NUMBER HEAD_SHA`, `--tirion-correction-worker RUN_ID HEAD_SHA`, `--verify-crew-correction RUN_ID HEAD_SHA`, and `--prepare-crew-correction RUN_ID HEAD_SHA`. The last command creates only a local commit; it does not push or open a PR.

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
