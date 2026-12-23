import assert from "node:assert/strict";
import { publishCrewJob, publishCrewPr, runCrewAutomation, waitForCrewAssessment, type AutomationHead } from "../crew-automation.js";

const initial: AutomationHead = { number: 12, branch: "crew/run-fixture", sha: "a".repeat(40) };
const next = "b".repeat(40);
const publication: string[] = [];
assert.deepEqual(await publishCrewPr(async () => { publication.push("commit"); return initial.sha; },
  async (sha) => { publication.push(`push:${sha}`); },
  async (sha) => { publication.push(`open:${sha}`); return initial.number; }), { sha: initial.sha, number: initial.number });
assert.deepEqual(publication, ["commit", `push:${initial.sha}`, `open:${initial.sha}`]);
await assert.rejects(publishCrewPr(async () => { throw new Error("unverified job"); },
  async () => assert.fail("no push"), async () => assert.fail("no dispatch")), /unverified job/);
await assert.rejects(publishCrewPr(async () => initial.sha,
  async () => { throw new Error("uncertain push"); }, async () => assert.fail("no dispatch")), /uncertain push/);
console.log("Initial PR publication fixture passed: exact SHA, commit before push before open, and no dispatch on failure.");

const shiftCalls: string[] = [];
await publishCrewJob(initial.sha, async (sha) => { shiftCalls.push(`push:${sha}`); },
  async (sha) => { shiftCalls.push(`open:${sha}`); return initial.number; },
  async (sha, number) => { shiftCalls.push(`advance:${sha}:${number}`); });
await publishCrewJob(next, async (sha) => { shiftCalls.push(`push:${sha}`); },
  async (sha) => { shiftCalls.push(`reuse:${sha}`); return initial.number; },
  async (sha, number) => { shiftCalls.push(`advance:${sha}:${number}`); }, initial.number);
assert.deepEqual(shiftCalls, [`push:${initial.sha}`, `open:${initial.sha}`, `advance:${initial.sha}:${initial.number}`,
  `push:${next}`, `reuse:${next}`, `advance:${next}:${initial.number}`]);
await assert.rejects(publishCrewJob(next, async () => {}, async () => initial.number + 1,
  async () => assert.fail("no assessment on a different PR"), initial.number), /identity changed/);
await assert.rejects(publishCrewJob(initial.sha, async () => {}, async () => { throw new Error("uncertain dispatch"); },
  async () => assert.fail("no assessment after uncertain dispatch")), /uncertain dispatch/);
let time = 0;
assert.equal(await waitForCrewAssessment(async () => time < 2 ? "unresolved" : "pass", async () => { time++; }, 3, () => time), "pass");
assert.equal(await waitForCrewAssessment(async () => "unresolved", async () => { time++; }, 3, () => time), "unresolved");
assert.equal(time, 5);
console.log("Per-job publication fixture passed: first open, later reuse, per-head assessment, changed PR, uncertain dispatch, and bounded polling.");

const calls: string[] = [];
const result = await runCrewAutomation(initial, {
  assess: async (head) => { calls.push(`assess:${head.sha}`); return head.sha === initial.sha ? "reject" : "pass"; },
  propose: async (head) => { calls.push(`designer-reviewer:${head.sha}`); return "accept"; },
  work: async (head) => { calls.push(`tirion:${head.sha}`); },
  verify: async (head) => { calls.push(`vitest-stryker:${head.sha}`); },
  prepare: async (head) => { calls.push(`commit:${head.sha}`); return next; },
  push: async (head) => { calls.push(`push:${head.sha}`); },
  dispatch: async (head) => { calls.push(`same-pr:${head.sha}`); return initial.number; },
});
assert.equal(result.state, "ready-for-human-review");
assert.equal(result.head.sha, next);
assert.deepEqual(result.revisions, [next]);
assert.deepEqual(calls, [
  `assess:${initial.sha}`, `designer-reviewer:${initial.sha}`, `tirion:${initial.sha}`,
  `vitest-stryker:${initial.sha}`, `commit:${initial.sha}`, `push:${next}`, `same-pr:${next}`, `assess:${next}`,
]);

const rejected = await runCrewAutomation(initial, {
  assess: async () => "reject", propose: async () => "reject",
  work: async () => assert.fail("worker must not run"), verify: async () => assert.fail("verifier must not run"),
  prepare: async () => assert.fail("commit must not run"), push: async () => assert.fail("push must not run"),
  dispatch: async () => assert.fail("dispatch must not run"),
});
assert.equal(rejected.state, "review-rejected");
const pending = await runCrewAutomation(initial, {
  assess: async () => "unresolved", propose: async () => assert.fail("no proposal while pending"),
  work: async () => assert.fail("no worker"), verify: async () => assert.fail("no verifier"),
  prepare: async () => assert.fail("no commit"), push: async () => assert.fail("no push"), dispatch: async () => assert.fail("no dispatch"),
});
assert.equal(pending.state, "pending");
let attempts = 0;
await assert.rejects(runCrewAutomation(initial, {
  assess: async () => "reject", propose: async () => "accept",
  work: async () => { attempts++; throw new Error("uncertain worker"); },
  verify: async () => assert.fail("no verification after uncertain worker"), prepare: async () => assert.fail("no commit"),
  push: async () => assert.fail("no push"), dispatch: async () => assert.fail("no dispatch"),
}), /uncertain worker/);
assert.equal(attempts, 1);
const exhausted = await runCrewAutomation(initial, {
  assess: async () => "reject", propose: async () => "accept", work: async () => {}, verify: async () => {},
  prepare: async () => "b".repeat(40), push: async () => {}, dispatch: async () => initial.number,
}, 0);
assert.equal(exhausted.state, "revision-limit");
console.log("Crew automation fixture passed: rejection → designer/reviewer → worker → verification → new commit → same PR → fresh gate; rejection, pending, interruption, and limit guards.");
