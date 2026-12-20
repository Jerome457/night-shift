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
  → Vitest on original code → focused Stryker → saved evidence
```

## Quick start (Windows Command Prompt)

Use Node.js 24 LTS. From the repository root, install each project's dependencies and run two no-model crew checks:

```bat
cd app
npm.cmd ci
cd ..\my-night-shift
npm.cmd ci
npm.cmd start -- --check-shift-policies
npm.cmd start -- --check-mutation-evidence
```

These checks do not launch Stryker or send to Discord. See the [crew operating manual](my-night-shift/README.md) for live operation and the [app guide](app/README.md) for its own tests and CLI.

## Judge evidence: archived six-hour run

- [Event log](old_runs/run-ZruoG2/events.jsonl): timestamped passes, heartbeats, model reservations, and job outcomes.
- [Morning report](old_runs/run-ZruoG2/morning-report.v5.md): **6 verified focused kills** and **14 items to review** (13 cannot-kill candidates and one turn-limit outcome).
- [Job 11 focused proof](old_runs/run-ZruoG2/job-11-stryker-xxyfGN/verification.json): the new equal-priority-floor test is attributed the kill. [Job 19 focused proof](old_runs/run-ZruoG2/job-19-stryker-xavmYu/verification.json) provides a second example. See the report for all six.
- [Startup baseline receipt](old_runs/run-ZruoG2/baseline/receipt.json): the **93.67% startup score** is a snapshot, not a measured end-of-shift score. No fresh end-of-shift full scan is documented for this run. A cannot-kill candidate is neither a verified kill nor proof of equivalence.

## Submission links

- **TODO:** Add the demo video link.

## License

This project is licensed under the [MIT License](LICENSE).
