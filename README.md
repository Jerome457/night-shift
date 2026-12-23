# Test Gap Night Crew

[![Quality gate status](https://sonarcloud.io/api/project_badges/measure?project=Jerome457_night-shift&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=Jerome457_night-shift)

Test Gap Night Crew uses mutation testing to find gaps in an existing test suite. An Omega designer proposes a regression test and an Omega reviewer evaluates it; the local runner checks the test against the original code with Vitest, then uses focused Stryker to verify whether the new test kills the selected mutant.

| Project | Role |
| --- | --- |
| [`app/`](app/README.md) | The target: a rule-based TypeScript issue-triage library and CLI with an existing Vitest suite. |
| [`my-night-shift/`](my-night-shift/README.md) | The crew: Omega agent roles, the Node scheduler, local verification, and reporting. |

```text
App source + tests → startup Stryker baseline → eligible survivor
  → Omega designer → Omega reviewer → accepted test
  → Tirion applies the reviewed test → Vitest → focused Stryker → saved evidence
```

## Quick start (Windows Command Prompt)

### 1. Install and verify without credentials

Clone the repository and open Windows Command Prompt at its root. Use **Git and Node.js 24 LTS** (with npm). You don't need Tirion, a model account, or any tokens for these checks.

```bat
cd app
npm.cmd ci
npm.cmd test
cd ..\my-night-shift
npm.cmd ci
npm.cmd run typecheck
npm.cmd start -- --check-shift-policies
npm.cmd start -- --check-cooperative-shift
npm.cmd start -- --check-mutation-evidence
```

These commands don't call models, start Tirion, send Discord messages, or publish a PR. For a short scheduler demo, run `npm.cmd start -- --shift-rehearsal` from `my-night-shift/`. Without a local mutation baseline the rehearsal can skip passes; it isn't a live mutation scan.

### 2. Configure a live shift

Install and configure Tirion separately, and confirm `where tirion` finds it in the same Command Prompt you'll use for the shift. The worker launches Tirion as an external process; don't start the worker from inside Tirion or pipe its output.

From `my-night-shift/`, run `copy .env.example .env` **only if `.env` doesn't already exist**. Replace the example model values with your own. `.env` is private and ignored by Git.

| Variable | Where / when to set it |
| --- | --- |
| `NIGHT_CREW_MODEL` | `.env`; model ID for the live Omega designer and reviewer. |
| `NIGHT_CREW_MODEL_BASE_URL` | `.env`; base URL of a Chat Completions-compatible provider (not the full `/chat/completions` endpoint). |
| `OMEGA_MODEL_API_KEY` | `.env`; needed if that provider requires authentication. This doesn't configure Tirion's own provider. |
| `MODEL_CALLS` | `.env`; optional maximum number of model requests, default `24`. Use `0` to disable model calls. Publishing reserves seven request slots for PR assessment and corrections. |
| `DISCORD_WEBHOOK_URL` | `.env`; optional. Set only if you want the saved morning report sent to Discord. |
| `CREW_GITHUB_ACTIONS_TOKEN` | `.env`; required for `--publish`. Use a token for this repository with **Actions: write** and **Contents: read**. Git push authentication is separate. |
| `CREW_GITHUB_READ_TOKEN` | `.env`; optional for PR and workflow evidence when anonymous reads aren't sufficient. Needs **Pull requests: read** and **Actions: read**. |
| `CREW_SONAR_READ_TOKEN` | `.env`; optional for SonarQube Cloud evidence when anonymous reads aren't sufficient. Needs **Browse** access. |
| `SONAR_TOKEN` | **GitHub Actions repository secret**, not `.env`. The PR opener uses it to upload SonarQube analysis. |

Never commit or share token values, webhook URLs, or your `.env` file.

### 3. Run the six-hour shift

**Local only (no GitHub publication):** Run these from `my-night-shift/` in two Windows Command Prompts outside Tirion, one command per window:

| Window | Command |
| --- | --- |
| Scheduler | `npm.cmd start -- --shift` |
| Worker | `npm.cmd start -- --tirion-shift-worker` |

**With automatic PR publication (maintainer setup):** Start from a clean checkout with current `origin/main`, Git push access, and `CREW_GITHUB_ACTIONS_TOKEN` configured. The current publisher targets `Jerome457/night-shift`; use the local-only flow on a fork. The repository must have the PR opener workflow on `main`, the `SONAR_TOKEN` secret, and **Allow GitHub Actions to create and approve pull requests** enabled for the workflow to open PRs. The crew does not approve or merge them.

```bat
npm.cmd run shift:publish
```

The worker and scheduler run as separate processes but print to the same terminal. Keep it open; after the shift finishes, close it to stop the background worker before launching another shift. Passes are scheduled every 15 minutes, not immediately after a job finishes. The first verified test change opens the run PR. Later verified jobs add one commit each to that branch, only after the previous head or its reviewed correction passes SonarQube. In-flight gate polling and correction verification can continue after the six-hour mark.

### 4. Read or archive the results

Evidence stays in `my-night-shift/runs/RUN_ID/`: event logs, handoff receipts, and mutation results. `npm.cmd start -- --render-morning-report RUN_ID` displays the saved report. Local shifts write `morning-report.md`; publishing shifts preserve that report and write `morning-report.final.md` after finalization. If Discord is configured, automatic delivery for an eligible shift attempts to send the report **after** it is saved.

The crew PR contains verified test changes, not raw run evidence. To share evidence, review and sanitize copies, preserve their relative links, and commit them under `old_runs/` in a separate archive PR. Leave the original run directory intact.

See the [crew operating manual](my-night-shift/README.md) for recovery commands and publication details, and the [app guide](app/README.md) for the target CLI.

## Judge evidence: archived six-hour run

- [Event log](old_runs/run-ZruoG2/events.jsonl): timestamped passes, heartbeats, model reservations, and job outcomes.
- [Morning report](old_runs/run-ZruoG2/morning-report.v5.md): **6 verified focused kills** and **14 items to review** (13 cannot-kill candidates and one turn-limit outcome).
- [Job 11 focused proof](old_runs/run-ZruoG2/job-11-stryker-xxyfGN/verification.json): the new equal-priority-floor test is attributed the kill. [Job 19 focused proof](old_runs/run-ZruoG2/job-19-stryker-xavmYu/verification.json) provides a second example. See the report for all six.
- [Startup baseline receipt](old_runs/run-ZruoG2/baseline/receipt.json): the **93.67% startup score** is a snapshot, not a measured end-of-shift score. No fresh end-of-shift full scan is documented for this run. A cannot-kill candidate is neither a verified kill nor proof of equivalence.

## License

This project is licensed under the [MIT License](LICENSE).
