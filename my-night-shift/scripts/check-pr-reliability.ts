import assert from "node:assert/strict";
import { exactHeadGate, validateReliabilityAssessment } from "../pr-reliability.js";

const head = { number: 4, sha: "a".repeat(40) };
const pass = { ...head, upload: "success", gate: "pass" } as const;
assert.equal(exactHeadGate(head, pass), "pass");
assert.equal(exactHeadGate({ ...head, sha: "b".repeat(40) }, pass), "unresolved");
assert.equal(exactHeadGate({ ...head, number: 5 }, pass), "unresolved");
assert.equal(exactHeadGate(head, { ...pass, gate: "pending" }), "unresolved");
assert.equal(exactHeadGate(head, { ...pass, upload: "pending" }), "unresolved");
assert.equal(exactHeadGate(head), "unresolved");
const reject = { ...pass, gate: "reject" } as const;
const response = JSON.stringify({ decision: "reject", findings: ["Remove the duplicated assertion."] });
assert.deepEqual(validateReliabilityAssessment(response, head, reject), JSON.parse(response));
assert.equal(validateReliabilityAssessment(response, head, pass).decision, "unresolved");
assert.equal(validateReliabilityAssessment('{"decision":"reject","findings":[]}', head, reject).decision, "unresolved");
assert.equal(validateReliabilityAssessment('{"decision":"pass","findings":[]}', head).decision, "unresolved");
console.log("PR reliability contract passed: exact PR/head, upload versus gate, stale SHA, and structured assessment guards.");
