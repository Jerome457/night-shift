import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import {
  closeSync, existsSync, fsyncSync, mkdirSync, mkdtempSync, openSync, readFileSync,
  readdirSync, realpathSync, renameSync, rmSync, writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { loadEnvFile } from "node:process";
import { DatabaseSync } from "node:sqlite";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { ChatCompletionsCompatibleProvider, OmegaRuntime, ProviderRegistry, type AgentSpec } from "@future-agi/omega-core";
import agentJson from "./omega.agent.json" with { type: "json" };
import reviewerJson from "./omega.test-reviewer.agent.json" with { type: "json" };

function agentSpec(spec: typeof agentJson): AgentSpec {
  return { ...spec, modalities: ["text"], sandbox: { mode: "none" },
    guardrails: [{ ...spec.guardrails[0]!, severity: "block", builtin: "secrets" }] };
}
const agent = agentSpec(agentJson);
const reviewer = agentSpec(reviewerJson);
const root = fileURLToPath(new URL(".", import.meta.url));
const app = realpathSync(resolve(root, "../app"));
const work = resolve(root, ".omega");
const firstCheckpoint = join(work, "test-gap-job.json");
const secondCheckpoint = join(work, "test-gap-job-2.json");
const thirdCheckpoint = join(work, "test-gap-job-3.json");
const thirdRecoveryCheckpoint = join(work, "test-gap-job-3-recovery.json");
const thirdReviewV2Checkpoint = join(work, "test-gap-job-3-review-v2-recovery.json");
const recoveryReviewTimeout = 180_000;
const sourceFile = "src/normalize.ts";
const testFile = "tests/normalize.test.ts";
const baseline = join(app, "reports/mutation/mutation.json");
const timeout = 90_000;

interface Point { line: number; column: number }
interface Location { start: Point; end: Point }
interface Identity { location: Location; mutatorName: string; replacement: string }
interface Mutant extends Identity { status: string; killedBy?: string[] }
interface FileReport { source: string; mutants: Mutant[] }
interface Report {
  files: Record<string, FileReport>;
  testFiles?: Record<string, { tests: { id: string; name: string }[] } | undefined>;
}
interface Proposal { name: string; input: unknown; code: string; message: string }
interface ReviewDecision { decision: "accept" | "reject"; reason: string }
interface ReviewFailure {
  category: "setup-failed" | "deadline-aborted" | "runtime-failed";
  abortSignalFired: boolean;
  elapsedMs: number;
  timeoutMs: number;
}
type AgentRole = "coder" | "reviewer";
interface ShiftDispatch {
  reserve(role: AgentRole): void;
  checkpointSaved: CheckpointObserver;
}
type CheckpointObserver = (stage: string, index: number, savedAt: string) => void;
interface Receipt {
  argv: string[]; exitCode: number | null; signal: string | null;
  stdout: string; stderr: string; error?: string;
}
interface Job {
  version: 1; createdAt: string; updatedAt: string;
  target: Identity & { file: typeof sourceFile };
  sourceHash: string; baselineHash: string; originalTestHash: string;
  requestStartedAt?: string;
  proposal?: Proposal;
  reviewRequestStartedAt?: string;
  review?: ReviewDecision & { proposalHash: string };
  reviewFailure?: ReviewFailure | ReviewParseFailure;
  recoveryOf?: { checkpoint: string; sha256: string };
  appliedHash?: string;
  vitest?: Receipt;
  stryker?: { receipt: Receipt; report: string };
  outcome?: "killed";
  error?: string;
  stages: { stage: string; at: string }[];
}

const hash = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");
const now = () => new Date().toISOString();
const read = (path: string) => readFileSync(path, "utf8");
const json = <T>(path: string): T => JSON.parse(read(path)) as T;

function checkedAppFile(relative: string): string {
  const path = resolve(app, relative);
  if (realpathSync(path) !== path) throw new Error(`Refusing a redirected app file: ${relative}`);
  return path;
}

function atomicWrite(path: string, content: string): void {
  const temp = `${path}.${randomUUID()}.tmp`;
  try {
    const fd = openSync(temp, "wx");
    try {
      writeFileSync(fd, content);
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    renameSync(temp, path);
  } finally {
    rmSync(temp, { force: true });
  }
}

function save(checkpoint: string, job: Pick<Job, "updatedAt" | "stages">, stage: string,
  checkpointSaved?: CheckpointObserver): void {
  job.updatedAt = now();
  job.stages.push({ stage, at: job.updatedAt });
  atomicWrite(checkpoint, JSON.stringify(job, null, 2) + "\n");
  checkpointSaved?.(stage, job.stages.length - 1, job.updatedAt);
}

const comparePoint = (a: Point, b: Point) => a.line - b.line || a.column - b.column;
const compareText = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
function compareMutations(a: Identity, b: Identity): number {
  return comparePoint(a.location.start, b.location.start) || comparePoint(a.location.end, b.location.end)
    || compareText(a.mutatorName, b.mutatorName) || compareText(a.replacement, b.replacement);
}

function requireVerified(checkpoint: string): Job {
  const job = existsSync(checkpoint) ? json<Job>(checkpoint) : undefined;
  if (job?.version !== 1 || job.outcome !== "killed") {
    throw new Error(`A verified job is required at ${checkpoint}.`);
  }
  return job;
}

function select(checkpoint: string, source: string, existingTests: string, excluded: readonly Job["target"][],
  checkpointSaved?: CheckpointObserver): Job {
  const text = read(baseline);
  const report = JSON.parse(text) as Report;
  const file = report.files[sourceFile];
  if (file?.source !== source) throw new Error("Baseline source does not match normalize.ts.");
  // Only this test suite has a supported, data-only test template in this job.
  const mutant = file.mutants.filter((item) => item.status === "Survived"
    && !excluded.some((target) => target.file === sourceFile && compareMutations(item, target) === 0)).sort(compareMutations)[0];
  if (!mutant) throw new Error(`No eligible surviving mutations in ${sourceFile}.`);
  const { location, mutatorName, replacement } = mutant;
  const job: Job = { version: 1, createdAt: now(), updatedAt: now(), stages: [],
    target: { file: sourceFile, location, mutatorName, replacement },
    sourceHash: hash(source), baselineHash: hash(text), originalTestHash: hash(existingTests) };
  save(checkpoint, job, "selected", checkpointSaved);
  return job;
}

const codes = new Set(["INVALID_ISSUE", "INVALID_TITLE", "INVALID_DESCRIPTION", "INVALID_LABELS", "INVALID_DATE", "FUTURE_DATE"]);
function parseProposal(text: string): Proposal {
  if (Buffer.byteLength(text) > 4096) throw new Error("Test proposal exceeds the size limit.");
  let value: Partial<Proposal> | null;
  try {
    value = JSON.parse(text) as Partial<Proposal> | null;
  } catch {
    throw new Error("The model did not return a JSON test case.");
  }
  if (!value || Object.keys(value).sort().join(",") !== "code,input,message,name"
      || typeof value.name !== "string" || !value.name.trim() || value.name.length > 120
      || typeof value.code !== "string" || !codes.has(value.code)
      || typeof value.message !== "string" || !value.message || value.message.length > 500) {
    throw new Error("The model response did not match the test-case schema.");
  }
  return { name: value.name, input: value.input, code: value.code, message: value.message };
}

function testName(job: Job): string {
  const { location, mutatorName, replacement } = job.target;
  return `night-crew-${hash(JSON.stringify([sourceFile, location, mutatorName, replacement])).slice(0, 12)}: ${job.proposal!.name}`;
}

function testAddition(job: Job, existing: string): string {
  const proposal = job.proposal!;
  const eol = existing.includes("\r\n") ? "\r\n" : "\n";
  return ["", "", `it(${JSON.stringify(testName(job))}, () => {`,
    `  const input: unknown = JSON.parse(${JSON.stringify(JSON.stringify(proposal.input))});`,
    `  const error = expectCode(input, ${JSON.stringify(proposal.code)});`,
    `  expect(error.message).toBe(${JSON.stringify(proposal.message)});`, "});", ""].join(eol);
}

function prepareAgent(spec: AgentSpec, role: AgentRole, checkpoint: string, job: Job,
  shiftDispatch?: ShiftDispatch, timeoutMs = timeout): OmegaRuntime {
  const reservation = role === "coder" ? "requestStartedAt" : "reviewRequestStartedAt";
  if (job[reservation]) throw new Error(`The ${role} request was already attempted; no saved result is available.`);
  const model = process.env.NIGHT_CREW_MODEL;
  const baseUrl = process.env.NIGHT_CREW_MODEL_BASE_URL;
  if (!model || !baseUrl) throw new Error("Set NIGHT_CREW_MODEL and NIGHT_CREW_MODEL_BASE_URL for a Chat Completions provider.");
  const endpoint = new URL(baseUrl);
  if ((endpoint.protocol !== "https:" && !(endpoint.protocol === "http:" && endpoint.hostname === "localhost"))
      || endpoint.username || endpoint.password || endpoint.search || endpoint.hash) {
    throw new Error("Use an HTTPS API base URL (or http://localhost), without credentials, query, or fragment.");
  }
  const oneRequest: typeof fetch = async (input, init) => {
    if (job[reservation]) throw new Error("Model transport budget exhausted.");
    job[reservation] = now();
    save(checkpoint, job, role === "coder" ? "model-dispatch-reserved" : "review-dispatch-reserved", shiftDispatch?.checkpointSaved);
    shiftDispatch?.reserve(role); // Both ledgers are durable before any bytes can be sent.
    return fetch(input, { ...init, redirect: "error" });
  };
  const provider = new ChatCompletionsCompatibleProvider({
    id: spec.model, model, baseUrl, token: () => process.env.OMEGA_MODEL_API_KEY ?? "",
    totalTimeoutMs: timeoutMs, fetch: oneRequest, thinkingOnlyReask: false,
  });
  return new OmegaRuntime({ providers: new ProviderRegistry().register(provider),
    modelRetry: false, maxTurns: 1, onTurnLimit: "error", preFinishCheck: false });
}

async function requestTest(checkpoint: string, job: Job, source: string, tests: string,
  shiftDispatch?: ShiftDispatch): Promise<Proposal> {
  const runtime = prepareAgent(agent, "coder", checkpoint, job, shiftDispatch);
  const input = JSON.stringify({ target: job.target, originalSource: source, existingTests: tests });
  const output = await runtime.run(agent, { input, signal: AbortSignal.timeout(timeout) }, {
    initialToolChoice: "none",
  }).catch(() => { throw new Error("Omega did not return a test proposal; model diagnostics were not persisted."); });
  if (typeof output.content !== "string") throw new Error("Omega did not return a text proposal.");
  return parseProposal(output.content);
}

interface ReviewParseFailure {
  reason: "empty" | "non-text" | "too-large" | "invalid-json" | "schema-mismatch";
  contentKind: "text" | "parts" | "other";
  byteCount: number | null;
  wholeFence: boolean;
}

class InvalidReview extends Error {
  constructor(readonly diagnostics: ReviewParseFailure) {
    super("Invalid reviewer response; see the checkpoint's safe parse diagnostics.");
  }
}

function parseReview(text: unknown): ReviewDecision {
  if (typeof text !== "string") {
    throw new InvalidReview({ reason: "non-text", contentKind: Array.isArray(text) ? "parts" : "other",
      byteCount: null, wholeFence: false });
  }
  const byteCount = Buffer.byteLength(text);
  const trimmed = text.trim();
  const fence = /^```(?:json)?[ \t]*\r?\n(?:([\s\S]*?)\r?\n)?```$/i.exec(trimmed);
  const body = fence?.[1] ?? "";
  const wholeFence = fence !== null && !/^[ \t]*```/m.test(body);
  const fail = (reason: ReviewParseFailure["reason"]): never => {
    throw new InvalidReview({ reason, contentKind: "text", byteCount, wholeFence });
  };
  if (byteCount > 4096) fail("too-large");
  const jsonText = wholeFence ? body.trim() : trimmed;
  if (!jsonText) fail("empty");
  let value: Partial<ReviewDecision> | null;
  try {
    value = JSON.parse(jsonText) as Partial<ReviewDecision> | null;
  } catch {
    return fail("invalid-json");
  }
  if (!value || Object.keys(value).sort().join(",") !== "decision,reason"
      || (value.decision !== "accept" && value.decision !== "reject")
      || typeof value.reason !== "string" || !value.reason.trim() || value.reason.length > 1000) {
    return fail("schema-mismatch");
  }
  return { decision: value.decision, reason: value.reason };
}

function checkReviewParser(): void {
  const decision: ReviewDecision = { decision: "accept", reason: "Hits the mutant." };
  const plain = JSON.stringify(decision);
  const fenced = `\`\`\`json\n${plain}\n\`\`\``;
  const unlabeled = ` \n\`\`\`\r\n${plain}\r\n\`\`\`\n `;
  for (const content of [plain, fenced, unlabeled]) assert.deepEqual(parseReview(content), decision);
  const failures: [unknown, ReviewParseFailure["reason"], boolean][] = [
    [`Here is the decision:\n${plain}`, "invalid-json", false],
    [`${fenced}\nExtra prose`, "invalid-json", false],
    [`${fenced}\n${fenced}`, "invalid-json", false],
    [" \n", "empty", false],
    ["```json\n```", "empty", true],
    ['{"decision":"Accept","reason":"case matters"}', "schema-mismatch", false],
    ['{"decision":"reject","reason":false}', "schema-mismatch", false],
    ['{"decision":"accept","reason":"ok","extra":true}', "schema-mismatch", false],
    ['{"decision":"reject","reason":"' + "a".repeat(1001) + '"}', "schema-mismatch", false],
    [" ".repeat(4097), "too-large", false],
    [[], "non-text", false],
  ];
  for (const [content, reason, wholeFence] of failures) {
    const isText = typeof content === "string";
    assert.throws(() => parseReview(content), (error: unknown) => {
      assert(error instanceof InvalidReview);
      assert.deepEqual(error.diagnostics, { reason, contentKind: isText ? "text" : "parts",
        byteCount: isText ? Buffer.byteLength(content) : null, wholeFence });
      return true;
    });
  }
  console.log(`Reviewer parser: ${3 + failures.length} local checks passed.`);
}

function requireAcceptedReview(job: Job): void {
  if (!job.proposal || !job.review || !job.requestStartedAt || !job.reviewRequestStartedAt) {
    throw new Error("This checkpoint has no complete coder/reviewer record.");
  }
  const stages = job.stages.map(({ stage }) => stage);
  let previous = -1;
  for (const stage of ["model-dispatch-reserved", "proposal-saved", "review-dispatch-reserved", "review-decision-saved", "test-applied"]) {
    const index = stages.indexOf(stage);
    if (stage === "test-applied" && index === -1 && !job.appliedHash && !job.outcome) break;
    if (index <= previous) throw new Error("The checkpoint is missing an ordered coder/reviewer stage.");
    previous = index;
  }
  const review = parseReview(JSON.stringify({ decision: job.review.decision, reason: job.review.reason }));
  const proposal = parseProposal(JSON.stringify(job.proposal));
  if (job.review.proposalHash !== hash(JSON.stringify(proposal))) throw new Error("The saved review does not match the proposal.");
  if (review.decision === "reject") throw new Error("The reviewer rejected the proposal; see the saved decision.");
}

async function requestReview(checkpoint: string, job: Job, source: string, tests: string,
  shiftDispatch?: ShiftDispatch): Promise<ReviewDecision> {
  if (job.reviewRequestStartedAt) throw new Error("A review request was already reserved; refusing to dispatch it again.");
  const timeoutMs = isThirdRecovery(checkpoint) ? recoveryReviewTimeout : timeout;
  const started = performance.now();
  const signal = AbortSignal.timeout(timeoutMs);
  let category: ReviewFailure["category"] = "setup-failed";
  try {
    const runtime = prepareAgent(reviewer, "reviewer", checkpoint, job, shiftDispatch, timeoutMs);
    const input = JSON.stringify({ target: job.target, originalSource: source, existingTests: tests,
      proposedTest: job.proposal, renderedTest: testAddition(job, tests) });
    category = "runtime-failed";
    const output = await runtime.run(reviewer, { input, signal }, { initialToolChoice: "none" });
    return parseReview(output.content);
  } catch (error) {
    if (error instanceof InvalidReview) {
      job.reviewFailure = error.diagnostics;
      throw error;
    }
    job.reviewFailure = { category: category === "runtime-failed" && signal.aborted ? "deadline-aborted" : category,
      abortSignalFired: signal.aborted, elapsedMs: Math.round(performance.now() - started), timeoutMs };
    throw new Error("Omega did not return a test review; see the checkpoint's safe review diagnostics.");
  }
}

// Do not inherit model credentials or Node startup hooks into verification subprocesses.
const childEnv = Object.fromEntries(["Path", "PATHEXT", "SystemRoot", "WINDIR", "ComSpec", "TEMP", "TMP", "TMPDIR"]
  .map((key) => [key, process.env[key] ?? (key === "Path" ? process.env.PATH : undefined)]));

function runLocal(args: string[]): Promise<Receipt> {
  return new Promise((accept) => {
    const argv = [process.execPath, ...args];
    const windows = process.platform === "win32";
    const child = spawn(process.execPath, args, { cwd: app, env: childEnv,
      shell: false, windowsHide: true, detached: !windows, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "", stderr = "";
    const append = (previous: string, chunk: Buffer) => (previous + chunk.toString()).slice(-65_536);
    child.stdout.on("data", (chunk: Buffer) => { stdout = append(stdout, chunk); });
    child.stderr.on("data", (chunk: Buffer) => { stderr = append(stderr, chunk); });
    let settled = false;
    const finish = (exitCode: number | null, signal: string | null, error?: string) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      accept({ argv, exitCode, signal, stdout, stderr, error });
    };
    const timer = setTimeout(() => {
      try {
        if (child.pid && windows) {
          const systemRoot = process.env.SystemRoot ?? "C:\\Windows";
          const kill = spawnSync(join(systemRoot, "System32", "taskkill.exe"),
            ["/PID", String(child.pid), "/T", "/F"], { timeout: 5_000, windowsHide: true, stdio: "ignore" });
          if (kill.status !== 0) child.kill("SIGKILL");
        } else if (child.pid) {
          process.kill(-child.pid, "SIGKILL");
        }
      } catch {
        child.kill("SIGKILL");
      }
      child.stdout.destroy();
      child.stderr.destroy();
      child.unref();
      finish(null, null, `Timed out after ${timeout} ms.`);
    }, timeout);
    child.once("error", (error) => finish(null, null, error.message));
    child.once("close", (code, signal) => finish(code, signal));
  });
}

function requireSuccess(name: string, receipt: Receipt): void {
  if (receipt.error || receipt.exitCode !== 0) {
    throw new Error(`${name} failed: ${receipt.error ?? receipt.signal ?? `exit ${receipt.exitCode}`}. See checkpoint output.`);
  }
}

async function focusedRun(job: Job): Promise<NonNullable<Job["stryker"]>> {
  const runDir = mkdtempSync(join(work, "test-gap-stryker-"));
  const report = join(runDir, "mutation.json");
  const config = join(runDir, "stryker.json");
  atomicWrite(config, JSON.stringify({ ...json<object>(join(app, "stryker.config.json")),
    incremental: false, reporters: ["json"], jsonReporter: { fileName: report } }));
  // Stryker report columns are one-based; CLI range columns are zero-based.
  const { start, end } = job.target.location;
  const range = `${sourceFile}:${start.line}:${start.column - 1}-${end.line}:${end.column - 1}`;
  const receipt = await runLocal(["node_modules/@stryker-mutator/core/bin/stryker.js", "run", config,
    "--mutate", range, "--concurrency", "2"]);
  return { receipt, report };
}

function assertKilled(job: Job, reportPath: string): void {
  const report = json<Report>(reportPath);
  const matches = report.files[sourceFile]?.mutants.filter((candidate) => compareMutations(candidate, job.target) === 0);
  if (matches?.length !== 1 || matches[0]!.status !== "Killed") {
    throw new Error("Fresh Stryker JSON does not show the selected mutation Killed.");
  }
  const killers = new Set(matches[0]!.killedBy);
  if (!report.testFiles?.[testFile]?.tests.some((test) => killers.has(test.id) && test.name.endsWith(testName(job)))) {
    throw new Error("Stryker did not attribute the kill to the new test.");
  }
}

function requireInputs(job: Job, sourcePath: string): void {
  if (hash(read(sourcePath)) !== job.sourceHash || hash(read(baseline)) !== job.baselineHash) {
    throw new Error("The selected source or full baseline report changed; refusing to continue this job.");
  }
}

function isThirdRecovery(checkpoint: string): boolean {
  return checkpoint === thirdRecoveryCheckpoint || checkpoint === thirdReviewV2Checkpoint;
}

function openThirdRecovery(checkpoint: string, sourcePath: string, testPath: string): Job {
  const originalBytes = readFileSync(thirdCheckpoint);
  const original = JSON.parse(originalBytes.toString("utf8")) as Job;
  const stageNames = original.stages.map(({ stage }) => stage);
  const coder = stageNames.indexOf("model-dispatch-reserved");
  const proposed = stageNames.indexOf("proposal-saved");
  const reviewed = stageNames.indexOf("review-dispatch-reserved");
  if (original.version !== 1 || original.target.file !== sourceFile || !original.proposal
      || !original.requestStartedAt || !original.reviewRequestStartedAt || original.review || original.appliedHash
      || original.vitest || original.stryker || original.outcome || coder < 0 || proposed <= coder || reviewed <= proposed
      || stageNames.at(-1) !== "stopped" || stageNames.includes("review-decision-saved") || stageNames.includes("test-applied")) {
    throw new Error("Recovery requires the stopped third job with a saved proposal and an unresolved reviewer reservation.");
  }
  requireInputs(original, sourcePath);
  const proposal = parseProposal(JSON.stringify(original.proposal));
  const recoveryOf = { checkpoint: thirdCheckpoint, sha256: hash(originalBytes) };
  if (existsSync(checkpoint)) {
    const job = json<Job>(checkpoint);
    if (job.recoveryOf?.checkpoint !== recoveryOf.checkpoint || job.recoveryOf.sha256 !== recoveryOf.sha256
        || job.target.file !== original.target.file || compareMutations(job.target, original.target) !== 0
        || job.sourceHash !== original.sourceHash || job.baselineHash !== original.baselineHash
        || job.originalTestHash !== original.originalTestHash || job.requestStartedAt !== original.requestStartedAt
        || !job.proposal || JSON.stringify(parseProposal(JSON.stringify(job.proposal))) !== JSON.stringify(proposal)) {
      throw new Error("The recovery checkpoint does not match the original third job.");
    }
    return job;
  }
  if (hash(read(testPath)) !== original.originalTestHash) throw new Error("The original test file changed; refusing recovery.");
  const at = now();
  const job: Job = { version: 1, createdAt: at, updatedAt: at, target: original.target, sourceHash: original.sourceHash,
    baselineHash: original.baselineHash, originalTestHash: original.originalTestHash, requestStartedAt: original.requestStartedAt,
    proposal, recoveryOf, stages: [original.stages[coder]!, original.stages[proposed]!] };
  save(checkpoint, job, "recovery-linked");
  return job;
}

async function runJob(checkpoint: string, options: {
  stopAfterApplied?: boolean;
  exclusions?: () => readonly Job["target"][];
  shiftDispatch?: ShiftDispatch;
} = {}): Promise<void> {
  const { stopAfterApplied, exclusions, shiftDispatch } = options;
  const sourcePath = checkedAppFile(sourceFile);
  const testPath = checkedAppFile(testFile);
  const source = read(sourcePath);
  const recovery = isThirdRecovery(checkpoint);
  const job = recovery ? openThirdRecovery(checkpoint, sourcePath, testPath)
    : existsSync(checkpoint) ? json<Job>(checkpoint)
      : select(checkpoint, source, read(testPath), exclusions?.() ?? [], shiftDispatch?.checkpointSaved);
  const saveStage = (stage: string) => save(checkpoint, job, stage, shiftDispatch?.checkpointSaved);
  if (job.version !== 1 || job.target.file !== sourceFile) throw new Error("Unsupported checkpoint.");
  if (stopAfterApplied && (job.vitest || job.stryker || job.outcome)) {
    throw new Error("Cannot pause after test-applied: verification has already been recorded for the second job.");
  }
  if (job.outcome === "killed") {
    if ((checkpoint === firstCheckpoint || checkpoint === secondCheckpoint) && !job.review) {
      console.log(`Already verified by the legacy one-agent job (no reviewer approval); see ${checkpoint}`);
      return;
    }
    requireAcceptedReview(job);
    console.log(`Already reviewer-approved and verified; see ${checkpoint}`);
    return;
  }
  if (job.reviewRequestStartedAt && !job.review) {
    throw new Error("A review request was already reserved; refusing to dispatch it again.");
  }
  const wasPaused = checkpoint === secondCheckpoint && job.stages.at(-1)?.stage === "paused";
  if (wasPaused && (!job.proposal || !job.appliedHash)) {
    throw new Error("The paused checkpoint is missing its saved proposal or applied test hash.");
  }
  try {
    requireInputs(job, sourcePath);
    const currentTests = read(testPath);
    if (!job.proposal) {
      if (recovery) throw new Error("Recovery cannot request a new test proposal.");
      if (hash(currentTests) !== job.originalTestHash) throw new Error("The test file changed after selection.");
      job.proposal = await requestTest(checkpoint, job, source, currentTests, shiftDispatch);
      saveStage("proposal-saved");
    }
    job.proposal = parseProposal(JSON.stringify(job.proposal));
    const proposalHash = hash(JSON.stringify(job.proposal));
    if (!job.review) {
      if (job.appliedHash || hash(read(checkedAppFile(testFile))) !== job.originalTestHash) {
        throw new Error("The original tests are required before requesting review; no test was changed by this invocation.");
      }
      const decision = await requestReview(checkpoint, job, source, currentTests, shiftDispatch);
      job.review = { ...decision, proposalHash };
      delete job.reviewFailure;
      saveStage("review-decision-saved");
    }
    requireAcceptedReview(job);
    requireInputs(job, sourcePath);
    const assertApplied = () => {
      requireInputs(job, sourcePath);
      if (hash(read(checkedAppFile(testFile))) !== job.appliedHash) throw new Error("The patched test file changed.");
    };
    if (!job.appliedHash) {
      requireInputs(job, sourcePath);
      const existing = read(checkedAppFile(testFile));
      const suffix = testAddition(job, existing);
      let updated: string;
      if (hash(existing) === job.originalTestHash) {
        updated = existing + suffix;
        atomicWrite(testPath, updated);
      } else if (existing.endsWith(suffix) && hash(existing.slice(0, -suffix.length)) === job.originalTestHash) {
        // A crash may have happened between the test-file rename and checkpoint rename.
        updated = existing;
      } else {
        throw new Error("The test file does not match the original or the saved proposal.");
      }
      job.appliedHash = hash(updated);
      saveStage("test-applied");
    }
    assertApplied();
    if (stopAfterApplied) {
      if (!wasPaused) saveStage("paused");
      console.log(`Paused after test-applied; see ${checkpoint}`);
      return;
    }
    if (wasPaused) saveStage("resumed");
    if (!job.vitest) {
      job.vitest = await runLocal(["node_modules/vitest/vitest.mjs", "run", testFile]);
      saveStage("vitest-completed");
    }
    requireSuccess("Vitest", job.vitest);
    assertApplied();
    if (!job.stryker) {
      job.stryker = await focusedRun(job);
      saveStage("stryker-completed");
    }
    requireSuccess("Stryker", job.stryker.receipt);
    assertApplied();
    assertKilled(job, job.stryker.report);
    job.outcome = "killed";
    delete job.error;
    saveStage("kill-verified");
    console.log(`Verified one killed mutant; see ${checkpoint}`);
  } catch (error) {
    if (error instanceof InvalidReview) delete job.error;
    else job.error = error instanceof Error ? error.message : "Unexpected job failure.";
    saveStage("stopped");
    throw error;
  }
}

const hour = 3_600_000;
const maxDispatches = 3;
const agentsPerJob = 2;
const maxHeartbeatGap = 120_000;
const shifts = join(root, "runs");
const legacyShifts = join(work, "shifts");
const rehearsals = join(work, "shift-rehearsals");
const verifiedCheckpoints = [firstCheckpoint, secondCheckpoint, thirdReviewV2Checkpoint];
const failedReviewerCheckpoints = [thirdCheckpoint, thirdRecoveryCheckpoint];

type ShiftEvent = {
  event: string; runId: string; pid: number; at: string; elapsedMs: number;
  slot?: number; checkpoint?: string; reason?: string; role?: AgentRole; requests?: number;
  stage?: string; stageIndex?: number; checkpointSavedAt?: string;
};
type AppendEvent = (event: string, details?: Omit<ShiftEvent, "event" | "runId" | "pid" | "at" | "elapsedMs">) => ShiftEvent;

function historicalReviewerAttempts() {
  return failedReviewerCheckpoints.flatMap((checkpoint) => {
    if (!existsSync(checkpoint)) return [];
    const job = json<Job>(checkpoint);
    const reserved = job.stages.find(({ stage }) => stage === "review-dispatch-reserved");
    const stopped = job.stages.at(-1);
    if (!reserved || stopped?.stage !== "stopped" || job.review || job.outcome) return [];
    return [{ checkpoint, target: job.target, role: "reviewer", outcome: "stopped-without-decision",
      dispatchReservedAt: reserved.at, stoppedAt: stopped.at }];
  });
}

function previouslyDispatchedTargets(): Job["target"][] {
  const targets: Job["target"][] = [];
  const paths = [...verifiedCheckpoints, ...failedReviewerCheckpoints];
  for (const parent of [shifts, legacyShifts]) {
    for (const run of existsSync(parent) ? readdirSync(parent, { withFileTypes: true }) : []) {
      if (!run.isDirectory() || !run.name.startsWith("run-")) continue;
      const dir = join(parent, run.name);
      for (let slot = 1; slot <= maxDispatches; slot++) paths.push(join(dir, `job-${slot}.json`));
    }
  }
  for (const path of paths) {
    if (!existsSync(path)) continue;
    const job = json<Job>(path);
    if (job.version !== 1) throw new Error(`Unsupported checkpoint: ${path}`);
    // New jobs must not re-drive completed or uncertain model calls from another checkpoint.
    if (job.outcome === "killed" || job.requestStartedAt || job.reviewRequestStartedAt) targets.push(job.target);
  }
  return targets;
}

async function schedule(duration: number, interval: number, heartbeat: number, elapsed: () => number,
  append: AppendEvent, checkpointFor: (slot: number) => string | undefined,
  skipForBudget: () => string | undefined, reserveSlot: (slot: number) => void,
  runSlot: (slot: number) => Promise<void>): Promise<void> {
  let slot = 1;
  let lastJobStart = Number.NEGATIVE_INFINITY;
  let nextHeartbeat = 0;
  let active = false;
  let halted = false;
  let loggingFailure: { error: unknown } | undefined;
  for (;;) {
    if (loggingFailure) throw loggingFailure.error;
    const t = elapsed();
    if (t >= nextHeartbeat) {
      append("heartbeat");
      nextHeartbeat = elapsed() + heartbeat; // Do not emit heartbeats for time already missed.
    }
    while (slot <= maxDispatches && t >= (slot - 1) * interval) {
      const nominal = (slot - 1) * interval;
      const reason = halted ? "Dispatch halted after a failed job" :
        skipForBudget() ?? (t >= duration || t >= nominal + heartbeat ? "Slot window elapsed" : undefined);
      if (reason) {
        append("slot-skipped", { slot: slot++, reason });
        continue;
      }
      if (active || t < lastJobStart + interval) break;
      const current = slot++;
      const details = { slot: current, checkpoint: checkpointFor(current) };
      reserveSlot(current);
      append("slot-started", details);
      lastJobStart = elapsed();
      active = true;
      void Promise.resolve().then(() => runSlot(current)).then(
        () => { append("slot-finished", details); },
        (error: unknown) => {
          halted = true;
          const reason = error instanceof InvalidReview ? "Reviewer response failed validation" : "Job failed; see checkpoint receipts";
          append("slot-failed", { ...details, reason });
        },
      ).catch((error: unknown) => { loggingFailure = { error }; }).finally(() => { active = false; });
    }
    if (t >= duration && !active) return;
    await delay(Math.min(heartbeat / 10, 1_000));
  }
}

function continuousShift(events: ShiftEvent[], start: ShiftEvent, end: ShiftEvent): boolean {
  if (end.elapsedMs - start.elapsedMs < 6 * hour || events.some((e) => e.runId !== start.runId || e.pid !== start.pid)) {
    return false;
  }
  const beats = [start, ...events.filter((e) => e.event === "heartbeat"), end];
  return beats.slice(1).every((event, index) => {
    const previous = beats[index]!;
    const monotonic = event.elapsedMs - previous.elapsedMs;
    const wall = Date.parse(event.at) - Date.parse(previous.at);
    return monotonic >= 0 && monotonic <= maxHeartbeatGap && wall >= 0 && wall <= maxHeartbeatGap;
  });
}

function missingStageEvents(dir: string, events: ShiftEvent[]) {
  const missing: { checkpoint: string; stage: string; stageIndex: number; checkpointSavedAt: string }[] = [];
  for (let slot = 1; slot <= maxDispatches; slot++) {
    const checkpoint = join(dir, `job-${slot}.json`);
    if (!existsSync(checkpoint)) continue;
    const { stages } = json<Pick<Job, "stages">>(checkpoint);
    for (const [stageIndex, { stage, at }] of stages.entries()) {
      if (!events.some((e) => e.event === "checkpoint-stage-saved" && e.slot === slot && e.stageIndex === stageIndex
          && e.stage === stage && e.checkpointSavedAt === at)) {
        missing.push({ checkpoint, stage, stageIndex, checkpointSavedAt: at });
      }
    }
  }
  return missing;
}

function inspectRun(dir: string): void {
  const events: ShiftEvent[] = [];
  let unreadableLogLines = 0;
  const logPath = join(dir, "events.jsonl");
  const logPresent = existsSync(logPath);
  for (const line of logPresent ? read(logPath).split("\n").filter((line) => line.trim()) : []) {
    try {
      const event = JSON.parse(line) as ShiftEvent | null;
      if (!event || typeof event.event !== "string") unreadableLogLines++;
      else events.push(event);
    } catch {
      unreadableLogLines++; // A crash may leave a partial final line. Do not repair it.
    }
  }
  const missing = missingStageEvents(dir, events);
  console.log(JSON.stringify({ logPath, logPresent, unreadableLogLines, missingStageEvents: missing }, null, 2));
  if (!logPresent || unreadableLogLines || missing.length) process.exitCode = 1;
}

async function runShift(rehearsal: boolean): Promise<void> {
  const mode = rehearsal ? "rehearsal" : "production";
  const anchor = performance.now();
  const runId = randomUUID();
  const earlier = verifiedCheckpoints.flatMap((checkpoint) => {
    if (rehearsal && !existsSync(checkpoint)) return [];
    const job = requireVerified(checkpoint);
    return [{ checkpoint, target: job.target, report: job.stryker?.report }];
  });
  const historicalAttempts = historicalReviewerAttempts();
  const parent = rehearsal ? rehearsals : shifts;
  mkdirSync(parent, { recursive: true });
  const dir = mkdtempSync(join(parent, "run-"));
  const logPath = join(dir, "events.jsonl");
  const fd = openSync(logPath, "ax");
  const append: AppendEvent = (event, details) => {
    const entry = { event, runId, pid: process.pid, at: now(), elapsedMs: performance.now() - anchor, ...details };
    writeFileSync(fd, JSON.stringify(entry) + "\n");
    fsyncSync(fd);
    return entry;
  };
  const events = () => read(logPath).trimEnd().split("\n").map((line) => JSON.parse(line) as ShiftEvent);
  const duration = rehearsal ? 30_000 : 6 * hour;
  const interval = rehearsal ? 10_000 : 2 * hour;
  const heartbeat = rehearsal ? 5_000 : 60_000;
  const jobPath = (slot: number) => join(dir, `job-${slot}.json`);
  const reserved = new Map<number, Set<AgentRole>>();
  let dispatches = 0;
  try {
    const start = append(rehearsal ? "rehearsal-started" : "shift-started");
    const elapsed = () => performance.now() - anchor - start.elapsedMs;
    const skipForBudget = () => !rehearsal && (reserved.size + 1) * agentsPerJob > maxDispatches
      ? "Fewer than two model requests remain for a coder/reviewer job" : undefined;
    await schedule(duration, interval, heartbeat, elapsed, append,
      jobPath, skipForBudget, (slot) => {
        if (rehearsal) return;
        if (skipForBudget() || reserved.has(slot)) throw new Error("Cannot reserve two shift model requests.");
        append("job-budget-reserved", { slot, checkpoint: jobPath(slot), requests: agentsPerJob });
        reserved.set(slot, new Set()); // Never give this pair back, even on failure.
      }, async (slot) => {
        const checkpoint = jobPath(slot);
        const checkpointSaved: CheckpointObserver = (stage, stageIndex, checkpointSavedAt) => {
          append("checkpoint-stage-saved", { slot, checkpoint, stage, stageIndex, checkpointSavedAt });
        };
        if (rehearsal) {
          // Exercise the actual checkpoint and log path without pretending to run agents or tests.
          const probe: Pick<Job, "updatedAt" | "stages"> = { updatedAt: now(), stages: [] };
          save(checkpoint, probe, "rehearsal-checkpoint-written", checkpointSaved);
          const saved = json<typeof probe>(checkpoint);
          if (saved.stages[0]?.stage !== "rehearsal-checkpoint-written") throw new Error("Rehearsal checkpoint readback failed.");
          save(checkpoint, saved, "rehearsal-checkpoint-read-back", checkpointSaved);
          return;
        }
        await runJob(checkpoint, {
          exclusions: () => [...earlier.map((item) => item.target), ...previouslyDispatchedTargets()],
          shiftDispatch: {
            checkpointSaved,
            reserve(role) {
              const used = reserved.get(slot);
              if (!used || used.size >= agentsPerJob || used.has(role) || (role === "reviewer" && !used.has("coder"))
                  || dispatches >= maxDispatches || elapsed() >= duration) {
                throw new Error("Shift model-dispatch budget or deadline would be exceeded.");
              }
              append("model-dispatch-reserved", { slot, checkpoint, role });
              used.add(role);
              dispatches++;
            },
          },
        });
      });
    const end = append(rehearsal ? "rehearsal-ended" : "shift-ended");
    const beforeCompletion = events();
    const missing = missingStageEvents(dir, beforeCompletion);
    const valid = !rehearsal && !missing.length && continuousShift(beforeCompletion, start, end);
    append(rehearsal ? missing.length ? "rehearsal-incomplete" : "rehearsal-completed" : valid ? "shift-completed" : "shift-incomplete");
    const recorded = events();
    const jobs = recorded.filter((event) => !rehearsal && event.event === "slot-started" && event.checkpoint).map((event) => {
      const checkpoint = event.checkpoint!;
      const job = existsSync(checkpoint) ? json<Job>(checkpoint) : undefined;
      return { slot: event.slot, checkpoint, target: job?.target, outcome: job?.outcome ?? "not-verified",
        reviewDecision: job?.review?.decision,
        vitestExit: job?.vitest?.exitCode ?? null, strykerExit: job?.stryker?.receipt.exitCode ?? null,
        report: job?.stryker?.report };
    });
    const failures = recorded.filter((event) => event.event === "slot-failed");
    const reportPath = join(dir, "morning-report.json");
    atomicWrite(reportPath, JSON.stringify({ mode, runId, pid: process.pid, logPath, startedAt: start.at,
      endedAt: end.at, elapsedMs: end.elapsedMs - start.elapsedMs, validSixHourShift: valid,
      heartbeatCount: recorded.filter((event) => event.event === "heartbeat").length,
      modelDispatches: recorded.filter((event) => event.event === "model-dispatch-reserved").length,
      modelRequestsAllocated: recorded.filter((event) => event.event === "job-budget-reserved")
        .reduce((total, event) => total + (event.requests ?? 0), 0),
      earlierVerified: earlier, historicalReviewerAttempts: historicalAttempts, jobs, failures,
      missingStageEvents: missing, skippedSlots: recorded.filter((event) => event.event === "slot-skipped"),
      rehearsalSlots: rehearsal ? recorded.filter((event) => event.event === "slot-finished") : undefined,
    }, null, 2) + "\n");
    console.log(`Recorded ${mode} results at ${reportPath}`);
    if (missing.length || failures.length || (!rehearsal && !valid)) process.exitCode = 1;
  } finally {
    closeSync(fd);
  }
}

async function main(args: string[]): Promise<void> {
  if (args.length === 2 && args[0] === "--inspect-run") {
    inspectRun(resolve(root, args[1]!));
    return;
  }
  if (args.length === 1 && args[0] === "--check-review-parser") {
    checkReviewParser();
    return;
  }
  if (args.length === 2 && args[0] === "--check-env-file") {
    loadEnvFile(resolve(root, args[1]!));
    let missing = false;
    for (const key of ["NIGHT_CREW_MODEL", "NIGHT_CREW_MODEL_BASE_URL", "OMEGA_MODEL_API_KEY"]) {
      const present = Boolean(process.env[key]);
      console.log(`${key}=${present ? "yes" : "no"}`);
      missing ||= !present;
    }
    if (missing) process.exitCode = 1;
    return; // Do not open a checkpoint, run checks, or construct a model provider.
  }
  if (args.length === 1 && args[0] === "--shift-rehearsal") {
    await runShift(true);
    return;
  }
  const shift = args.length === 1 && args[0] === "--shift";
  const second = args[0] === "--job" && args[1] === "second";
  const third = args.length === 2 && args[0] === "--job" && args[1] === "third";
  const recoveryCheckpoint = args.length === 2 && args[0] === "--recover"
    ? args[1] === "third-review-v2" ? thirdReviewV2Checkpoint
      : args[1] === "third" ? thirdRecoveryCheckpoint : undefined
    : undefined;
  const stopAfterApplied = second && args.length === 4 && args[2] === "--stop-after" && args[3] === "test-applied";
  if (args.length !== 0 && !shift && !third && !recoveryCheckpoint && !(second && args.length === 2) && !stopAfterApplied) {
    throw new Error("Unsupported arguments. Use --shift, --shift-rehearsal, --job second [--stop-after test-applied], --job third, --recover third|third-review-v2, --inspect-run DIR, --check-review-parser, or --check-env-file PATH.");
  }
  const envFile = join(root, ".env");
  if (existsSync(envFile)) loadEnvFile(envFile);

  mkdirSync(work, { recursive: true });
  // An OS-backed SQLite writer lock serializes invocations and is released on process death.
  const lock = new DatabaseSync(join(work, "test-gap-job-lock.sqlite"));
  try {
    lock.exec("BEGIN IMMEDIATE");
    if (shift) {
      await runShift(false);
    } else if (second) {
      await runJob(secondCheckpoint, { stopAfterApplied, exclusions: () => [requireVerified(firstCheckpoint).target] });
    } else if (recoveryCheckpoint) {
      await runJob(recoveryCheckpoint);
    } else if (third) {
      await runJob(thirdCheckpoint, { exclusions: () => [requireVerified(firstCheckpoint).target,
        requireVerified(secondCheckpoint).target, ...previouslyDispatchedTargets()] });
    } else {
      await runJob(firstCheckpoint);
    }
  } finally {
    lock.close();
  }
}

try {
  await main(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : "Unexpected job failure.");
  process.exitCode = 1;
}
