const assert = require('node:assert/strict');
const open = require('./open-crew-pr.cjs');

(async () => {
  const repo = { owner: 'example', repo: 'crew' };
  const branch = 'crew/run-example';
  const base = 'a'.repeat(40), sha = 'b'.repeat(40);
  const filename = 'app/tests/example.test.ts';
  const before = 'original\n';
  let after = before + '\n\nit("night-crew: fixture", async () => {\n  expect(true).toBe(true);\n});\n';
  const pr = { number: 7, head: { ref: branch, sha, repo: { full_name: 'example/crew' } }, base: { ref: 'main' } };
  const next = 'c'.repeat(40);
  let created = 0, existing = [], head = sha, commits = [{ sha, parents: [{ sha: base }] }];
  let correctionMode = false;
  const corrected = after.replace('fixture', 'corrected');
  const correctionMessage = ['Correct Night Crew regression test', '', `Crew-Correction: ${sha}`,
    `Crew-Packet-Sha256: ${'d'.repeat(64)}`,
    `Crew-Before-Sha256: ${require('node:crypto').createHash('sha256').update(after).digest('hex')}`,
    `Crew-After-Sha256: ${require('node:crypto').createHash('sha256').update(corrected).digest('hex')}`].join(String.fromCharCode(10));
  const files = [{ filename, status: 'modified', additions: 4, deletions: 0 }];
  const api = {
    git: {
      getRef: async ({ ref }) => ({ data: { object: { sha: ref === 'heads/main' ? base : head } } }),
      getCommit: async ({ commit_sha }) => ({ data: { tree: { sha: commit_sha } } }),
      getTree: async ({ tree_sha }) => ({ data: { tree: [{ path: filename, sha: tree_sha, mode: '100644', type: 'blob' }] } }),
      getBlob: async ({ file_sha }) => ({ data: { encoding: 'base64', content: Buffer.from(file_sha === base ? before : file_sha === next ? (correctionMode ? corrected : after + after.slice(before.length)) : after).toString('base64') } }),
    },
    repos: { getCommit: async ({ ref }) => ({ data: { files, commit: { message: correctionMode && ref === next ? correctionMessage : 'Add verified Night Crew regression test' } } }), compareCommitsWithBasehead: async () => ({ data: { status: 'ahead', behind_by: 0, ahead_by: commits.length,
      commits, files } }) },
    pulls: {
      list: async (options) => { assert.equal(options.head, `example:${branch}`); assert.equal(options.state, 'all'); return { data: existing }; },
      create: async (options) => { assert.equal(options.base, 'main'); assert.equal(options.head, branch); created++; return { data: pr }; },
    },
  };
  await assert.rejects(open({}, repo, 'main', sha), /Invalid crew branch/);
  await assert.rejects(open({}, repo, `${branch}/extra`, sha), /Invalid crew branch/);
  await assert.rejects(open(api, repo, branch, base), /head changed/);
  files.push({ filename: 'app/src/unexpected.ts' });
  await assert.rejects(open(api, repo, branch, sha), /Unexpected crew diff/);
  files.pop();
  after = after.replace(before, 'rewritten\n');
  await assert.rejects(open(api, repo, branch, sha), /Expected an appended/);
  after = after.replace('rewritten\n', before);
  assert.equal(created, 0);
  assert.deepEqual(await open(api, repo, branch, sha), { created: true, number: 7 });
  existing = [{ ...pr, state: 'closed' }];
  assert.deepEqual(await open(api, repo, branch, sha), { created: false, number: 7 });
  existing = [{ ...pr, head: { ...pr.head, sha: base } }];
  await assert.rejects(open(api, repo, branch, sha), /Existing PR conflicts/);
  head = next;
  commits.push({ sha: next, parents: [{ sha }] });
  existing = [{ ...pr, head: { ...pr.head, sha: next } }];
  assert.deepEqual(await open(api, repo, branch, next), { created: false, number: 7 });
  correctionMode = true;
  assert.deepEqual(await open(api, repo, branch, next), { created: false, number: 7 });
  correctionMode = false;
  commits[1].parents = [{ sha: base }];
  await assert.rejects(open(api, repo, branch, next), /Unexpected crew history/);
  assert.equal(created, 1);
  console.log('Crew PR fixtures passed: branch/SHA filtering, unexpected diffs, and duplicate/conflicting PR handling.');
})().catch((error) => { console.error(error); process.exitCode = 1; });
