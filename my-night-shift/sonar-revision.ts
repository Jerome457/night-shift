import { closeSync, fsyncSync, mkdirSync, openSync, readdirSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { publicationHash } from "./pr-publication.js";
import type { CrewHead } from "./sonar-checker.js";

const revisionLimit = 2;
const sha = /^[a-f0-9]{40}$/;
type Rejection = CrewHead & { repository: string; project: string; decision: string; current: boolean;
  evidence: { upload: string; analysis: string; gate: string }; response: { decision: string; findings: string[] } };
type Addition = { path: string; prefix: Buffer; rejected: Buffer; current: Buffer; afterSha256: string; changedPaths: string[] };

export function correctionBytes(addition: Addition, replacement: Buffer): Buffer {
  const { path, prefix, rejected, current, afterSha256, changedPaths } = addition;
  if (!/^app\/tests\/(?:[\w.-]+\/)*[\w.-]+\.test\.ts$/.test(path) || path.split("/").some((part) => part === "." || part === "..") ||
      changedPaths.length || !rejected.length || !current.equals(Buffer.concat([prefix, rejected])) || publicationHash(current) !== afterSha256 ||
      replacement.equals(rejected)) throw new Error("Correction scope or published bytes do not match.");
  return Buffer.concat([prefix, replacement]);
}

function save(path: string, payload: object): string {
  const bytes = Buffer.from(JSON.stringify(payload, null, 2) + "\n");
  const fd = openSync(path, "wx");
  try { writeFileSync(fd, bytes); fsyncSync(fd); } finally { closeSync(fd); }
  return publicationHash(bytes);
}

// Callers must hold the queue lock and supply independently validated checkout and PR evidence.
// The renderer must use the existing constrained proposal parser, not model-generated code.
export async function reserveSonarCorrection(directory: string, head: CrewHead, rejection: Rejection, addition: Addition,
  remainingBudget: number, ops: { current: () => Promise<boolean>; design: (findings: string[]) => Promise<unknown>;
    render: (proposal: unknown) => Buffer; review: (proposal: unknown, edit: Buffer) => Promise<"accept" | "reject"> }, sourceJob?: string) {
  if (!sha.test(head.sha) || !Number.isSafeInteger(head.number) || head.number < 1 || !/^crew\/run-[A-Za-z0-9-]+$/.test(head.branch) ||
      rejection.number !== head.number || rejection.branch !== head.branch || rejection.sha !== head.sha ||
      rejection.repository !== "Jerome457/night-shift" || rejection.project !== "Jerome457_night-shift" ||
      rejection.decision !== "reject" || rejection.current !== true || rejection.response.decision !== "reject" ||
      rejection.evidence.upload !== "success" || rejection.evidence.analysis !== "complete" || rejection.evidence.gate !== "reject" ||
      !rejection.response.findings.length || rejection.response.findings.length > 8 ||
      rejection.response.findings.some((finding) => typeof finding !== "string" || !finding.trim() || finding.length > 300 || /[\x00-\x1f]/.test(finding))) {
    throw new Error("No matching current-head Sonar rejection.");
  }
  mkdirSync(directory, { recursive: true });
  const files = readdirSync(directory);
  const attempts = files.filter((name) => name.endsWith(".designer-request.json"));
  if (attempts.some((name) => !files.includes(name.replace(".designer-request.json", ".terminal.json")))) {
    throw new Error("A correction is pending or uncertain; do not replay it.");
  }
  const relevant = sourceJob === undefined ? attempts : attempts.filter((name) => {
    const saved = JSON.parse(readFileSync(join(directory, name), "utf8"));
    return saved.sourceJob === undefined || saved.sourceJob === sourceJob;
  });
  if (relevant.length >= revisionLimit || !Number.isSafeInteger(remainingBudget) || remainingBudget < 2) {
    throw new Error("Correction revision limit or model budget exhausted.");
  }
  correctionBytes(addition, Buffer.alloc(0));
  if (!await ops.current()) throw new Error("PR head changed.");
  const stem = join(directory, head.sha);
  save(`${stem}.designer-request.json`, { head, sourceJob, findings: rejection.response.findings });
  const proposal = await ops.design(rejection.response.findings);
  const replacement = ops.render(proposal);
  const expected = correctionBytes(addition, replacement);
  if (!await ops.current()) throw new Error("PR head changed after designer reservation.");
  save(`${stem}.reviewer-request.json`, { head, proposal, path: addition.path, afterSha256: publicationHash(expected) });
  const decision = await ops.review(proposal, expected);
  if (decision === "reject") {
    save(`${stem}.terminal.json`, { head, decision });
    return { decision };
  }
  if (decision !== "accept" || !await ops.current()) throw new Error("Correction review or current head is uncertain.");
  const packet = { version: 1, kind: "sonar-correction", head, proposal, review: decision, path: addition.path,
    beforeSha256: addition.afterSha256, afterSha256: publicationHash(expected), expectedBase64: expected.toString("base64") };
  const requestSha256 = save(`${stem}.correction.json`, packet);
  save(`${stem}.handoff.json`, { head, requestSha256, state: "awaiting-worker-integration" });
  return { decision, requestSha256 };
}
