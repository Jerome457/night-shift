// The publisher supplies a live GitHub head and evidence already attributed to the configured repository/project.
export type PrHead = { number: number; sha: string };
export type ScanEvidence = PrHead & { upload: "success" | "failed" | "pending"; gate: "pass" | "reject" | "pending" };
export type GateDecision = "pass" | "reject" | "unresolved";

export function exactHeadGate(head: PrHead, evidence?: ScanEvidence): GateDecision {
  if (!Number.isSafeInteger(head.number) || head.number < 1 || !/^[0-9a-f]{40}$/.test(head.sha) ||
      !evidence || head.number !== evidence.number || head.sha !== evidence.sha || evidence.upload !== "success") return "unresolved";
  return evidence.gate === "pass" || evidence.gate === "reject" ? evidence.gate : "unresolved";
}

export function validateReliabilityAssessment(raw: string, currentHead: PrHead, evidence?: ScanEvidence) {
  const unresolved = { decision: "unresolved" as const, findings: [] as string[] };
  if (Buffer.byteLength(raw) > 4096) return unresolved;
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return unresolved; }
  if (!parsed || typeof parsed !== "object" || Object.keys(parsed).sort().join(",") !== "decision,findings") return unresolved;
  const { decision, findings } = parsed as { decision: unknown; findings: unknown };
  const gate = exactHeadGate(currentHead, evidence);
  if (gate === "unresolved" || decision !== gate || !Array.isArray(findings) || findings.length > 8 ||
      (decision === "reject" && !findings.length) || findings.some((finding) => typeof finding !== "string" || !finding.trim() ||
        finding.length > 300 || /[\r\n\u0000-\u001f]/.test(finding))) return unresolved;
  return { decision, findings: findings as string[] };
}
