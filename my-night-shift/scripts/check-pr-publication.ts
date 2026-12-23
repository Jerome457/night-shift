import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { prepareCorrectionCommit, preparePublicationCommit, publicationChangedPaths, publicationHash, publicationParent, reservePublication, type PublicationInput } from "../pr-publication.js";

const directory = mkdtempSync(join(tmpdir(), "crew-pr-"));
try {
  const path = "app/tests/example.test.ts";
  const original = Buffer.from("// original\n");
  const expected = Buffer.concat([original, Buffer.from("// reviewed suffix\n")]);
  const input: PublicationInput = { handoffId: "00000000-0000-4000-8000-000000000001", verificationSha256: "b".repeat(64),
    state: "verified", outcome: "kill-confirmed", testIds: ["added"], path, original, expected, base: original,
    current: expected, afterHash: publicationHash(expected), baseSha: "a".repeat(40), changedPaths: [path],
    previousSha: "a".repeat(40), branchHead: null, runId: "run-fixture", job: "job-1.json" };
  for (const invalid of [{ state: "pending" }, { testIds: [] }, { outcome: "test-added-vitest-passed" }]) {
    assert.throws(() => reservePublication(directory, { ...input, ...invalid }), /terminal, attributed/);
  }
  for (const invalid of [{ changedPaths: [path, "app/src/extra.ts"] }, { current: original }, { base: expected }]) {
    assert.throws(() => reservePublication(directory, { ...input, ...invalid }), /exactly the authorized/);
  }
  const { reservation, plan } = reservePublication(directory, input);
  assert.deepEqual(JSON.parse(readFileSync(reservation, "utf8")), plan);
  assert.equal(plan.base, "main");
  assert.equal(plan.branch, `crew/${input.runId}`);
  assert.equal(plan.commitSha, null);
  assert.equal(plan.pullRequest, null);
  assert.throws(() => reservePublication(directory, input), /already reserved/);
  // Simulate interruption before the reservation is fully written, with no completion receipt.
  const interrupted = { ...input, job: "job-2.json", handoffId: "00000000-0000-4000-8000-000000000002" };
  const partial = join(directory, interrupted.job);
  writeFileSync(partial, "{", { flag: "wx" });
  assert.throws(() => reservePublication(directory, interrupted), /already reserved/);
  assert.equal(readFileSync(partial, "utf8"), "{");
  const repo = join(directory, "repo"), ledger = join(directory, "ledger");
  mkdirSync(join(repo, "app/tests"), { recursive: true });
  const git = (...args: string[]) => execFileSync("git", args, { cwd: repo, stdio: ["ignore", "pipe", "pipe"] });
  git("init", "-q");
  git("config", "user.name", "Crew Fixture");
  git("config", "user.email", "fixture@example.invalid");
  git("config", "commit.gpgsign", "false");
  git("config", "core.autocrlf", "false");
  const other = "app/tests/other.test.ts";
  writeFileSync(join(repo, path), original);
  writeFileSync(join(repo, other), original);
  git("add", "--", path, other);
  git("commit", "-qm", "Fixture base");
  const baseSha = git("rev-parse", "HEAD").toString().trim();
  const first = preparePublicationCommit(repo, ledger, { ...input, baseSha, previousSha: baseSha });
  assert.equal(publicationParent(ledger, input.runId, baseSha, first.commitSha, git), first.commitSha);
  const secondBytes = Buffer.concat([original, Buffer.from("// another reviewed append\n")]);
  writeFileSync(join(repo, path), expected);
  writeFileSync(join(repo, other), secondBytes);
  assert.deepEqual(publicationChangedPaths(first.commitSha, git), [other]);
  git("add", "--", path);
  assert.throws(() => publicationChangedPaths(first.commitSha, git), /unchanged Git index/);
  git("reset", "-q", "HEAD", "--", path);
  const second = preparePublicationCommit(repo, ledger, { ...input, ...interrupted, baseSha, path: other,
    changedPaths: publicationChangedPaths(first.commitSha, git), previousSha: first.commitSha, branchHead: first.commitSha,
    current: secondBytes, expected: secondBytes, afterHash: publicationHash(secondBytes) });
  assert.equal(second.branch, first.branch);
  assert.equal(second.previousSha, first.commitSha);
  assert.equal(publicationParent(ledger, input.runId, baseSha, second.commitSha, git), second.commitSha);
  assert.throws(() => publicationParent(ledger, input.runId, baseSha, first.commitSha, git), /unexpected crew branch head/);
  assert.throws(() => publicationParent(ledger, input.runId, first.commitSha, second.commitSha, git), /Changed base/);
  assert.deepEqual(git("cat-file", "blob", `${second.commitSha}:${other}`), secondBytes);
  assert.equal(git("rev-parse", "HEAD").toString().trim(), baseSha);
  const corrected = Buffer.concat([expected, Buffer.from("// corrected replacement\\n")]);
  const correction = prepareCorrectionCommit(repo, ledger, { runId: input.runId, sourceJob: "job-2.json", correctionOf: second.commitSha,
    branchHead: second.commitSha, baseSha, path: other, before: secondBytes, expected: corrected, current: corrected,
    packetSha256: "d".repeat(64), verificationSha256: "e".repeat(64) });
  assert.equal(correction.previousSha, second.commitSha);
  assert.equal(publicationParent(ledger, input.runId, baseSha, correction.commitSha, git), correction.commitSha);
  assert.match(correction.commitMessage, /Crew-Correction:/);
  writeFileSync(join(ledger, "job-3.json"), "{");
  assert.throws(() => publicationParent(ledger, input.runId, baseSha, second.commitSha, git), /Incomplete publication/);
  console.log("Run publication passed: two commits in different files on an off-checkout branch, staged-change rejection, exact history, stale head, changed base, and spent partial reservation.");
  console.log("PR reservation checks passed: verified attribution, exact edit scope, duplicate rejection, and partial reservation blocks replay.");
} finally {
  rmSync(directory, { recursive: true, force: true });
}
