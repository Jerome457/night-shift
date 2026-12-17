import { spawn, spawnSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import {
  closeSync, existsSync, fsyncSync, mkdirSync, mkdtempSync, openSync, readFileSync,
  realpathSync, renameSync, rmSync, writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { ChatCompletionsCompatibleProvider, OmegaRuntime, ProviderRegistry, type AgentSpec } from "@future-agi/omega-core";
import agentJson from "./omega.agent.json" with { type: "json" };

const agent: AgentSpec = { ...agentJson, modalities: ["text"], sandbox: { mode: "none" },
  guardrails: [{ ...agentJson.guardrails[0]!, severity: "block", builtin: "secrets" }] };
const root = fileURLToPath(new URL(".", import.meta.url));
const app = realpathSync(resolve(root, "../app"));
const work = resolve(root, ".omega");
const checkpoint = join(work, "test-gap-job.json");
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

function save(job: Job, stage: string): void {
  job.updatedAt = now();
  job.stages.push({ stage, at: job.updatedAt });
  atomicWrite(checkpoint, JSON.stringify(job, null, 2) + "\n");
}

const comparePoint = (a: Point, b: Point) => a.line - b.line || a.column - b.column;
const compareText = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
function compareMutations(a: Identity, b: Identity): number {
  return comparePoint(a.location.start, b.location.start) || comparePoint(a.location.end, b.location.end)
    || compareText(a.mutatorName, b.mutatorName) || compareText(a.replacement, b.replacement);
}

function select(source: string, existingTests: string): Job {
  const text = read(baseline);
  const report = JSON.parse(text) as Report;
  const file = report.files[sourceFile];
  if (file?.source !== source) throw new Error("Baseline source does not match normalize.ts.");
  // Only this test suite has a supported, data-only test template in this job.
  const mutant = file.mutants.filter((item) => item.status === "Survived").sort(compareMutations)[0];
  if (!mutant) throw new Error(`No surviving mutations in ${sourceFile}.`);
  const { location, mutatorName, replacement } = mutant;
  const job: Job = { version: 1, createdAt: now(), updatedAt: now(), stages: [],
    target: { file: sourceFile, location, mutatorName, replacement },
    sourceHash: hash(source), baselineHash: hash(text), originalTestHash: hash(existingTests) };
  save(job, "selected");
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

async function requestTest(job: Job, source: string, tests: string): Promise<Proposal> {
  if (job.requestStartedAt) throw new Error("A model request was already attempted; no saved proposal is available.");
  const model = process.env.NIGHT_CREW_MODEL;
  const baseUrl = process.env.NIGHT_CREW_MODEL_BASE_URL;
  if (!model || !baseUrl) throw new Error("Set NIGHT_CREW_MODEL and NIGHT_CREW_MODEL_BASE_URL for a Chat Completions provider.");
  const endpoint = new URL(baseUrl);
  if ((endpoint.protocol !== "https:" && !(endpoint.protocol === "http:" && endpoint.hostname === "localhost"))
      || endpoint.username || endpoint.password || endpoint.search || endpoint.hash) {
    throw new Error("Use an HTTPS API base URL (or http://localhost), without credentials, query, or fragment.");
  }
  const oneRequest: typeof fetch = async (input, init) => {
    if (job.requestStartedAt) throw new Error("Model transport budget exhausted.");
    job.requestStartedAt = now();
    save(job, "model-dispatch-reserved"); // Durable before any bytes can be sent.
    return fetch(input, { ...init, redirect: "error" });
  };
  const provider = new ChatCompletionsCompatibleProvider({
    id: agent.model, model, baseUrl, token: () => process.env.OMEGA_MODEL_API_KEY ?? "",
    totalTimeoutMs: timeout, fetch: oneRequest, thinkingOnlyReask: false,
  });
  const runtime = new OmegaRuntime({ providers: new ProviderRegistry().register(provider),
    modelRetry: false, maxTurns: 1, onTurnLimit: "error", preFinishCheck: false });
  const input = JSON.stringify({ target: job.target, originalSource: source, existingTests: tests });
  const output = await runtime.run(agent, { input, signal: AbortSignal.timeout(timeout) }, {
    initialToolChoice: "none",
  }).catch(() => { throw new Error("Omega did not return a test proposal; model diagnostics were not persisted."); });
  if (typeof output.content !== "string") throw new Error("Omega did not return a text proposal.");
  return parseProposal(output.content);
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

async function runJob(): Promise<void> {
  const sourcePath = checkedAppFile(sourceFile);
  const testPath = checkedAppFile(testFile);
  const source = read(sourcePath);
  const job = existsSync(checkpoint) ? json<Job>(checkpoint) : select(source, read(testPath));
  if (job.version !== 1 || job.target.file !== sourceFile) throw new Error("Unsupported checkpoint.");
  if (job.outcome === "killed") {
    console.log(`Already verified; see ${checkpoint}`);
    return;
  }
  try {
    requireInputs(job, sourcePath);
    const currentTests = read(testPath);
    if (!job.proposal) {
      if (hash(currentTests) !== job.originalTestHash) throw new Error("The test file changed after selection.");
      job.proposal = await requestTest(job, source, currentTests);
      save(job, "proposal-saved");
    }
    job.proposal = parseProposal(JSON.stringify(job.proposal));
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
      save(job, "test-applied");
    }
    assertApplied();
    if (!job.vitest) {
      job.vitest = await runLocal(["node_modules/vitest/vitest.mjs", "run", testFile]);
      save(job, "vitest-completed");
    }
    requireSuccess("Vitest", job.vitest);
    assertApplied();
    if (!job.stryker) {
      job.stryker = await focusedRun(job);
      save(job, "stryker-completed");
    }
    requireSuccess("Stryker", job.stryker.receipt);
    assertApplied();
    assertKilled(job, job.stryker.report);
    job.outcome = "killed";
    delete job.error;
    save(job, "kill-verified");
    console.log(`Verified one killed mutant; see ${checkpoint}`);
  } catch (error) {
    job.error = error instanceof Error ? error.message : "Unexpected job failure.";
    save(job, "stopped");
    throw error;
  }
}

try {
  mkdirSync(work, { recursive: true });
  // An OS-backed SQLite writer lock serializes invocations and is released on process death.
  const lock = new DatabaseSync(join(work, "test-gap-job-lock.sqlite"));
  try {
    lock.exec("BEGIN IMMEDIATE");
    await runJob();
  } finally {
    lock.close();
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : "Unexpected job failure.");
  process.exitCode = 1;
}
