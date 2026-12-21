import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { publicationHash } from "../pr-publication.js";
import { correctionBytes, reserveSonarCorrection } from "../sonar-revision.js";

const dir = mkdtempSync(join(tmpdir(), "crew-correction-"));
try {
  const head = { number: 4, branch: "crew/run-fixture", sha: "a".repeat(40) };
  const rejection = { ...head, repository: "Jerome457/night-shift", project: "Jerome457_night-shift", current: true,
    decision: "reject", response: { decision: "reject", findings: ["Reduce duplication."] },
    evidence: { upload: "success", analysis: "complete", gate: "reject" } };
  const prefix = Buffer.from("original"), rejected = Buffer.from(" old test"), replacement = Buffer.from(" revised test");
  const current = Buffer.concat([prefix, rejected]);
  const addition = { path: "app/tests/example.test.ts", prefix, rejected, current, afterSha256: publicationHash(current), changedPaths: [] };
  assert.deepEqual(correctionBytes(addition, Buffer.alloc(0)), prefix);
  assert.throws(() => correctionBytes({ ...addition, current: prefix }, replacement), /published bytes/);
  assert.throws(() => correctionBytes({ ...addition, changedPaths: ["app/src/other.ts"] }, replacement), /scope/);
  const ops = { current: async () => true, design: async (findings: string[]) => { assert.deepEqual(findings, rejection.response.findings); return {}; },
    render: () => replacement, review: async (_proposal: unknown, edit: Buffer) => { assert.deepEqual(edit, Buffer.concat([prefix, replacement])); return "accept" as const; } };
  const run = join(dir, "accepted");
  assert.equal((await reserveSonarCorrection(run, head, rejection, addition, 2, ops)).decision, "accept");
  assert(existsSync(join(run, `${head.sha}.handoff.json`)));
  await assert.rejects(reserveSonarCorrection(run, head, rejection, addition, 2, ops), /pending or uncertain/);
  await assert.rejects(reserveSonarCorrection(join(dir, "stale"), head, rejection, addition, 2, { ...ops, current: async () => false }), /head changed/);
  const failed = join(dir, "failed");
  await assert.rejects(reserveSonarCorrection(failed, head, rejection, addition, 2, { ...ops, design: async () => { throw new Error("interrupted"); } }), /interrupted/);
  await assert.rejects(reserveSonarCorrection(failed, head, rejection, addition, 2, ops), /do not replay/);
  const rejectedRun = join(dir, "rejected");
  for (const hex of ["a", "b"]) {
    const next = { ...head, sha: hex.repeat(40) };
    assert.equal((await reserveSonarCorrection(rejectedRun, next, { ...rejection, ...next }, addition, 4,
      { ...ops, review: async () => "reject" })).decision, "reject");
    assert(!existsSync(join(rejectedRun, `${next.sha}.handoff.json`)));
  }
  const next = { ...head, sha: "c".repeat(40) };
  await assert.rejects(reserveSonarCorrection(rejectedRun, next, { ...rejection, ...next }, addition, 4, ops), /revision limit/);
  await assert.rejects(reserveSonarCorrection(join(dir, "budget"), head, rejection, addition, 1, ops), /budget exhausted/);
  console.log("Correction reservation fixtures passed: exact scope, review, stale head, no replay, and revision/model limits.");
} finally { rmSync(dir, { recursive: true, force: true }); }
