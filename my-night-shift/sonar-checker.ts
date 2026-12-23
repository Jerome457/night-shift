import { closeSync, fsyncSync, mkdirSync, openSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { validateReliabilityAssessment } from "./pr-reliability.js";

const repository = "Jerome457/night-shift";
const project = "Jerome457_night-shift";
const shaPattern = /^[0-9a-f]{40}$/;
export type CrewHead = { number: number; branch: string; sha: string };
export type JsonGet = (path: string) => Promise<unknown>;
type Finding = { metric: string; actual: string; threshold: string; comparator: string };
type Evidence = { upload: "success" | "unresolved"; analysis: "complete" | "unresolved";
  gate: "pass" | "reject" | "pending"; analysisDate?: string; findings: Finding[]; reason?: string };
const safeValue = (value: unknown): value is string => typeof value === "string" && /^[\w.+%-]{1,100}$/.test(value);

export async function collectCrewEvidence(head: CrewHead, github: JsonGet, sonar: JsonGet): Promise<Evidence> {
  let upload: Evidence["upload"] = "unresolved";
  const unresolved = (reason: string): Evidence => ({ upload, analysis: "unresolved", gate: "pending", findings: [], reason });
  if (!Number.isSafeInteger(head.number) || head.number < 1 || !/^crew\/run-[A-Za-z0-9-]+$/.test(head.branch) || !shaPattern.test(head.sha)) {
    return unresolved("invalid-request");
  }
  const prPath = `/repos/${repository}/pulls/${head.number}`;
  const current = async () => {
    const pr = await github(prPath) as { number?: number; state?: string; head?: Ref; base?: Ref };
    type Ref = { ref?: string; sha?: string; repo?: { full_name?: string } };
    return pr.number === head.number && pr.state === "open" && pr.base?.ref === "main" && pr.head?.ref === head.branch &&
      pr.head.sha === head.sha && [pr.head.repo, pr.base.repo].every((repo) => repo?.full_name?.toLowerCase() === repository.toLowerCase());
  };
  const sonarPr = async () => {
    const listing = await sonar(`/api/project_pull_requests/list?project=${project}`) as { pullRequests?: SonarPr[] };
    type SonarPr = { key?: string; branch?: string; base?: string; url?: string; commit?: { sha?: string };
      analysisDate?: string; status?: { qualityGateStatus?: string } };
    const matches = listing.pullRequests?.filter((pr) => pr.key === String(head.number));
    const pr = matches?.[0];
    if (matches?.length !== 1 || !pr || pr.branch !== head.branch || pr.base !== "main" ||
        pr.url !== `https://github.com/${repository}/pull/${head.number}` || pr.commit?.sha !== head.sha ||
        !pr.analysisDate || !Number.isFinite(Date.parse(pr.analysisDate))) return;
    return { date: pr.analysisDate, status: pr.status?.qualityGateStatus };
  };
  const gateStatus = async () => {
    const value = await sonar(`/api/qualitygates/project_status?projectKey=${project}&pullRequest=${head.number}`) as {
      projectStatus?: { status?: string; ignoredConditions?: boolean; conditions?: {
        status?: string; metricKey?: string; errorThreshold?: string; actualValue?: string; comparator?: string;
      }[] } };
    return value.projectStatus;
  };
  try {
    if (!await current()) return unresolved("github-head-mismatch");
    const runs = await github(`/repos/${repository}/actions/workflows/sonar.yml/runs?event=pull_request&head_sha=${head.sha}&per_page=100`) as {
      total_count?: number; workflow_runs?: { event?: string; head_sha?: string; head_branch?: string; path?: string; status?: string;
        conclusion?: string; pull_requests?: { number?: number; head?: { sha?: string }; base?: { ref?: string } }[] }[] };
    const matches = runs.workflow_runs?.filter((run) => run.event === "pull_request" && run.head_sha === head.sha &&
      run.head_branch === head.branch && run.path === ".github/workflows/sonar.yml" &&
      run.pull_requests?.some((pr) => pr.number === head.number && pr.head?.sha === head.sha && pr.base?.ref === "main"));
    const legacyUpload = runs.total_count === runs.workflow_runs?.length && matches?.length === 1 &&
      matches[0]?.status === "completed" && matches[0].conclusion === "success";
    if (!legacyUpload) {
      // Dispatch runs execute trusted main code; their GitHub head_sha is main, not the scanned PR SHA.
      const opened = await github(`/repos/${repository}/actions/workflows/crew-pr.yml/runs?event=workflow_dispatch&branch=main&per_page=100`) as {
        workflow_runs?: { event?: string; head_branch?: string; path?: string; status?: string; conclusion?: string; display_title?: string }[];
      };
      if (!opened.workflow_runs?.some((run) => run.event === "workflow_dispatch" && run.head_branch === "main" &&
          run.path === ".github/workflows/crew-pr.yml" && run.display_title === `Crew PR ${head.branch} @ ${head.sha}` &&
          run.status === "completed" && run.conclusion === "success")) return unresolved("scan-upload-not-confirmed");
    }
    upload = "success";
    const first = await sonarPr();
    if (!first) return unresolved("missing-or-stale-sonar-pr-analysis");
    const status = await gateStatus();
    if (!isDeepStrictEqual(status, await gateStatus()) || !isDeepStrictEqual(first, await sonarPr()) || !await current()) {
      return unresolved("evidence-changed");
    }
    if (!status || status.ignoredConditions !== false || status.status !== first.status || (status.status !== "OK" && status.status !== "ERROR") ||
        !Array.isArray(status.conditions) || status.conditions.some((item) => !["OK", "ERROR"].includes(item.status ?? ""))) {
      return unresolved("gate-not-confirmed");
    }
    const failed = status.conditions.filter((item) => item.status === "ERROR");
    if ((status.status === "ERROR") !== !!failed.length || failed.length > 20) return unresolved("conflicting-gate-conditions");
    const findings: Finding[] = [];
    for (const { metricKey, errorThreshold, actualValue, comparator } of failed) {
      if (![metricKey, errorThreshold, actualValue, comparator].every(safeValue)) return unresolved("invalid-gate-condition");
      findings.push({ metric: metricKey!, actual: actualValue!, threshold: errorThreshold!, comparator: comparator! });
    }
    return { upload, analysis: "complete", gate: status.status === "OK" ? "pass" : "reject", analysisDate: first.date, findings };
  } catch { return unresolved("remote-evidence-unavailable"); }
}

export function evidenceClient(origin: "https://api.github.com" | "https://sonarcloud.io", token?: string): JsonGet {
  return async (path) => {
    const url = new URL(path, origin);
    if (url.origin !== origin) throw new Error("Invalid evidence host");
    const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(15_000), headers: {
      Accept: "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}),
    } });
    if (!response.ok) throw new Error("Evidence request unavailable");
    return response.json();
  };
}

export async function assessCrewHead(directory: string, head: CrewHead, remaining: number, collect: () => Promise<Evidence>,
  invoke: (input: string) => Promise<string>, context: { testPath: string; appendSha256: string; environment?: object }) {
  if (!shaPattern.test(head.sha)) throw new Error("Invalid assessment SHA");
  mkdirSync(directory, { recursive: true });
  const files = readdirSync(directory);
  const stem = `${head.number}-${head.sha}`;
  if (files.includes(`${stem}.request.json`) || files.some((name) => name.endsWith(".request.json") &&
      !files.includes(name.replace(/\.request\.json$/, ".assessment.json")))) {
    throw new Error("A checker request is spent or uncertain; inspect before continuing.");
  }
  const evidence = await collect();
  if (evidence.analysis !== "complete" || evidence.gate === "pending") return { ...head, ...evidence, decision: "unresolved" };
  if (!Number.isSafeInteger(remaining) || files.filter((name) => name.endsWith(".request.json")).length >= remaining) {
    return { ...head, ...evidence, decision: "unresolved", reason: "model-budget-exhausted" };
  }
  const save = (suffix: string, data: object) => {
    const fd = openSync(join(directory, `${stem}.${suffix}.json`), "wx");
    try { writeFileSync(fd, JSON.stringify(data, null, 2) + "\n"); fsyncSync(fd); } finally { closeSync(fd); }
  };
  const input = { ...head, repository, project, ...context, evidence };
  save("request", { ...input, reservedAt: new Date().toISOString() });
  const raw = await invoke(JSON.stringify(input));
  const response = validateReliabilityAssessment(raw, head, { ...head, upload: evidence.upload === "success" ? "success" : "pending", gate: evidence.gate });
  // Save the structured response only; malformed or unbounded model text is not report data.
  save("response", response);
  const current = isDeepStrictEqual(evidence, await collect());
  const assessment = { ...input, response, decision: current ? response.decision : "unresolved", current, recordedAt: new Date().toISOString() };
  save("assessment", assessment);
  return assessment;
}
