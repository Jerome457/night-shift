const { createHash } = require('node:crypto');
const branchPattern = /^crew\/run-[A-Za-z0-9-]+$/;
const testPattern = /^app\/tests\/(?:[\w.-]+\/)*[\w.-]+\.test\.ts$/;
const shaPattern = /^[a-f0-9]{40}$/;

module.exports = async function openCrewPr(api, repo, branch, sha) {
  if (!branchPattern.test(branch) || !shaPattern.test(sha)) throw new Error('Invalid crew branch or head SHA');
  const ref = async (name) => (await api.git.getRef({ ...repo, ref: `heads/${name}` })).data.object.sha;
  const base = await ref('main');
  if (await ref(branch) !== sha) throw new Error('Crew head changed');
  const { data: comparison } = await api.repos.compareCommitsWithBasehead({ ...repo, basehead: `${base}...${sha}` });
  const commits = comparison.commits;
  if (comparison.status !== 'ahead' || comparison.behind_by !== 0 || !commits.length || commits.length > 72 ||
      comparison.ahead_by !== commits.length || commits.at(-1).sha !== sha) throw new Error('Unexpected crew history');
  let parent = base;
  let correctionBase = base;
  let correctionPath;
  for (const commit of commits) {
    if (!shaPattern.test(commit.sha) || commit.parents.length !== 1 || commit.parents[0].sha !== parent) throw new Error('Unexpected crew history');
    const { data: step } = await api.repos.getCommit({ ...repo, ref: commit.sha });
    const file = step.files?.[0];
    if (step.files?.length !== 1 || file.status !== 'modified' || !testPattern.test(file.filename) ||
      file.filename.split('/').some((part) => part === '.' || part === '..')) throw new Error('Unexpected crew diff');

  const blob = async (commit) => {
    const { data } = await api.git.getCommit({ ...repo, commit_sha: commit });
    const { data: tree } = await api.git.getTree({ ...repo, tree_sha: data.tree.sha, recursive: '1' });
    const entry = tree.tree.find((item) => item.path === file.filename);
    if (tree.truncated || entry?.type !== 'blob' || entry.mode !== '100644') throw new Error('Expected a regular test file');
    const { data: value } = await api.git.getBlob({ ...repo, file_sha: entry.sha });
    if (value.encoding !== 'base64' || value.size > 1024 * 1024) throw new Error('Unexpected test blob');
    return Buffer.from(value.content, 'base64');
  };
  const before = await blob(parent);
  const after = await blob(commit.sha);
  const message = step.commit?.message || '';
  const correction = /^Crew-Correction: ([a-f0-9]{40})$/m.exec(message);
  const digest = (value) => createHash('sha256').update(value).digest('hex');
  if (correction) {
    const packet = /^Crew-Packet-Sha256: ([a-f0-9]{64})$/m.exec(message);
    const beforeHash = /^Crew-Before-Sha256: ([a-f0-9]{64})$/m.exec(message);
    const afterHash = /^Crew-After-Sha256: ([a-f0-9]{64})$/m.exec(message);
    if (file.filename !== correctionPath) throw new Error('Correction must target the latest appended test');
    const prefix = await blob(correctionBase);
    if (correction[1] !== parent || !packet || beforeHash?.[1] !== digest(before) || afterHash?.[1] !== digest(after) ||
        !before.subarray(0, prefix.length).equals(prefix) || !after.subarray(0, prefix.length).equals(prefix) || before.equals(after)) {
      throw new Error('Correction evidence or scope mismatch');
    }
  } else {
    const suffix = after.subarray(before.length).toString('utf8');
    if (file.deletions !== 0 || file.additions < 1 || !after.subarray(0, before.length).equals(before) ||
        !/^\r?\n\r?\nit\("night-crew: [^\r\n]+\r?\n/.test(suffix) || !/\r?\n\}\);\r?\n$/.test(suffix)) {
      throw new Error('Expected an appended Night Crew test');
    }
    correctionBase = parent;
    correctionPath = file.filename;
  }
    parent = commit.sha;
  }

  const { data: existing } = await api.pulls.list({ ...repo, state: 'all', head: `${repo.owner}:${branch}`, per_page: 100 });
  if (await ref('main') !== base || await ref(branch) !== sha) throw new Error('Base or crew head moved during validation');
  if (existing.length) {
    if (existing.length !== 1 || existing[0].head.sha !== sha || existing[0].base.ref !== 'main' ||
        existing[0].head.ref !== branch || existing[0].head.repo?.full_name.toLowerCase() !== `${repo.owner}/${repo.repo}`.toLowerCase()) {
      throw new Error('Existing PR conflicts with this publication; inspect it rather than retry');
    }
    return { created: false, number: existing[0].number };
  }
  const { data: pr } = await api.pulls.create({ ...repo, head: branch, base: 'main',
    title: 'Add verified Night Crew regression test', body: `Crew commit: ${sha}\n\nSonarQube quality gate: pending independent assessment.` });
  if (pr.head.sha !== sha || pr.base.ref !== 'main') throw new Error('PR opened with unexpected refs; inspect it before proceeding');
  return { created: true, number: pr.number };
};
