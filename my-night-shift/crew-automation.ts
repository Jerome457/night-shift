export type AutomationHead = { number: number; branch: string; sha: string };
export type AutomationDecision = "pass" | "reject" | "unresolved";
export type AutomationOperations = {
  assess(head: AutomationHead): Promise<AutomationDecision>;
  propose(head: AutomationHead): Promise<"accept" | "reject">;
  work(head: AutomationHead): Promise<void>;
  verify(head: AutomationHead): Promise<void>;
  prepare(head: AutomationHead): Promise<string>;
  push(head: AutomationHead): Promise<void>;
  dispatch(head: AutomationHead): Promise<number>;
};

export async function publishCrewPr(prepare: () => Promise<string>, push: (sha: string) => Promise<void>,
  dispatch: (sha: string) => Promise<number>) {
  const sha = await prepare();
  if (!/^[a-f0-9]{40}$/.test(sha)) throw new Error("Publication did not produce a commit SHA");
  await push(sha);
  const number = await dispatch(sha);
  if (!Number.isSafeInteger(number) || number < 1) throw new Error("PR dispatch did not identify the run PR");
  return { sha, number };
}

export async function publishCrewJob<T>(sha: string, push: (sha: string) => Promise<void>,
  dispatch: (sha: string) => Promise<number>, advance: (sha: string, number: number) => Promise<T>, previousPr?: number) {
  const published = await publishCrewPr(async () => sha, push, dispatch);
  if (previousPr !== undefined && published.number !== previousPr) throw new Error("Run PR identity changed.");
  return advance(published.sha, published.number);
}

export async function waitForCrewAssessment(assess: () => Promise<AutomationDecision>,
  wait: () => Promise<void>, timeoutMs: number, clock = Date.now): Promise<AutomationDecision> {
  const deadline = clock() + timeoutMs;
  for (;;) {
    const decision = await assess();
    if (decision !== "unresolved") return decision;
    if (clock() >= deadline) return "unresolved";
    await wait();
  }
}

// Every operation is durable in the live adapter. An exception stops the loop;
// no operation is retried here, and a new SHA always gets a fresh assessment.
export async function runCrewAutomation(initial: AutomationHead, ops: AutomationOperations, maxRevisions = 2) {
  if (!Number.isSafeInteger(initial.number) || initial.number < 1 || !/^crew\/run-[A-Za-z0-9-]+$/.test(initial.branch) ||
      !/^[a-f0-9]{40}$/.test(initial.sha) || !Number.isSafeInteger(maxRevisions) || maxRevisions < 0 || maxRevisions > 2) {
    throw new Error("Invalid crew automation head or revision limit");
  }
  let head = initial;
  const revisions: string[] = [];
  for (let revision = 0; ; revision++) {
    const decision = await ops.assess(head);
    if (decision === "pass") return { state: "ready-for-human-review" as const, head, revisions };
    if (decision === "unresolved") return { state: "pending" as const, head, revisions };
    if (revision >= maxRevisions) return { state: "revision-limit" as const, head, revisions };
    if (await ops.propose(head) !== "accept") return { state: "review-rejected" as const, head, revisions };
    await ops.work(head);
    await ops.verify(head);
    const nextSha = await ops.prepare(head);
    if (!/^[a-f0-9]{40}$/.test(nextSha) || nextSha === head.sha) throw new Error("Correction did not produce a new commit");
    const next = { ...head, sha: nextSha };
    await ops.push(next);
    const number = await ops.dispatch(next);
    if (number !== initial.number) throw new Error("PR dispatch did not identify the same run PR");
    head = { ...next, number };
    revisions.push(nextSha);
  }
}
