import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { assessCrewHead, collectCrewEvidence } from "../sonar-checker.js";

const dir = mkdtempSync(join(tmpdir(), "sonar-checker-"));
try {
  const head = { number: 7, branch: "crew/run-fixture", sha: "a".repeat(40) };
  const repo = { full_name: "Jerome457/night-shift" };
  let scenario = "pass", reads = 0, calls = 0;
  const github = async (path: string) => {
    if (scenario === "rate-limit") throw new Error("fixture 429");
    if (path.includes("/pulls/")) return { number: scenario === "wrong-pr" ? 8 : 7, state: "open", base: { ref: "main", repo },
      head: { ref: head.branch, repo, sha: scenario === "changed-head" && ++reads > 1 ? "b".repeat(40) : head.sha } };
    if (path.includes("/crew-pr.yml/")) return { workflow_runs: scenario.startsWith("dispatch-") ? [{
      event: "workflow_dispatch", head_branch: "main", path: ".github/workflows/crew-pr.yml",
      display_title: `Crew PR ${head.branch} @ ${scenario === "dispatch-wrong-sha" ? "b".repeat(40) : head.sha}`,
      status: "completed", conclusion: scenario === "dispatch-failed" ? "failure" : "success",
    }] : [] };
    if (scenario.startsWith("dispatch-")) return { total_count: 0, workflow_runs: [] };
    return { total_count: 1, workflow_runs: [{ event: "pull_request", head_sha: head.sha, head_branch: head.branch,
      path: ".github/workflows/sonar.yml", status: scenario === "pending" ? "queued" : "completed", conclusion: "success",
      pull_requests: [{ number: 7, head: { sha: head.sha }, base: { ref: "main" } }] }] };
  };
  const sonar = async (path: string) => {
    const status = scenario === "fail" ? "ERROR" : "OK";
    if (path.includes("pull_requests")) return { pullRequests: [{ key: "7", branch: head.branch, base: "main",
      url: "https://github.com/Jerome457/night-shift/pull/7", analysisDate: "2026-01-01T00:00:00Z",
      commit: { sha: scenario === "stale" ? "b".repeat(40) : head.sha }, status: { qualityGateStatus: status } }] };
    return { projectStatus: { status, ignoredConditions: false, conditions: [{ status, metricKey: "new_coverage",
      actualValue: "75", errorThreshold: "80", comparator: "LT" }] } };
  };
  const collect = () => collectCrewEvidence(head, github, sonar);
  const context = { testPath: "app/tests/sample.test.ts", appendSha256: "c".repeat(64) };
  const pass = await assessCrewHead(join(dir, "pass"), head, 1, collect, async () => {
    calls++; return '{"decision":"pass","findings":[]}';
  }, context);
  assert.equal(pass.decision, "pass");
  scenario = "fail";
  const fail = await assessCrewHead(join(dir, "fail"), head, 1, collect, async (input) => {
    calls++; assert.match(input, /new_coverage/);
    return '{"decision":"reject","findings":["Cover the changed branch."]}';
  }, context);
  assert.equal(fail.decision, "reject");
  for (scenario of ["pending", "wrong-pr", "changed-head", "rate-limit", "stale"]) {
    assert.equal((await assessCrewHead(join(dir, scenario), head, 1, collect, async () => assert.fail("unexpected model call"), context)).decision,
      "unresolved", scenario);
  }
  scenario = "dispatch-pass";
  assert.equal((await collect()).gate, "pass");
  for (scenario of ["dispatch-wrong-sha", "dispatch-failed"]) assert.equal((await collect()).gate, "pending", scenario);
  scenario = "pass";
  const crash = join(dir, "crash");
  await assert.rejects(assessCrewHead(crash, head, 1, collect, async () => { throw new Error("fixture interruption"); }, context), /interruption/);
  assert.match(readFileSync(join(crash, `7-${head.sha}.request.json`), "utf8"), /reservedAt/);
  await assert.rejects(assessCrewHead(crash, head, 1, collect, async () => assert.fail("replay"), context), /spent or uncertain/);
  await assert.rejects(assessCrewHead(join(dir, "pass"), head, 1, collect, async () => assert.fail("duplicate"), context), /spent/);
  assert.equal((await assessCrewHead(join(dir, "zero"), head, 0, collect, async () => assert.fail("budget exceeded"), context)).decision, "unresolved");
  assert.equal(calls, 2);
  console.log("Sonar checker fixtures passed: pass, actionable gate rejection, pending, wrong PR, changed/stale head, rate limit, budget and interrupted reservation.");
} finally { rmSync(dir, { recursive: true, force: true }); }
