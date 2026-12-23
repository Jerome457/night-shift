import { createHash } from "node:crypto";
import { closeSync, fsyncSync, mkdirSync, openSync, writeFileSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { spawnSync } from "node:child_process";
import { isDeepStrictEqual } from "node:util";

export const publicationHash = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
const sha = /^[a-f0-9]{40}$/;
const jobName = /^job-(?:[1-9]|1\d|2[0-4])\.json$/;
const testPath = /^app\/tests\/(?:[\w.-]+\/)*[\w.-]+\.test\.ts$/;
const permitted = (path: string) => testPath.test(path) && !path.split("/").some((part) => part === "." || part === "..");

export type PublicationInput = {
  handoffId: string; verificationSha256: string; state: string; outcome: string; testIds?: string[];
  path: string; original: Buffer; expected: Buffer; base: Buffer; current: Buffer;
  afterHash: string; baseSha: string; changedPaths: string[];
  runId: string; job: string; previousSha: string; branchHead: string | null;
};

// The index belongs to the operator's checkout, not the off-checkout crew branch.
export function publicationChangedPaths(previousSha: string, git: (...args: string[]) => Buffer): string[] {
  const paths = (bytes: Buffer) => bytes.toString("utf8").split("\0").filter(Boolean);
  if (git("diff", "--cached", "--name-only", "-z", "HEAD", "--").length) throw new Error("Publication requires an unchanged Git index.");
  return [...new Set([
    ...paths(git("diff", "--no-ext-diff", "--no-renames", "--name-only", "-z", previousSha, "--")),
    ...paths(git("ls-files", "--others", "--exclude-standard", "-z")).filter((file) => !file.startsWith("my-night-shift/runs/")),
  ])];
}

export function publicationParent(directory: string, runId: string, baseSha: string, head: string | null,
  git: (...args: string[]) => Buffer): string {
  mkdirSync(directory, { recursive: true });
  const entries: { path: string; name: string }[] = readdirSync(directory).filter((name) => jobName.test(name))
    .map((name) => ({ path: join(directory, name), name }));
  const corrections = join(directory, "corrections");
  if (readdirSync(directory).includes("corrections")) {
    for (const name of readdirSync(corrections).filter((name) => /^[a-f0-9]{40}\.publication\.json$/.test(name))) {
      entries.push({ path: join(corrections, name), name });
    }
  }
  const remaining = new Map<string, { path: string; name: string; plan: any }>();
  for (const entry of entries) {
    if (!existsSyncSafe(`${entry.path}.commit.json`)) throw new Error("Incomplete publication reservation; inspect rather than retry.");
    try {
      remaining.set(entry.path, { ...entry, plan: JSON.parse(readFileSync(entry.path, "utf8")) });
    } catch {
      throw new Error("Incomplete publication reservation; inspect rather than retry.");
    }
  }
  let parent = baseSha;
  while (remaining.size) {
    const entry = [...remaining.values()].find(({ plan }) => plan.previousSha === parent);
    if (!entry) throw new Error("Changed base or unexpected crew commit; inspect publication receipts.");
    const plan = entry.plan;
    const receiptPath = `${entry.path}.commit.json`;
    const receipt = JSON.parse(readFileSync(receiptPath, "utf8"));
    const commit = receipt.commitSha;
    if (plan.state !== "reserved" || plan.commitSha !== null || plan.runId !== runId ||
        plan.baseSha !== baseSha || plan.previousSha !== parent || !permitted(plan.path) || !sha.test(commit) ||
        !isDeepStrictEqual(receipt, { ...plan, state: "local-commit-prepared", commitSha: commit, recordedAt: receipt.recordedAt }) ||
        git("rev-list", "--parents", "-n", "1", commit).toString().trim() !== `${commit} ${parent}` ||
        git("diff-tree", "--no-renames", "--name-only", "-z", "-r", parent, commit).toString() !== `${plan.path}\0` ||
        publicationHash(git("cat-file", "blob", `${parent}:${plan.path}`)) !== plan.beforeSha256 ||
        publicationHash(git("cat-file", "blob", `${commit}:${plan.path}`)) !== plan.afterSha256) {
      throw new Error("Changed base or unexpected crew commit; inspect publication receipts.");
    }
    parent = commit;
    remaining.delete(entry.path);
  }
  if (head !== (entries.length ? parent : null)) throw new Error("Stale or unexpected crew branch head.");
  return parent;
}

function existsSyncSafe(path: string): boolean {
  try { readFileSync(path); return true; } catch { return false; }
}

export function publicationReceiptForSha(directory: string, commitSha: string): { receipt: any; path: string; sourceJob: string } | undefined {
  const candidates: string[] = [];
  if (readdirSync(directory).some((name) => jobName.test(name))) {
    for (const name of readdirSync(directory).filter((name) => jobName.test(name))) candidates.push(join(directory, name));
  }
  const corrections = join(directory, "corrections");
  if (readdirSync(directory).includes("corrections")) {
    for (const name of readdirSync(corrections).filter((name) => /^[a-f0-9]{40}\.publication\.json$/.test(name))) candidates.push(join(corrections, name));
  }
  for (const path of candidates) {
    const receiptPath = `${path}.commit.json`;
    if (!existsSyncSafe(receiptPath)) continue;
    const plan = JSON.parse(readFileSync(path, "utf8"));
    const receipt = JSON.parse(readFileSync(receiptPath, "utf8"));
    if (receipt.commitSha === commitSha) return { receipt, path, sourceJob: plan.sourceJob ?? plan.job };
  }
  return undefined;
}

function saveExclusive(path: string, value: object) {
  let fd: number;
  try { fd = openSync(path, "wx"); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") throw new Error("Publication already reserved; inspect rather than retry.");
    throw error;
  }
  try { writeFileSync(fd, JSON.stringify(value, null, 2) + "\n"); fsyncSync(fd); }
  finally { closeSync(fd); }
}

export function reservePublication(directory: string, input: PublicationInput) {
  if (!/^run-[A-Za-z0-9-]+$/.test(input.runId) || !jobName.test(input.job) || !sha.test(input.previousSha) ||
      input.previousSha !== (input.branchHead ?? input.baseSha)) throw new Error("Invalid run publication identity.");
  if (input.state !== "verified" || input.outcome !== "kill-confirmed" || !input.testIds?.length ||
      !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(input.handoffId) ||
      !/^[a-f0-9]{64}$/.test(input.verificationSha256) || !sha.test(input.baseSha)) {
    throw new Error("Publication requires a terminal, attributed kill.");
  }
  if (!permitted(input.path) || input.changedPaths.length !== 1 || input.changedPaths[0] !== input.path ||
      !input.original.equals(input.base) || input.expected.length <= input.original.length ||
      !input.expected.subarray(0, input.original.length).equals(input.original) || !input.current.equals(input.expected) ||
      publicationHash(input.expected) !== input.afterHash) throw new Error("Publication requires exactly the authorized test append against its parent.");
  const plan = { version: 2, state: "reserved", handoffId: input.handoffId, verificationSha256: input.verificationSha256,
    repository: "Jerome457/night-shift", base: "main", baseSha: input.baseSha, branch: `crew/${input.runId}`, runId: input.runId,
    job: input.job, previousSha: input.previousSha, expectedBranchSha: input.branchHead,
    path: input.path, beforeSha256: publicationHash(input.original), afterSha256: input.afterHash,
    commitMessage: "Add verified Night Crew regression test", commitSha: null, pullRequest: null, reservedAt: new Date().toISOString() };
  mkdirSync(directory, { recursive: true });
  const reservation = join(directory, input.job);
  saveExclusive(reservation, plan);
  return { reservation, plan };
}

export type CorrectionCommitInput = {
  runId: string; sourceJob: string; correctionOf: string; branchHead: string; baseSha: string; path: string;
  before: Buffer; expected: Buffer; current: Buffer; packetSha256: string; verificationSha256: string;
};

export function prepareCorrectionCommit(cwd: string, directory: string, input: CorrectionCommitInput) {
  if (!/^run-[A-Za-z0-9-]+$/.test(input.runId) || !jobName.test(input.sourceJob) || !sha.test(input.correctionOf) ||
      input.branchHead !== input.correctionOf || !sha.test(input.baseSha) || !permitted(input.path) ||
      !/^[a-f0-9]{64}$/.test(input.packetSha256) || !/^[a-f0-9]{64}$/.test(input.verificationSha256) ||
      input.before.equals(input.expected) || !input.current.equals(input.expected)) {
    throw new Error("Correction publication requires exact verified bytes and the rejected head.");
  }
  const plan = { version: 1, state: "reserved", kind: "sonar-correction", runId: input.runId, sourceJob: input.sourceJob,
    job: `correction-${input.correctionOf}`, correctionOf: input.correctionOf, repository: "Jerome457/night-shift", base: "main",
    baseSha: input.baseSha, branch: `crew/${input.runId}`, previousSha: input.correctionOf, expectedBranchSha: input.branchHead,
    path: input.path, beforeSha256: publicationHash(input.before), afterSha256: publicationHash(input.expected),
    packetSha256: input.packetSha256, verificationSha256: input.verificationSha256,
    commitMessage: `Correct Night Crew regression test\n\nCrew-Correction: ${input.correctionOf}\nCrew-Packet-Sha256: ${input.packetSha256}\nCrew-Before-Sha256: ${publicationHash(input.before)}\nCrew-After-Sha256: ${publicationHash(input.expected)}`,
    commitSha: null, pullRequest: null, reservedAt: new Date().toISOString() };
  const reservation = join(directory, "corrections", `${input.correctionOf}.publication.json`);
  mkdirSync(dirname(reservation), { recursive: true });
  saveExclusive(reservation, plan);
  return writePreparedCommit(cwd, reservation, plan, input.expected);
}

export function preparePublicationCommit(cwd: string, directory: string, input: PublicationInput) {
  const { reservation, plan } = reservePublication(directory, input);
  return writePreparedCommit(cwd, reservation, plan, input.expected);
}

function writePreparedCommit(cwd: string, reservation: string, plan: any, expected: Buffer) {
  const temp = mkdtempSync(join(dirname(reservation), "index-"));
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key)));
  const git = (args: string[], bytes?: Buffer) => {
    const result = spawnSync("git", args, { cwd, input: bytes, env: { ...env, GIT_INDEX_FILE: join(temp, "index") }, windowsHide: true });
    if (result.status !== 0) throw new Error(`Git ${args[0]} failed; inspect the spent publication reservation.`);
    return result.stdout;
  };
  const oid = (bytes: Buffer) => {
    const value = bytes.toString("utf8").trim();
    if (!sha.test(value)) throw new Error("Unexpected Git object ID; inspect the reservation.");
    return value;
  };
  try {
    git(["read-tree", plan.previousSha]);
    const blob = oid(git(["hash-object", "-w", "--stdin"], expected));
    git(["update-index", "--cacheinfo", `100644,${blob},${plan.path}`]);
    const tree = oid(git(["write-tree"]));
    const changed = git(["diff-tree", "--no-renames", "--name-only", "-z", "-r", plan.previousSha, tree]).toString("utf8");
    if (changed !== `${plan.path}\0` || !git(["cat-file", "blob", `${tree}:${plan.path}`]).equals(expected)) {
      throw new Error("Prepared Git tree did not match the authorized edit; inspect the reservation.");
    }
    const commitSha = oid(git(["commit-tree", tree, "-p", plan.previousSha, "-m", plan.commitMessage]));
    git(["update-ref", `refs/heads/${plan.branch}`, commitSha, plan.expectedBranchSha ?? "0".repeat(40)]);
    const receipt = { ...plan, state: "local-commit-prepared", commitSha, recordedAt: new Date().toISOString() };
    saveExclusive(`${reservation}.commit.json`, receipt);
    return receipt;
  } finally { rmSync(temp, { recursive: true, force: true }); }
}
